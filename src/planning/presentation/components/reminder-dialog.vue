<script setup>
import {computed, reactive, ref, watch} from "vue";
import {useI18n} from "vue-i18n";
import {useToast} from "primevue";
import usePlanningStore from "../../application/planning.store.js";
import {ReminderType} from "../../domain/model/reminder-type.js";
import {Reminder} from "../../domain/model/reminder.entity.js";
import {useSubmitGuard} from "../../../shared/presentation/composables/use-submit-guard.js";
import FieldError from "../../../shared/presentation/components/field-error.vue";
import useMonitoringStore from "../../../monitoring/application/monitoring.store.js";
import {QUICK_REMINDER_TIMES, REMINDER_TEMPLATES, quickReminderDate} from "../constants/reminder-templates.js";

const props = defineProps({olderAdultId: {type: Number, default: null}, userId: {type: Number, default: null}});
const visible = defineModel('visible', {type: Boolean, default: false});
const {t, locale} = useI18n();
const toast = useToast();
const store = usePlanningStore();
const monitoringStore = useMonitoringStore();

const form = reactive({message: '', type: ReminderType.OTHER, scheduledAt: null});
const typeOptions = computed(() => [ReminderType.MEDICATION, ReminderType.THERAPY, ReminderType.OTHER]
    .map(value => ({label: t(`planning.types.${value}`), value})));

/** Quick texts of the chosen category; medication reminders name each active medication. */
const templates = computed(() => {
  if (form.type === ReminderType.MEDICATION) {
    return monitoringStore.activeMedications.map(medication =>
        t('planning.templates.give', {name: `${medication.name} ${medication.dosage}`.trim()}));
  }
  return REMINDER_TEMPLATES[form.type]?.[locale.value === 'es' ? 'es' : 'en'] ?? [];
});
const minDate = ref(new Date());

/** @param {{minutes?: number, tomorrowAt?: number}} option - Quick date. */
function setQuickTime(option) {
  form.scheduledAt = quickReminderDate(option);
}

/** Errors of the form, by field. */
const fieldErrors = ref({});
const {isSubmitting, guard} = useSubmitGuard();

watch(visible, (isOpen) => {
  if (!isOpen) return;
  Object.assign(form, {message: '', type: ReminderType.OTHER, scheduledAt: null});
  fieldErrors.value = {};
  store.errors = [];
  minDate.value = new Date();
});

const save = () => guard(async () => {
  fieldErrors.value = Reminder.validatePersonal(form);
  if (Object.keys(fieldErrors.value).length > 0) return;
  const saved = await store.createPersonalReminder({...form, olderAdultId: props.olderAdultId, userId: props.userId});
  if (saved) {
    toast.add({severity: 'success', summary: t('planning.reminders.saved'), life: 3000});
    visible.value = false;
  }
});
</script>

<template>
  <pv-dialog v-model:visible="visible" modal :header="$t('planning.reminders.new')" :style="{width: '34rem'}" :breakpoints="{'640px': '95vw'}">
    <form novalidate class="flex flex-column gap-3" @submit.prevent="save">
      <div class="flex flex-column gap-2">
        <label for="reminder-type" class="text-sm font-medium">{{ $t('monitoring.records.category') }}</label>
        <pv-select input-id="reminder-type" v-model="form.type" :options="typeOptions" option-label="label" option-value="value"/>
      </div>
      <div class="flex flex-column gap-2">
        <label for="reminder-message" class="text-sm font-medium">{{ $t('planning.reminders.detail') }} *</label>
        <pv-input-text id="reminder-message" v-model="form.message" aria-required="true"
                       :invalid="Boolean(fieldErrors.message)" aria-describedby="reminder-message-error"/>
        <field-error id="reminder-message-error" :error="fieldErrors.message"/>
        <div v-if="templates.length" class="flex flex-wrap gap-2" role="group" :aria-label="$t('planning.reminders.templates')">
          <pv-button v-for="text in templates" :key="text" :label="text" size="small" rounded outlined severity="secondary"
                     @click="form.message = text"/>
        </div>
      </div>
      <div class="flex flex-column gap-2">
        <label for="reminder-date" class="text-sm font-medium">{{ $t('planning.reminders.when') }} *</label>
        <div class="flex flex-wrap gap-2" role="group" :aria-label="$t('planning.reminders.quick-times')">
          <pv-button v-for="option in QUICK_REMINDER_TIMES" :key="option.key" :label="$t(`planning.quick-times.${option.key}`)"
                     size="small" outlined severity="secondary" icon="pi pi-clock" @click="setQuickTime(option)"/>
        </div>
        <pv-date-picker input-id="reminder-date" v-model="form.scheduledAt" show-time hour-format="24" date-format="dd/mm/yy"
                        :step-minute="5" :min-date="minDate" show-icon aria-required="true"
                        :invalid="Boolean(fieldErrors.scheduledAt)" aria-describedby="reminder-date-error"/>
        <field-error id="reminder-date-error" :error="fieldErrors.scheduledAt"/>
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
