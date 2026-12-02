<script setup>
import {computed} from "vue";
import {useDateFormat} from "../../../shared/presentation/composables/use-date-format.js";
import {assessVitalSign, LEVEL_SEVERITY, statusKeyOf} from "../../domain/model/vital-sign-reference.js";

const props = defineProps({
  type: {type: String, required: true},
  sign: {type: Object, default: null},
  icon: {type: String, required: true},
  tone: {type: String, default: 'red'},
  /** False hides the "Register" link (a family member only reads). */
  canRegister: {type: Boolean, default: true}
});
defineEmits(['register']);
const {formatTime} = useDateFormat();
const assessment = computed(() => assessVitalSign(props.sign));
</script>

<template>
  <article class="vt-card vital-card" :aria-label="$t(`monitoring.vital-types.${type}`)">
    <div class="flex align-items-center gap-2">
      <span class="vital-icon" :class="`vital-icon--${tone}`" aria-hidden="true"><i :class="icon"/></span>
      <p class="m-0 text-sm text-600 vital-name">{{ $t(`monitoring.vital-types.${type}`) }}</p>
    </div>
    <template v-if="sign">
      <p class="vital-value">
        {{ sign.displayValue }}<span class="vital-unit">{{ sign.unit }}</span>
      </p>
      <div class="flex flex-wrap align-items-center gap-1">
        <pv-tag v-if="assessment" :severity="LEVEL_SEVERITY[assessment.level]"
                :value="$t(`monitoring.vitals.status.${statusKeyOf(assessment)}`)"/>
        <span class="text-xs text-600">{{ formatTime(sign.measuredAt) }}</span>
      </div>
    </template>
    <template v-else>
      <p class="vital-empty">{{ $t('monitoring.vitals.no-record') }}</p>
      <button v-if="canRegister" type="button" class="vital-register" @click="$emit('register')">
        {{ $t('monitoring.vitals.register') }}
        <span class="sr-only">{{ $t(`monitoring.vital-types.${type}`) }}</span>
      </button>
    </template>
  </article>
</template>

<style scoped>
.vital-card { height: 100%; display: flex; flex-direction: column; gap: 0.35rem; }
.vital-icon { width: 2.25rem; height: 2.25rem; border-radius: 10px; display: grid; place-items: center; flex-shrink: 0; }
.vital-icon--red { background: #FEE2E2; color: #DC2626; }
.vital-icon--orange { background: #FFEDD5; color: var(--vt-alert); }
.vital-icon--blue { background: var(--vt-info); color: #0369A1; }
.vital-icon--teal { background: var(--vt-mint); color: var(--vt-primary); }
.vital-name { min-width: 0; overflow-wrap: anywhere; }
.vital-value { font-size: 2rem; font-weight: 700; margin: 0.4rem 0 0.15rem; line-height: 1.1; }
.vital-unit { font-size: 0.85rem; font-weight: 500; color: var(--vt-text-secondary); margin-left: 0.25rem; }
.vital-empty { margin: 0.4rem 0 0; color: #94A3B8; font-weight: 600; }
.vital-register {
  align-self: flex-start; border: none; background: none; padding: 0.35rem 0; min-height: 44px; cursor: pointer;
  color: var(--vt-primary); font-weight: 600; font-size: 0.875rem; text-decoration: underline;
}
.vital-register:focus-visible { outline: 3px solid var(--vt-secondary); outline-offset: 2px; border-radius: 4px; }
@media (max-width: 768px) {
  .vital-card { padding: 0.85rem; }
  .vital-icon { width: 1.75rem; height: 1.75rem; border-radius: 8px; font-size: 0.85rem; }
  .vital-name { font-size: 0.8rem; overflow-wrap: normal; hyphens: auto; }
  .vital-value { font-size: 1.5rem; }
  .vital-register { min-height: 32px; padding: 0.25rem 0; }
}
</style>
