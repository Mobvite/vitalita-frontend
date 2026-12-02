<script setup>
import {computed, reactive, ref, watch} from "vue";
import {useI18n} from "vue-i18n";
import {useToast} from "primevue";
import useMonitoringStore from "../../application/monitoring.store.js";
import {Medication} from "../../domain/model/medication.entity.js";
import {buildSchedule, defaultFirstDose, MedicationFrequency} from "../../domain/model/medication-frequency.js";
import {
  COMMON_MEDICATIONS, DOSAGE_SUGGESTIONS, DOSAGE_UNITS, INSTRUCTION_SUGGESTIONS,
  filterSuggestions, findCommonMedication, inLocale
} from "../constants/form-suggestions.js";
import {useSubmitGuard} from "../../../shared/presentation/composables/use-submit-guard.js";
import FieldError from "../../../shared/presentation/components/field-error.vue";

const props = defineProps({
  olderAdultId: {type: Number, default: null},
  /** Medication to edit, or null to add a new one. */
  medication: {type: Object, default: null}
});
const visible = defineModel('visible', {type: Boolean, default: false});
const {t, locale} = useI18n();
const toast = useToast();
const store = useMonitoringStore();
const {isSubmitting, guard} = useSubmitGuard();

const emptyForm = () => ({
  name: '', dosage: '', frequency: MedicationFrequency.EVERY_24H, customFrequency: '',
  firstDose: timeToDate(defaultFirstDose(MedicationFrequency.EVERY_24H)),
  scheduleTimes: buildSchedule(MedicationFrequency.EVERY_24H), instructions: '', newTime: null
});
const form = reactive(emptyForm());
const fieldErrors = ref({});
const nameSuggestions = ref([]);
const dosageSuggestions = ref([]);

const frequencyOptions = computed(() => Object.values(MedicationFrequency)
    .map(value => ({label: t(`monitoring.frequencies.${value}`), value})));
const instructionSuggestions = computed(() => inLocale(INSTRUCTION_SUGGESTIONS, locale.value));
const isCustom = computed(() => form.frequency === MedicationFrequency.CUSTOM);

/**
 * @param {?string} text - Hour in HH:mm.
 * @returns {?Date} Today at that hour, for the time-only DatePicker.
 */
function timeToDate(text) {
  const match = /^(\d{2}):(\d{2})$/.exec(text ?? '');
  if (!match) return null;
  const date = new Date();
  date.setHours(Number(match[1]), Number(match[2]), 0, 0);
  return date;
}

/**
 * @param {?Date} date - Value of the time-only DatePicker.
 * @returns {?string} Hour in HH:mm.
 */
function dateToTime(date) {
  if (!(date instanceof Date) || isNaN(date.getTime())) return null;
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

/**
 * Finds the frequency whose readable text, in Spanish or English, is the saved one.
 * @param {string} text - Frequency saved in the API.
 * @returns {string} A MedicationFrequency value; CUSTOM when no option matches.
 */
function frequencyFromText(text) {
  const value = String(text ?? '').trim().toLowerCase();
  const match = Object.values(MedicationFrequency).find(frequency => frequency !== MedicationFrequency.CUSTOM
      && ['es', 'en'].some(lang => t(`monitoring.frequencies.${frequency}`, {}, {locale: lang}).toLowerCase() === value));
  return match ?? MedicationFrequency.CUSTOM;
}

watch(visible, (open) => {
  if (!open) return;
  fieldErrors.value = {};
  store.errors = [];
  if (!props.medication) {
    Object.assign(form, emptyForm());
    return;
  }
  const frequency = frequencyFromText(props.medication.frequency);
  Object.assign(form, {
    name: props.medication.name, dosage: props.medication.dosage, frequency,
    customFrequency: frequency === MedicationFrequency.CUSTOM ? props.medication.frequency : '',
    firstDose: timeToDate(props.medication.scheduleTimes[0] ?? null),
    scheduleTimes: [...props.medication.scheduleTimes], instructions: props.medication.instructions, newTime: null
  });
});

function searchNames(event) {
  nameSuggestions.value = filterSuggestions(COMMON_MEDICATIONS.map(item => inLocale(item, locale.value)), event.query);
}

/**
 * Suggests the usual doses of the chosen medication; a number typed alone gets each unit.
 * @param {{query: string}} event - Event of the AutoComplete.
 */
function searchDosages(event) {
  const query = event.query.trim();
  if (/^\d+([.,]\d+)?$/.test(query)) {
    dosageSuggestions.value = inLocale(DOSAGE_UNITS, locale.value).map(unit => `${query} ${unit}`);
    return;
  }
  const doses = findCommonMedication(form.name)?.doses ?? inLocale(DOSAGE_SUGGESTIONS, locale.value);
  dosageSuggestions.value = filterSuggestions(doses, query);
}

function onNameSelected() {
  const common = findCommonMedication(form.name);
  if (common && !form.dosage.trim() && common.doses.length === 1) form.dosage = common.doses[0];
}

/** A frequency builds the hours from the first dose; a custom one keeps the hours as they are. */
function applyFrequency() {
  if (isCustom.value) return;
  if (!dateToTime(form.firstDose)) form.firstDose = timeToDate(defaultFirstDose(form.frequency));
  form.scheduleTimes = buildSchedule(form.frequency, dateToTime(form.firstDose));
}

function onFrequencyChange() {
  form.firstDose = timeToDate(defaultFirstDose(form.frequency)) ?? form.firstDose;
  applyFrequency();
}

/** Adding or removing an hour by hand turns the frequency into a custom one. */
function addTime() {
  const time = dateToTime(form.newTime);
  if (!time) return;
  form.scheduleTimes = [...new Set([...form.scheduleTimes, time])].sort();
  form.frequency = MedicationFrequency.CUSTOM;
  form.newTime = null;
}

function removeTime(time) {
  form.scheduleTimes = form.scheduleTimes.filter(item => item !== time);
  form.frequency = MedicationFrequency.CUSTOM;
}

/** @param {string} text - Quick instruction to add. */
function addInstruction(text) {
  const current = form.instructions.trim();
  if (current.toLowerCase().includes(text.toLowerCase())) return;
  form.instructions = current ? `${current.replace(/[.;,]\s*$/, '')}. ${text}` : text;
}

const save = () => guard(async () => {
  const frequencyText = isCustom.value
      ? (form.customFrequency.trim() || t('monitoring.frequencies.custom'))
      : t(`monitoring.frequencies.${form.frequency}`);
  const medication = new Medication({
    ...(props.medication ?? {}), olderAdultId: props.olderAdultId, name: form.name.trim(), dosage: form.dosage.trim(),
    frequency: frequencyText, scheduleTimes: form.scheduleTimes, instructions: form.instructions.trim()
  });
  fieldErrors.value = medication.validate();
  if (Object.keys(fieldErrors.value).length > 0) return;
  const saved = props.medication ? await store.updateMedication(medication) : await store.addMedication(medication);
  if (saved) {
    toast.add({severity: 'success', summary: t('monitoring.medication.saved', {name: medication.name}), life: 3000});
    visible.value = false;
  }
});
</script>

<template>
  <pv-dialog v-model:visible="visible" modal :header="$t(medication ? 'monitoring.medication.edit' : 'monitoring.medication.add')"
             :style="{width: '34rem'}" :breakpoints="{'640px': '95vw'}">
    <form novalidate class="flex flex-column gap-3" @submit.prevent="save">
      <div class="flex flex-column gap-2">
        <label for="medication-name" class="text-sm font-medium">{{ $t('monitoring.medication.name') }} *</label>
        <pv-auto-complete input-id="medication-name" v-model="form.name" :suggestions="nameSuggestions" dropdown
                          :invalid="Boolean(fieldErrors.name)" aria-required="true" aria-describedby="medication-name-error"
                          :placeholder="$t('monitoring.medication.name-placeholder')" fluid
                          @complete="searchNames" @option-select="onNameSelected"/>
        <field-error id="medication-name-error" :error="fieldErrors.name"/>
      </div>
      <div class="flex flex-column gap-2">
        <label for="medication-dosage" class="text-sm font-medium">{{ $t('monitoring.medication.dosage') }} *</label>
        <pv-auto-complete input-id="medication-dosage" v-model="form.dosage" :suggestions="dosageSuggestions" dropdown
                          complete-on-focus :invalid="Boolean(fieldErrors.dosage)" aria-required="true"
                          aria-describedby="medication-dosage-help medication-dosage-error" placeholder="50 mg" fluid
                          @complete="searchDosages"/>
        <small id="medication-dosage-help" class="text-600">{{ $t('monitoring.medication.dosage-help') }}</small>
        <field-error id="medication-dosage-error" :error="fieldErrors.dosage"/>
      </div>
      <div class="grid">
        <div class="col-12 sm:col-7 flex flex-column gap-2">
          <label for="medication-frequency" class="text-sm font-medium">{{ $t('monitoring.medication.frequency') }}</label>
          <pv-select input-id="medication-frequency" v-model="form.frequency" :options="frequencyOptions"
                     option-label="label" option-value="value" @change="onFrequencyChange"/>
        </div>
        <div v-if="!isCustom" class="col-12 sm:col-5 flex flex-column gap-2">
          <label for="medication-first-dose" class="text-sm font-medium">{{ $t('monitoring.medication.first-dose') }}</label>
          <pv-date-picker input-id="medication-first-dose" v-model="form.firstDose" time-only hour-format="24"
                          :step-minute="5" @update:model-value="applyFrequency"/>
        </div>
        <div v-else class="col-12 sm:col-5 flex flex-column gap-2">
          <label for="medication-custom-frequency" class="text-sm font-medium">{{ $t('monitoring.medication.custom-frequency') }}</label>
          <pv-input-text id="medication-custom-frequency" v-model="form.customFrequency"
                         :placeholder="$t('monitoring.medication.custom-frequency-placeholder')"/>
        </div>
      </div>
      <div class="flex flex-column gap-2">
        <span id="medication-times-label" class="text-sm font-medium">{{ $t('monitoring.medication.times') }} *</span>
        <ul class="list-none p-0 m-0 flex flex-wrap gap-2" aria-labelledby="medication-times-label">
          <li v-for="time in form.scheduleTimes" :key="time">
            <pv-chip :label="time" removable class="time-chip"
                     :pt="{removeIcon: {'aria-label': $t('common.remove-item', {item: time}), role: 'button', tabindex: 0}}"
                     @remove="removeTime(time)"/>
          </li>
          <li v-if="!form.scheduleTimes.length" class="text-sm text-600">{{ $t('monitoring.medication.no-times') }}</li>
        </ul>
        <div class="flex gap-2 align-items-center">
          <label for="medication-new-time" class="sr-only">{{ $t('monitoring.medication.new-time') }}</label>
          <pv-date-picker input-id="medication-new-time" v-model="form.newTime" time-only hour-format="24" :step-minute="5"
                          :placeholder="$t('monitoring.medication.new-time')" class="flex-1"/>
          <pv-button :label="$t('common.add')" icon="pi pi-plus" outlined :disabled="!form.newTime" @click="addTime"/>
        </div>
        <field-error id="medication-times-error" :error="fieldErrors.scheduleTimes"/>
      </div>
      <div class="flex flex-column gap-2">
        <label for="medication-instructions" class="text-sm font-medium">{{ $t('monitoring.medication.instructions') }}</label>
        <div class="flex flex-wrap gap-2" role="group" :aria-label="$t('monitoring.medication.quick-instructions')">
          <pv-button v-for="text in instructionSuggestions" :key="text" :label="text" size="small" rounded outlined
                     severity="secondary" icon="pi pi-plus" @click="addInstruction(text)"/>
        </div>
        <pv-textarea id="medication-instructions" v-model="form.instructions" rows="2" auto-resize/>
      </div>
      <div aria-live="polite">
        <pv-message v-for="error in store.errors" :key="error" severity="error">{{ $t(error) }}</pv-message>
      </div>
      <div class="flex justify-content-end gap-2">
        <pv-button :label="$t('common.cancel')" text severity="secondary" @click="visible = false"/>
        <pv-button type="submit" :label="$t('common.save')" icon="pi pi-check" :loading="isSubmitting"/>
      </div>
    </form>
  </pv-dialog>
</template>

<style scoped>
.time-chip { background: var(--vt-mint); color: var(--vt-primary); font-weight: 600; }
</style>
