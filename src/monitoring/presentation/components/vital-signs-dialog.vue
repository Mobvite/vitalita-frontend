<script setup>
import {reactive, ref, watch} from "vue";
import {useI18n} from "vue-i18n";
import {useToast} from "primevue";
import useMonitoringStore from "../../application/monitoring.store.js";
import {VitalSign} from "../../domain/model/vital-sign.entity.js";
import {VitalSignType} from "../../domain/model/vital-sign-type.js";
import {useSubmitGuard} from "../../../shared/presentation/composables/use-submit-guard.js";
import FieldError from "../../../shared/presentation/components/field-error.vue";
import VitalReference from "./vital-reference.vue";

const props = defineProps({olderAdultId: {type: Number, default: null}});
const visible = defineModel('visible', {type: Boolean, default: false});
const {t} = useI18n();
const toast = useToast();
const store = useMonitoringStore();

const values = reactive({heartRate: null, systolic: null, diastolic: null, temperature: null, saturation: null, glucose: null});
/** Errors by field of the form (heartRate, systolic, diastolic, temperature, saturation, glucose). */
const fieldErrors = ref({});
const {isSubmitting, guard} = useSubmitGuard();

watch(visible, (open) => {
  if (!open) return;
  fieldErrors.value = {};
  store.errors = [];
});

/** Field of the form of the main and the secondary value of each type. */
const FIELDS = {
  [VitalSignType.HEART_RATE]: ['heartRate'],
  [VitalSignType.BLOOD_PRESSURE]: ['systolic', 'diastolic'],
  [VitalSignType.TEMPERATURE]: ['temperature'],
  [VitalSignType.OXYGEN_SATURATION]: ['saturation'],
  [VitalSignType.GLUCOSE]: ['glucose']
};

/**
 * Puts the errors of each measurement under its own fields.
 * @param {VitalSign[]} signs - Measurements to check.
 * @returns {Object<string, Object>} Errors by field.
 */
function validateSigns(signs) {
  const errors = {};
  for (const sign of signs) {
    const [main, secondary] = FIELDS[sign.type];
    const signErrors = sign.validate();
    if (signErrors.value) errors[main] = signErrors.value;
    if (signErrors.secondaryValue && secondary) errors[secondary] = signErrors.secondaryValue;
  }
  return errors;
}

const save = () => guard(async () => {
  const measuredAt = new Date().toISOString();
  const base = {olderAdultId: props.olderAdultId, measuredAt};
  const signs = [];
  if (values.heartRate !== null) signs.push(new VitalSign({...base, type: VitalSignType.HEART_RATE, value: values.heartRate}));
  if (values.systolic !== null || values.diastolic !== null) {
    signs.push(new VitalSign({...base, type: VitalSignType.BLOOD_PRESSURE, value: values.systolic, secondaryValue: values.diastolic}));
  }
  if (values.temperature !== null) signs.push(new VitalSign({...base, type: VitalSignType.TEMPERATURE, value: values.temperature}));
  if (values.saturation !== null) signs.push(new VitalSign({...base, type: VitalSignType.OXYGEN_SATURATION, value: values.saturation}));
  if (values.glucose !== null) signs.push(new VitalSign({...base, type: VitalSignType.GLUCOSE, value: values.glucose}));

  fieldErrors.value = signs.length === 0 ? {heartRate: {key: 'monitoring.validation.one-value'}} : validateSigns(signs);
  if (Object.keys(fieldErrors.value).length > 0) return;
  if (await store.addVitalSigns(signs)) {
    toast.add({severity: 'success', summary: t('monitoring.vitals.saved'), life: 3000});
    Object.keys(values).forEach(key => values[key] = null);
    visible.value = false;
  }
});
</script>

<template>
  <pv-dialog v-model:visible="visible" modal :header="$t('monitoring.vitals.title')" :style="{width: '34rem'}" :breakpoints="{'640px': '95vw'}">
    <form novalidate class="grid" @submit.prevent="save">
      <p class="col-12 m-0 text-600 text-sm">{{ $t('monitoring.vitals.hint') }} {{ $t('monitoring.vitals.reference-hint') }}</p>
      <div class="col-12 md:col-6 flex flex-column gap-2">
        <label for="heart-rate">{{ $t('monitoring.vital-types.HeartRate') }} (bpm)</label>
        <pv-input-number input-id="heart-rate" v-model="values.heartRate" :invalid="Boolean(fieldErrors.heartRate)"
                         aria-describedby="heart-rate-reference heart-rate-error" :use-grouping="false"/>
        <vital-reference id="heart-rate-reference" reference-key="HeartRate" :value="values.heartRate"/>
        <field-error id="heart-rate-error" :error="fieldErrors.heartRate"/>
      </div>
      <div class="col-12 md:col-6 flex flex-column gap-2">
        <label for="temperature">{{ $t('monitoring.vital-types.Temperature') }} (°C)</label>
        <pv-input-number input-id="temperature" v-model="values.temperature" :invalid="Boolean(fieldErrors.temperature)"
                         aria-describedby="temperature-reference temperature-error" :min-fraction-digits="1" :max-fraction-digits="1"/>
        <vital-reference id="temperature-reference" reference-key="Temperature" :value="values.temperature"/>
        <field-error id="temperature-error" :error="fieldErrors.temperature"/>
      </div>
      <div class="col-6 flex flex-column gap-2">
        <label for="systolic">{{ $t('monitoring.vitals.systolic') }}</label>
        <pv-input-number input-id="systolic" v-model="values.systolic" :invalid="Boolean(fieldErrors.systolic)"
                         aria-describedby="systolic-reference systolic-error" :use-grouping="false"/>
        <vital-reference id="systolic-reference" reference-key="BloodPressure" :value="values.systolic"/>
        <field-error id="systolic-error" :error="fieldErrors.systolic"/>
      </div>
      <div class="col-6 flex flex-column gap-2">
        <label for="diastolic">{{ $t('monitoring.vitals.diastolic') }}</label>
        <pv-input-number input-id="diastolic" v-model="values.diastolic" :invalid="Boolean(fieldErrors.diastolic)"
                         aria-describedby="diastolic-reference diastolic-error" :use-grouping="false"/>
        <vital-reference id="diastolic-reference" reference-key="BloodPressureDiastolic" :value="values.diastolic"/>
        <field-error id="diastolic-error" :error="fieldErrors.diastolic"/>
      </div>
      <div class="col-12 md:col-6 flex flex-column gap-2">
        <label for="saturation">{{ $t('monitoring.vital-types.OxygenSaturation') }} (%)</label>
        <pv-input-number input-id="saturation" v-model="values.saturation" :invalid="Boolean(fieldErrors.saturation)"
                         aria-describedby="saturation-reference saturation-error" :use-grouping="false"/>
        <vital-reference id="saturation-reference" reference-key="OxygenSaturation" :value="values.saturation"/>
        <field-error id="saturation-error" :error="fieldErrors.saturation"/>
      </div>
      <div class="col-12 md:col-6 flex flex-column gap-2">
        <label for="glucose">{{ $t('monitoring.vital-types.Glucose') }} (mg/dL)</label>
        <pv-input-number input-id="glucose" v-model="values.glucose" :invalid="Boolean(fieldErrors.glucose)"
                         aria-describedby="glucose-reference glucose-error" :use-grouping="false"/>
        <vital-reference id="glucose-reference" reference-key="Glucose" :value="values.glucose"/>
        <field-error id="glucose-error" :error="fieldErrors.glucose"/>
      </div>
      <div class="col-12" aria-live="polite">
        <pv-message v-for="error in store.errors" :key="error" severity="error">{{ $t(error) }}</pv-message>
      </div>
      <div class="col-12 flex justify-content-end gap-2">
        <pv-button :label="$t('common.cancel')" text severity="secondary" @click="visible = false"/>
        <pv-button type="submit" :label="$t('common.save')" icon="pi pi-check" :loading="isSubmitting"/>
      </div>
    </form>
  </pv-dialog>
</template>

<style scoped>
label { font-size: 0.875rem; font-weight: 500; }
</style>
