<script setup>
import {ref} from "vue";
import {useI18n} from "vue-i18n";
import {useConfirm, useToast} from "primevue";
import useMonitoringStore from "../../application/monitoring.store.js";
import {MedicationAdministration} from "../../domain/model/medication-administration.entity.js";
import {featureFlags} from "../../../shared/infrastructure/feature-flags.js";
import MedicationFormDialog from "./medication-form-dialog.vue";

const props = defineProps({olderAdultId: {type: Number, default: null}, readOnly: {type: Boolean, default: false}});
const {t} = useI18n();
const toast = useToast();
const confirm = useConfirm();
const store = useMonitoringStore();

const dialogVisible = ref(false);
const manageVisible = ref(false);
/** Medication being edited, or null when adding a new one. */
const editing = ref(null);
/** Doses whose request is running, so their button shows a spinner and cannot be clicked twice. */
const savingDoses = ref(new Set());
const doseKey = dose => `${dose.medication.id}-${dose.time}`;
/** Medication whose suspension or reactivation is being saved. */
const changingId = ref(null);

function openAdd() {
  editing.value = null;
  dialogVisible.value = true;
}

function openEdit(medication) {
  editing.value = medication;
  manageVisible.value = false;
  dialogVisible.value = true;
}

/**
 * Runs a change of state of a medication once, with a toast for the result.
 * @param {Medication} medication - Medication to change.
 * @param {(medication: Medication) => Promise<boolean>} change - Store action.
 * @param {string} successKey - i18n key of the success toast.
 */
async function changeState(medication, change, successKey) {
  if (changingId.value !== null) return;
  changingId.value = medication.id;
  try {
    if (await change(medication)) {
      toast.add({severity: 'success', summary: t(successKey, {name: medication.name}), life: 3000});
    } else {
      toast.add({severity: 'error', summary: t(store.errors[0] ?? 'monitoring.errors.save'), life: 4000});
    }
  } finally {
    changingId.value = null;
  }
}

/**
 * Asks before suspending. The API has no DELETE by design: the clinical history is never
 * removed, so the medication is saved with active false and can be reactivated.
 * @param {Medication} medication - Medication to suspend.
 */
function confirmSuspend(medication) {
  confirm.require({
    header: t('monitoring.medication.suspend-header'),
    message: t('monitoring.medication.suspend-message', {name: medication.name}),
    icon: 'pi pi-pause-circle',
    rejectProps: {label: t('common.cancel'), severity: 'secondary', text: true},
    acceptProps: {label: t('monitoring.medication.suspend'), severity: 'warn'},
    accept: () => changeState(medication, store.deactivateMedication, 'monitoring.medication.suspended')
  });
}

function reactivate(medication) {
  return changeState(medication, store.reactivateMedication, 'monitoring.medication.reactivated');
}

async function registerDose(dose) {
  const key = doseKey(dose);
  if (savingDoses.value.has(key)) return;
  savingDoses.value = new Set(savingDoses.value).add(key);
  try {
    await saveDose(dose);
  } finally {
    const next = new Set(savingDoses.value);
    next.delete(key);
    savingDoses.value = next;
  }
}

async function saveDose(dose) {
  const administration = new MedicationAdministration({
    medicationId: dose.medication.id, olderAdultId: props.olderAdultId,
    scheduledTime: dose.time, dosageGiven: dose.medication.dosage
  });
  if (await store.administerMedication(administration)) {
    toast.add({severity: 'success', summary: t('monitoring.medication.dose-saved', {name: dose.medication.name}), life: 3000});
  } else {
    toast.add({severity: 'warn', summary: t(store.errors[0] ?? 'monitoring.errors.save'), life: 4000});
  }
}
</script>

<template>
  <section class="vt-card" aria-labelledby="medication-title">
    <div class="flex align-items-center justify-content-between mb-3">
      <h3 id="medication-title" class="text-lg">{{ $t('monitoring.medication.today') }}</h3>
      <div v-if="!readOnly" class="flex gap-1">
        <pv-button v-if="store.medications.length" icon="pi pi-list" text rounded
                   :aria-label="$t('monitoring.medication.manage')" v-tooltip.left="$t('monitoring.medication.manage')"
                   @click="manageVisible = true"/>
        <pv-button icon="pi pi-plus" text rounded :aria-label="$t('monitoring.medication.add')"
                   v-tooltip.left="$t('monitoring.medication.add')" @click="openAdd"/>
      </div>
    </div>
    <div v-if="!store.todayDoses.length" class="empty-state">
      <i class="pi pi-clock" aria-hidden="true"/>
      <p class="m-0 text-sm text-600">{{ $t('monitoring.medication.empty') }}</p>
      <pv-button v-if="!readOnly" :label="$t('monitoring.medication.add')" icon="pi pi-plus" size="small" outlined @click="openAdd"/>
    </div>
    <ul v-else class="list-none p-0 m-0 flex flex-column gap-2">
      <li v-for="dose in store.todayDoses" :key="doseKey(dose)" class="dose-row">
        <span class="dose-time">{{ dose.time }}</span>
        <div class="flex-1 min-w-0">
          <p class="m-0 font-semibold text-sm">{{ dose.medication.name }} {{ dose.medication.dosage }}</p>
          <p class="m-0 text-xs text-600">{{ dose.medication.instructions }}</p>
        </div>
        <!-- Without administrations the API cannot tell if a dose was given -->
        <template v-if="featureFlags.monitoringExtended">
        <pv-tag v-if="dose.given" severity="success" :value="$t('monitoring.medication.given')"/>
        <pv-button v-else-if="!readOnly" :label="$t('monitoring.medication.register-dose')" size="small" outlined
                   :loading="savingDoses.has(doseKey(dose))"
                   :aria-label="$t('monitoring.medication.register-dose-for', {name: dose.medication.name, time: dose.time})"
                   @click="registerDose(dose)"/>
        <pv-tag v-else severity="warn" :value="$t('profiles.status.Pending')"/>
        </template>
      </li>
    </ul>

    <pv-dialog v-model:visible="manageVisible" modal :header="$t('monitoring.medication.manage')" :style="{width: '34rem'}" :breakpoints="{'640px': '95vw'}">
      <p v-if="!store.activeMedications.length" class="text-sm text-600 mt-0">{{ $t('monitoring.medication.empty') }}</p>
      <ul class="list-none p-0 m-0 flex flex-column gap-2">
        <li v-for="medication in store.activeMedications" :key="medication.id" class="dose-row">
          <div class="flex-1 min-w-0">
            <p class="m-0 font-semibold text-sm">{{ medication.name }} {{ medication.dosage }}</p>
            <p class="m-0 text-xs text-600">{{ medication.frequency }} · {{ medication.scheduleTimes.join(', ') }}</p>
          </div>
          <pv-button icon="pi pi-pencil" text rounded size="small" :aria-label="$t('monitoring.medication.edit-for', {name: medication.name})"
                     v-tooltip.top="$t('common.edit')" @click="openEdit(medication)"/>
          <pv-button icon="pi pi-pause-circle" text rounded size="small" severity="warn" :loading="changingId === medication.id"
                     :aria-label="$t('monitoring.medication.suspend-for', {name: medication.name})"
                     v-tooltip.top="$t('monitoring.medication.suspend')" @click="confirmSuspend(medication)"/>
        </li>
      </ul>
      <pv-panel v-if="store.suspendedMedications.length" toggleable collapsed class="mt-3"
                :header="$t('monitoring.medication.suspended-title', {count: store.suspendedMedications.length})">
        <p class="text-xs text-600 mt-0">{{ $t('monitoring.medication.suspended-help') }}</p>
        <ul class="list-none p-0 m-0 flex flex-column gap-2">
          <li v-for="medication in store.suspendedMedications" :key="medication.id" class="dose-row">
            <div class="flex-1 min-w-0">
              <p class="m-0 font-semibold text-sm text-600">{{ medication.name }} {{ medication.dosage }}</p>
              <p class="m-0 text-xs text-600">{{ medication.scheduleTimes.join(', ') }}</p>
            </div>
            <pv-button :label="$t('monitoring.medication.reactivate')" icon="pi pi-replay" size="small" outlined
                       :loading="changingId === medication.id"
                       :aria-label="$t('monitoring.medication.reactivate-for', {name: medication.name})"
                       @click="reactivate(medication)"/>
          </li>
        </ul>
      </pv-panel>
    </pv-dialog>

    <medication-form-dialog v-model:visible="dialogVisible" :older-adult-id="olderAdultId" :medication="editing"/>
  </section>
</template>

<style scoped>
.dose-row { display: flex; align-items: center; gap: 0.75rem; padding: 0.6rem; border-radius: 10px; background: var(--vt-background); }
.dose-time { background: var(--vt-mint); color: var(--vt-primary); font-weight: 600; font-size: 0.8rem; padding: 0.3rem 0.55rem; border-radius: 999px; }
.empty-state { display: flex; flex-direction: column; align-items: center; gap: 0.5rem; padding: 1rem; text-align: center; }
.empty-state > .pi { font-size: 1.75rem; color: var(--vt-secondary); }
</style>
