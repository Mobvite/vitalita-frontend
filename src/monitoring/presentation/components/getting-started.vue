<script setup>
import {computed, ref, watch} from "vue";
import {useRouter} from "vue-router";
import useProfilesStore from "../../../profiles/application/profiles.store.js";
import useMonitoringStore from "../../application/monitoring.store.js";

/**
 * "Getting started" checklist of a new caregiver. Each step is ticked from the real data and
 * the card hides itself when every step is done.
 */
const router = useRouter();
const profilesStore = useProfilesStore();
const monitoringStore = useMonitoringStore();
/** True once the family accesses of the selected older adult were asked, so the card does not flash. */
const accessesChecked = ref(false);

watch(() => profilesStore.selectedOlderAdult?.id, async (olderAdultId) => {
  if (!olderAdultId) {
    accessesChecked.value = true;
    return;
  }
  accessesChecked.value = false;
  await profilesStore.fetchFamilyAccesses(olderAdultId);
  accessesChecked.value = true;
}, {immediate: true});

const steps = computed(() => [
  {key: 'profile', done: Boolean(profilesStore.caregiverProfile), icon: 'pi pi-id-card', to: {name: 'profiles-caregiver-profile'}},
  {key: 'patient', done: profilesStore.olderAdultsCount > 0, icon: 'pi pi-user-plus', to: {name: 'profiles-older-adult-new'}},
  {key: 'medication', done: monitoringStore.medications.length > 0, icon: 'pi pi-clock',
    to: {name: 'monitoring-summary', hash: '#medication-title'}, needsPatient: true},
  {key: 'family', done: profilesStore.familyAccesses.some(access => access.status !== 'Revoked'), icon: 'pi pi-users',
    to: {name: 'profiles-family-members'}, needsPatient: true}
]);
const doneCount = computed(() => steps.value.filter(step => step.done).length);
const visible = computed(() => profilesStore.olderAdultsLoaded && accessesChecked.value && doneCount.value < steps.value.length);

function go(step) {
  if (step.to.hash) {
    document.querySelector(step.to.hash)?.scrollIntoView({behavior: 'smooth', block: 'start'});
    return;
  }
  router.push(step.to);
}
</script>

<template>
  <article v-if="visible" class="vt-card getting-started" aria-labelledby="getting-started-title">
    <div class="flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
      <h3 id="getting-started-title" class="text-lg">{{ $t('monitoring.getting-started.title') }}</h3>
      <span class="vt-chip">{{ $t('monitoring.getting-started.progress', {done: doneCount, total: steps.length}) }}</span>
    </div>
    <pv-progress-bar :value="Math.round(doneCount / steps.length * 100)" :show-value="false" class="mb-3 progress"
                     :aria-label="$t('monitoring.getting-started.title')"/>
    <ol class="list-none p-0 m-0 flex flex-column gap-2">
      <li v-for="(step, index) in steps" :key="step.key" class="step" :class="{'step--done': step.done}">
        <i :class="step.done ? 'pi pi-check-circle' : step.icon" class="step-icon" aria-hidden="true"/>
        <span class="flex-1 text-sm">
          <span class="sr-only">{{ step.done ? $t('monitoring.getting-started.done') : $t('monitoring.getting-started.pending') }}:</span>
          {{ index + 1 }}. {{ $t(`monitoring.getting-started.steps.${step.key}`) }}
        </span>
        <pv-button v-if="!step.done" :label="$t('monitoring.getting-started.go')" size="small" outlined icon="pi pi-arrow-right"
                   icon-pos="right" :disabled="step.needsPatient && !profilesStore.selectedOlderAdult"
                   :aria-label="$t(`monitoring.getting-started.steps.${step.key}`)" @click="go(step)"/>
      </li>
    </ol>
  </article>
</template>

<style scoped>
.getting-started { border: 2px dashed var(--vt-secondary); }
.progress { height: 0.5rem; }
.step { display: flex; align-items: center; gap: 0.75rem; padding: 0.5rem 0.6rem; border-radius: 10px; background: var(--vt-background); }
.step-icon { font-size: 1.15rem; color: var(--vt-secondary); }
.step--done { opacity: 0.75; }
.step--done .step-icon { color: var(--vt-primary); }
.step--done span.flex-1 { text-decoration: line-through; }
</style>
