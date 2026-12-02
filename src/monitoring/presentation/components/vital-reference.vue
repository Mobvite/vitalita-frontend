<script setup>
import {computed} from "vue";
import {assessValue, LEVEL_SEVERITY, statusKeyOf, VitalSignReference} from "../../domain/model/vital-sign-reference.js";

/**
 * Usual range of a vital sign and a short colored label for the typed value
 * (normal, slightly high or low, high or low). It is only a guide: any valid value can be saved.
 * With secondaryKey it shows a pair, as "Normal: 90–129 / 60–84 mmHg" for blood pressure.
 */
const props = defineProps({
  id: {type: String, required: true},
  /** A VitalSignType value, or BloodPressureDiastolic. */
  referenceKey: {type: String, required: true},
  value: {type: Number, default: null},
  secondaryKey: {type: String, default: null},
  secondaryValue: {type: Number, default: null}
});

const reference = computed(() => VitalSignReference[props.referenceKey]);
const secondaryReference = computed(() => props.secondaryKey ? VitalSignReference[props.secondaryKey] : null);
const range = computed(() => {
  const main = `${reference.value.normal[0]}–${reference.value.normal[1]}`;
  const second = secondaryReference.value ? ` / ${secondaryReference.value.normal[0]}–${secondaryReference.value.normal[1]}` : '';
  return `${main}${second}`;
});
const tags = computed(() => [
  assessValue(props.referenceKey, props.value),
  props.secondaryKey ? assessValue(props.secondaryKey, props.secondaryValue) : null
].map((assessment, index) => assessment && {
  key: index, severity: LEVEL_SEVERITY[assessment.level], status: statusKeyOf(assessment, true),
  prefix: props.secondaryKey ? (index === 0 ? 'systolic-short' : 'diastolic-short') : null
}).filter(Boolean));
</script>

<template>
  <div :id="id" class="flex align-items-center gap-2 flex-wrap" aria-live="polite">
    <small class="text-600">{{ $t('monitoring.vitals.reference', {range, unit: reference.unit}) }}</small>
    <pv-tag v-for="tag in tags" :key="tag.key" :severity="tag.severity" class="vital-tag"
            :value="(tag.prefix ? `${$t(`monitoring.vitals.${tag.prefix}`)}: ` : '') + $t(`monitoring.vitals.status.${tag.status}`)"/>
  </div>
</template>

<style scoped>
.vital-tag { font-size: 0.72rem; }
</style>
