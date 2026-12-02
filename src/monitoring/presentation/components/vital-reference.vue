<script setup>
import {computed} from "vue";
import {levelOf, VitalSignLevel, VitalSignReference} from "../../domain/model/vital-sign-reference.js";

/**
 * Usual range of a vital sign and the level of the typed value (normal, attention or alert).
 * It is only a guide: the value can be saved in any level.
 */
const props = defineProps({
  id: {type: String, required: true},
  /** A VitalSignType value, or BloodPressureDiastolic. */
  referenceKey: {type: String, required: true},
  value: {type: Number, default: null}
});

const reference = computed(() => VitalSignReference[props.referenceKey]);
const level = computed(() => levelOf(props.referenceKey, props.value));
const severity = {[VitalSignLevel.NORMAL]: 'success', [VitalSignLevel.ATTENTION]: 'warn', [VitalSignLevel.ALERT]: 'danger'};
const icon = {[VitalSignLevel.NORMAL]: 'pi pi-check-circle', [VitalSignLevel.ATTENTION]: 'pi pi-exclamation-circle',
  [VitalSignLevel.ALERT]: 'pi pi-exclamation-triangle'};
</script>

<template>
  <div :id="id" class="flex align-items-center gap-2 flex-wrap" aria-live="polite">
    <small class="text-600">
      {{ $t('monitoring.vitals.reference', {min: reference.normal[0], max: reference.normal[1], unit: reference.unit}) }}
    </small>
    <pv-tag v-if="level" :severity="severity[level]" :icon="icon[level]" :value="$t(`monitoring.vitals.levels.${level}`)"/>
  </div>
</template>
