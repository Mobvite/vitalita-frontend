<script setup>
import {computed, reactive, ref, watch} from "vue";
import {useI18n} from "vue-i18n";
import {useToast} from "primevue";
import useMonitoringStore from "../../application/monitoring.store.js";
import {MedicalAppointment} from "../../domain/model/medical-appointment.entity.js";
import {useSubmitGuard} from "../../../shared/presentation/composables/use-submit-guard.js";
import FieldError from "../../../shared/presentation/components/field-error.vue";
import {SPECIALTIES, filterSuggestions, inLocale} from "../constants/form-suggestions.js";

const props = defineProps({
  olderAdultId: {type: Number, default: null},
  appointment: {type: Object, default: null}
});
const visible = defineModel('visible', {type: Boolean, default: false});
const {t, locale} = useI18n();
const toast = useToast();
const store = useMonitoringStore();

const isResultMode = computed(() => props.appointment !== null);
const form = reactive({specialty: '', doctorName: '', location: '', scheduledAt: null, result: '', observations: ''});
/** Errors of the form, by field. */
const fieldErrors = ref({});
const {isSubmitting, guard} = useSubmitGuard();
const specialtySuggestions = ref([]);
/** A new appointment cannot be in the past; the date picker starts at this minute. */
const minDate = ref(new Date());

function searchSpecialties(event) {
  specialtySuggestions.value = filterSuggestions(inLocale(SPECIALTIES, locale.value), event.query);
}

/**
 * Quick dates of a new appointment.
 * @param {'tomorrow'|'next-week'} option - Quick value.
 */
function setQuickDate(option) {
  const date = new Date();
  date.setDate(date.getDate() + (option === 'tomorrow' ? 1 : 7));
  date.setHours(9, 0, 0, 0);
  form.scheduledAt = date;
}

// Errors of an earlier attempt or of another screen are cleared, so they never show with valid data.
watch(visible, (open) => {
  if (!open) return;
  Object.assign(form, {specialty: '', doctorName: '', location: '', scheduledAt: null, result: '', observations: ''});
  fieldErrors.value = {};
  store.errors = [];
  minDate.value = new Date();
});

/**
 * @param {unknown} value - Value of the DatePicker.
 * @returns {?string} ISO instant, or null when it is not a valid date.
 */
function toInstant(value) {
  const date = value instanceof Date ? value : value ? new Date(value) : null;
  return date && !isNaN(date.getTime()) ? date.toISOString() : null;
}

const save = () => guard(async () => {
  let saved;
  if (isResultMode.value) {
    saved = await store.completeAppointment(props.appointment, form.result, form.observations);
  } else {
    const appointment = new MedicalAppointment({
      olderAdultId: props.olderAdultId, specialty: form.specialty.trim(), doctorName: form.doctorName.trim(),
      location: form.location.trim(), scheduledAt: toInstant(form.scheduledAt)
    });
    fieldErrors.value = appointment.validate();
    if (!fieldErrors.value.scheduledAt && new Date(appointment.scheduledAt) < new Date(Date.now() - 60 * 1000)) {
      fieldErrors.value.scheduledAt = 'monitoring.validation.future-date';
    }
    if (Object.keys(fieldErrors.value).length > 0) return;
    saved = await store.addAppointment(appointment);
  }
  if (saved) {
    toast.add({severity: 'success', summary: t('monitoring.records.appointment-saved'), life: 3000});
    visible.value = false;
  }
});
</script>

<template>
  <pv-dialog v-model:visible="visible" modal :style="{width: '32rem'}" :breakpoints="{'640px': '95vw'}"
             :header="isResultMode ? $t('monitoring.records.register-outcome') : $t('monitoring.records.new-appointment')">
    <form novalidate class="flex flex-column gap-3" @submit.prevent="save">
      <template v-if="!isResultMode">
        <div class="flex flex-column gap-2">
          <label for="specialty" class="text-sm font-medium">{{ $t('monitoring.records.specialty') }} *</label>
          <pv-auto-complete input-id="specialty" v-model="form.specialty" :suggestions="specialtySuggestions" dropdown fluid
                            aria-required="true" :invalid="Boolean(fieldErrors.specialty)" aria-describedby="specialty-error"
                            @complete="searchSpecialties"/>
          <field-error id="specialty-error" :error="fieldErrors.specialty"/>
        </div>
        <div class="grid">
          <div class="col-12 md:col-6 flex flex-column gap-2">
            <label for="doctor" class="text-sm font-medium">{{ $t('monitoring.records.doctor') }}</label>
            <pv-input-text id="doctor" v-model="form.doctorName"/>
          </div>
          <div class="col-12 md:col-6 flex flex-column gap-2">
            <label for="location" class="text-sm font-medium">{{ $t('monitoring.records.location') }}</label>
            <pv-input-text id="location" v-model="form.location"/>
          </div>
        </div>
        <div class="flex flex-column gap-2">
          <label for="scheduled-at" class="text-sm font-medium">{{ $t('monitoring.records.date') }} *</label>
          <div class="flex flex-wrap gap-2" role="group" :aria-label="$t('monitoring.records.quick-dates')">
            <pv-button :label="$t('monitoring.records.tomorrow-nine')" icon="pi pi-calendar-plus" size="small" outlined
                       severity="secondary" @click="setQuickDate('tomorrow')"/>
            <pv-button :label="$t('monitoring.records.in-a-week')" icon="pi pi-calendar-plus" size="small" outlined
                       severity="secondary" @click="setQuickDate('next-week')"/>
          </div>
          <pv-date-picker input-id="scheduled-at" v-model="form.scheduledAt" show-time hour-format="24" :step-minute="5"
                          :min-date="minDate" date-format="dd/mm/yy" show-icon aria-required="true"
                          :invalid="Boolean(fieldErrors.scheduledAt)" aria-describedby="scheduled-at-error"/>
          <field-error id="scheduled-at-error" :error="fieldErrors.scheduledAt"/>
        </div>
      </template>
      <template v-else>
        <p class="m-0 font-semibold">{{ appointment.specialty }} · {{ appointment.doctorName }}</p>
        <div class="flex flex-column gap-2">
          <label for="appointment-result" class="text-sm font-medium">{{ $t('monitoring.records.result') }}</label>
          <pv-textarea id="appointment-result" v-model="form.result" rows="3" auto-resize/>
        </div>
        <div class="flex flex-column gap-2">
          <label for="appointment-observations" class="text-sm font-medium">{{ $t('monitoring.records.indications') }}</label>
          <pv-textarea id="appointment-observations" v-model="form.observations" rows="2" auto-resize/>
        </div>
      </template>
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
