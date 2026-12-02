<script setup>
import {computed} from "vue";
import {useRouter} from "vue-router";
import {useI18n} from "vue-i18n";
import useCareContextStore from "../../../shared/application/care-context.store.js";
import {featureFlags} from "../../../shared/infrastructure/feature-flags.js";
import {useDateFormat} from "../../../shared/presentation/composables/use-date-format.js";
import ContactActions from "../../../shared/presentation/components/contact-actions.vue";

/** Drawer with every data of an older adult and links to the screens of their care. */
const props = defineProps({olderAdult: {type: Object, default: null}});
const visible = defineModel('visible', {type: Boolean, default: false});
const {t} = useI18n();
const router = useRouter();
const careContext = useCareContextStore();
const {formatDate} = useDateFormat();

const contact = computed(() => props.olderAdult?.emergencyContact ?? {});
const links = computed(() => [
  {key: 'edit', icon: 'pi pi-pencil', label: t('common.edit'), to: {name: 'profiles-older-adult-edit', params: {id: props.olderAdult?.id}}},
  {key: 'medications', icon: 'pi pi-clock', label: t('profiles.older-adults.medications'), to: {name: 'monitoring-summary'}},
  ...(featureFlags.monitoringExtended
      ? [{key: 'records', icon: 'pi pi-folder-open', label: t('monitoring.records.title'), to: {name: 'monitoring-exams'}}] : []),
  {key: 'family', icon: 'pi pi-users', label: t('profiles.family.title'), to: {name: 'profiles-family-members'}}
]);

/** The care screens show the selected older adult, so the link selects this one first. */
function go(link) {
  if (link.key !== 'edit') careContext.selectOlderAdult(props.olderAdult.id);
  visible.value = false;
  router.push(link.to);
}
</script>

<template>
  <pv-drawer v-model:visible="visible" position="right" class="older-adult-drawer"
             :header="olderAdult?.fullName ?? ''" :pt="{root: {style: 'width: min(32rem, 100vw)'}}">
    <div v-if="olderAdult" class="flex flex-column gap-4">
      <div class="flex align-items-center gap-3">
        <pv-avatar :label="olderAdult.initials" size="xlarge" shape="circle" class="patient-avatar" aria-hidden="true"/>
        <dl class="m-0 detail-list">
          <div><dt>{{ $t('profiles.fields.birth-date') }}</dt>
            <dd>{{ olderAdult.birthDate ? formatDate(olderAdult.birthDate) : '—' }} · {{ $t('profiles.older-adults.age', {age: olderAdult.age}) }}</dd></div>
          <div><dt>DNI</dt><dd>{{ olderAdult.documentNumber || '—' }}</dd></div>
          <div><dt>{{ $t('profiles.fields.blood-type') }}</dt><dd class="font-bold">{{ olderAdult.bloodType || '—' }}</dd></div>
        </dl>
      </div>

      <section aria-labelledby="detail-allergies">
        <h3 id="detail-allergies" class="detail-title">{{ $t('profiles.fields.allergies') }}</h3>
        <div class="flex flex-wrap gap-1">
          <pv-tag v-for="item in olderAdult.allergies" :key="item" severity="danger" :value="item"/>
          <span v-if="!olderAdult.allergies.length" class="text-sm text-600">{{ $t('common.no-records') }}</span>
        </div>
      </section>
      <section aria-labelledby="detail-conditions">
        <h3 id="detail-conditions" class="detail-title">{{ $t('profiles.fields.chronic-conditions') }}</h3>
        <div class="flex flex-wrap gap-1">
          <pv-tag v-for="item in olderAdult.chronicConditions" :key="item" severity="info" :value="item"/>
          <span v-if="!olderAdult.chronicConditions.length" class="text-sm text-600">{{ $t('common.no-records') }}</span>
        </div>
      </section>
      <section aria-labelledby="detail-observations">
        <h3 id="detail-observations" class="detail-title">{{ $t('profiles.fields.observations') }}</h3>
        <p class="m-0 text-sm white-space-prewrap">{{ olderAdult.observations || $t('common.no-records') }}</p>
      </section>
      <section aria-labelledby="detail-contact">
        <h3 id="detail-contact" class="detail-title">{{ $t('profiles.fields.emergency-contact') }}</h3>
        <template v-if="contact.name || contact.phoneNumber">
          <p class="m-0 font-semibold">{{ contact.name }}</p>
          <p class="m-0 text-sm text-600 mb-2">
            {{ contact.relationship ? $t(`profiles.relationships.${contact.relationship}`) : '' }}
            <template v-if="contact.phoneNumber"> · {{ contact.phoneNumber }}</template>
          </p>
          <contact-actions :name="contact.name" :phone-number="contact.phoneNumber"/>
        </template>
        <p v-else class="m-0 text-sm text-600">{{ $t('common.no-records') }}</p>
      </section>

      <nav :aria-label="$t('profiles.older-adults.detail-links')" class="grid m-0">
        <div v-for="link in links" :key="link.key" class="col-6 p-1">
          <pv-button :label="link.label" :icon="link.icon" outlined class="w-full" @click="go(link)"/>
        </div>
      </nav>
    </div>
  </pv-drawer>
</template>

<style scoped>
.patient-avatar { background: var(--vt-mint); color: var(--vt-primary); font-weight: 700; flex-shrink: 0; }
.detail-list { display: flex; flex-direction: column; gap: 0.25rem; font-size: 0.875rem; }
.detail-list div { display: flex; gap: 0.4rem; flex-wrap: wrap; }
.detail-list dt { color: var(--p-text-muted-color, #6B7280); }
.detail-list dd { margin: 0; }
.detail-title { font-size: 0.8rem; font-weight: 700; color: var(--vt-primary); margin: 0 0 0.4rem; }
.white-space-prewrap { white-space: pre-wrap; }
</style>
