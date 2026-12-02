<script setup>
import {computed, reactive, ref, watch} from "vue";
import {useI18n} from "vue-i18n";
import {useToast} from "primevue";
import useMonitoringStore from "../../application/monitoring.store.js";
import {VitalSign} from "../../domain/model/vital-sign.entity.js";
import {VitalSignType} from "../../domain/model/vital-sign-type.js";
import {useSubmitGuard} from "../../../shared/presentation/composables/use-submit-guard.js";
import FieldError from "../../../shared/presentation/components/field-error.vue";
import VitalReference from "./vital-reference.vue";
import {levelOf} from "../../domain/model/vital-sign-reference.js";

const props = defineProps({olderAdultId: {type: Number, default: null}});
const visible = defineModel('visible', {type: Boolean, default: false});
const {t} = useI18n();
const toast = useToast();
const store = useMonitoringStore();

const values = reactive({heartRate: null, systolic: null, diastolic: null, temperature: null, saturation: null, glucose: null});
/** Errors by field of the form (heartRate, systolic, diastolic, temperature, saturation, glucose). */
const fieldErrors = ref({});
const {isSubmitting, guard} = useSubmitGuard();

/** Class that colors each input by the level of its value while it is typed. */
const levelClass = computed(() => {
  const of = (key, value) => {
    const level = levelOf(key, value);
    return level ? `vital-input--${level}` : '';
  };
  return {
    heartRate: of('HeartRate', values.heartRate), temperature: of('Temperature', values.temperature),
    systolic: of('BloodPressure', values.systolic), diastolic: of('BloodPressureDiastolic', values.diastolic),
    saturation: of('OxygenSaturation', values.saturation), glucose: of('Glucose', values.glucose)
  };
});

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
  // Blood pressure needs both values: the missing one gets its own message.
  if (values.systolic === null && values.diastolic !== null) fieldErrors.value.systolic = {key: 'monitoring.validation.pressure-pair'};
  if (values.diastolic === null && values.systolic !== null) fieldErrors.value.diastolic = {key: 'monitoring.validation.pressure-pair'};
  if (Object.keys(fieldErrors.value).length > 0) return;
  if (await store.addVitalSigns(signs)) {
    toast.add({severity: 'success', summary: t('monitoring.vitals.saved'), life: 3000});
    Object.keys(values).forEach(key => values[key] = null);
    visible.value = false;
  }
});
</script>

<template>
  <pv-dialog v-model:visible="visible" modal :header="$t('monitoring.vitals.title')" :style="{width: '36rem'}"
             :breakpoints="{'768px': '95vw'}" class="vitals-dialog" :content-style="{maxHeight: '70vh'}">
    <form id="vital-signs-form" novalidate class="grid" @submit.prevent="save">
      <p class="col-12 m-0 text-600 text-sm">{{ $t('monitoring.vitals.hint') }} {{ $t('monitoring.vitals.reference-hint') }}</p>
      <div class="col-12 md:col-6 flex flex-column gap-2">
        <label for="heart-rate">{{ $t('monitoring.vital-types.HeartRate') }} (bpm)</label>
        <pv-input-number input-id="heart-rate" v-model="values.heartRate" :invalid="Boolean(fieldErrors.heartRate)" fluid
                         :input-class="levelClass.heartRate" placeholder="72" inputmode="numeric"
                         aria-describedby="heart-rate-reference heart-rate-error" :use-grouping="false"/>
        <vital-reference id="heart-rate-reference" reference-key="HeartRate" :value="values.heartRate"/>
        <field-error id="heart-rate-error" :error="fieldErrors.heartRate"/>
      </div>
      <div class="col-12 md:col-6 flex flex-column gap-2">
        <label for="temperature">{{ $t('monitoring.vital-types.Temperature') }} (°C)</label>
        <pv-input-number input-id="temperature" v-model="values.temperature" :invalid="Boolean(fieldErrors.temperature)" fluid
                         :input-class="levelClass.temperature" placeholder="36.5" inputmode="decimal"
                         aria-describedby="temperature-reference temperature-error" :min-fraction-digits="1" :max-fraction-digits="1"/>
        <vital-reference id="temperature-reference" reference-key="Temperature" :value="values.temperature"/>
        <field-error id="temperature-error" :error="fieldErrors.temperature"/>
      </div>
      <fieldset class="col-12 pressure-group">
        <legend>{{ $t('monitoring.vitals.blood-pressure') }}</legend>
        <div class="pressure-row">
          <div class="flex flex-column gap-1 flex-1 min-w-0">
            <label for="systolic" class="text-xs text-600">{{ $t('monitoring.vitals.systolic-short') }}</label>
            <pv-input-number input-id="systolic" v-model="values.systolic" :invalid="Boolean(fieldErrors.systolic)" fluid
                             :input-class="levelClass.systolic" placeholder="120" inputmode="numeric"
                             aria-describedby="pressure-reference systolic-error" :use-grouping="false"/>
          </div>
          <span class="pressure-slash" aria-hidden="true">/</span>
          <div class="flex flex-column gap-1 flex-1 min-w-0">
            <label for="diastolic" class="text-xs text-600">{{ $t('monitoring.vitals.diastolic-short') }}</label>
            <pv-input-number input-id="diastolic" v-model="values.diastolic" :invalid="Boolean(fieldErrors.diastolic)" fluid
                             :input-class="levelClass.diastolic" placeholder="80" inputmode="numeric"
                             aria-describedby="pressure-reference diastolic-error" :use-grouping="false"/>
          </div>
        </div>
        <vital-reference id="pressure-reference" reference-key="BloodPressure" :value="values.systolic"
                         secondary-key="BloodPressureDiastolic" :secondary-value="values.diastolic"/>
        <field-error id="systolic-error" :error="fieldErrors.systolic"/>
        <field-error id="diastolic-error" :error="fieldErrors.diastolic"/>
      </fieldset>
      <div class="col-12 md:col-6 flex flex-column gap-2">
        <label for="saturation">{{ $t('monitoring.vital-types.OxygenSaturation') }} (%)</label>
        <pv-input-number input-id="saturation" v-model="values.saturation" :invalid="Boolean(fieldErrors.saturation)" fluid
                         :input-class="levelClass.saturation" placeholder="98" inputmode="numeric"
                         aria-describedby="saturation-reference saturation-error" :use-grouping="false"/>
        <vital-reference id="saturation-reference" reference-key="OxygenSaturation" :value="values.saturation"/>
        <field-error id="saturation-error" :error="fieldErrors.saturation"/>
      </div>
      <div class="col-12 md:col-6 flex flex-column gap-2">
        <label for="glucose">{{ $t('monitoring.vital-types.Glucose') }} (mg/dL)</label>
        <pv-input-number input-id="glucose" v-model="values.glucose" :invalid="Boolean(fieldErrors.glucose)" fluid
                         :input-class="levelClass.glucose" placeholder="100" inputmode="numeric"
                         aria-describedby="glucose-reference glucose-error" :use-grouping="false"/>
        <vital-reference id="glucose-reference" reference-key="Glucose" :value="values.glucose"/>
        <field-error id="glucose-error" :error="fieldErrors.glucose"/>
      </div>
      <div class="col-12" aria-live="polite">
        <pv-message v-for="error in store.errors" :key="error" severity="error">{{ $t(error) }}</pv-message>
      </div>
    </form>
    <!-- The footer stays visible at the bottom while the form scrolls -->
    <template #footer>
      <div class="flex justify-content-end gap-2 w-full vitals-actions">
        <pv-button :label="$t('common.cancel')" text severity="secondary" @click="visible = false"/>
        <pv-button type="submit" form="vital-signs-form" :label="$t('common.save')" icon="pi pi-check" :loading="isSubmitting"/>
      </div>
    </template>
  </pv-dialog>
</template>

<style scoped>
label { font-size: 0.875rem; font-weight: 500; }
.pressure-group { border: none; margin: 0; padding-top: 0.5rem; display: flex; flex-direction: column; gap: 0.5rem; min-width: 0; }
.pressure-group legend { font-size: 0.875rem; font-weight: 500; padding: 0; margin-bottom: 0.25rem; float: left; width: 100%; }
.pressure-row { display: flex; align-items: flex-end; gap: 0.5rem; }
.pressure-slash { font-size: 1.5rem; font-weight: 300; color: var(--vt-text-secondary); padding-bottom: 0.45rem; }
:deep(.vital-input--normal) { border-color: var(--vt-secondary) !important; background: var(--vt-mint); }
:deep(.vital-input--attention) { border-color: var(--vt-warn-strong) !important; background: #FFFBEB; }
:deep(.vital-input--alert) { border-color: #DC2626 !important; background: #FEF2F2; }
@media (max-width: 768px) {
  .vitals-actions > .p-button { flex: 1; }
}
</style>
