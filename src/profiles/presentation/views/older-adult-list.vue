<script setup>
import {computed, onMounted, ref} from "vue";
import {useRouter} from "vue-router";
import {useI18n} from "vue-i18n";
import {useConfirm, useToast} from "primevue";
import useIamStore from "../../../iam/application/iam.store.js";
import useProfilesStore from "../../application/profiles.store.js";
import useSubscriptionsStore from "../../../subscriptions/application/subscriptions.store.js";
import useCareContextStore from "../../../shared/application/care-context.store.js";
import ContactActions from "../../../shared/presentation/components/contact-actions.vue";
import ViewPlansButton from "../../../subscriptions/presentation/components/view-plans-button.vue";
import OlderAdultDetail from "../components/older-adult-detail.vue";

const router = useRouter();
const {t} = useI18n();
const confirm = useConfirm();
const toast = useToast();
const iamStore = useIamStore();
const store = useProfilesStore();
const subscriptionsStore = useSubscriptionsStore();
const careContext = useCareContextStore();

const canAddOlderAdult = computed(() => subscriptionsStore.canManageAnotherOlderAdult(store.olderAdultsCount));
const detailVisible = ref(false);
const detailOlderAdult = ref(null);

function openDetail(olderAdult) {
  detailOlderAdult.value = olderAdult;
  detailVisible.value = true;
}

/**
 * Asks before archiving. The API has no delete: the record is kept with Status Archived.
 * @param {import('../../domain/model/older-adult.entity.js').OlderAdult} olderAdult - Older adult to archive.
 */
function confirmArchive(olderAdult) {
  confirm.require({
    header: t('profiles.older-adults.archive-header'),
    message: t('profiles.older-adults.archive-message', {name: olderAdult.fullName}),
    icon: 'pi pi-exclamation-triangle',
    rejectProps: {label: t('common.cancel'), severity: 'secondary', text: true},
    acceptProps: {label: t('profiles.older-adults.archive'), severity: 'danger'},
    accept: async () => {
      if (await store.archiveOlderAdult(olderAdult)) {
        toast.add({severity: 'success', summary: t('profiles.older-adults.archived', {name: olderAdult.fullName}), life: 3000});
      } else {
        toast.add({severity: 'error', summary: t(store.errors[0] ?? 'profiles.errors.save'), life: 4000});
      }
    }
  });
}

onMounted(() => store.initialize(iamStore.currentUserId, iamStore.isCaregiver));
</script>

<template>
  <section aria-labelledby="older-adults-title">
    <div class="flex flex-wrap align-items-start justify-content-between gap-3 mb-4">
      <div>
        <h2 id="older-adults-title" class="vt-page-title">{{ $t('profiles.older-adults.title') }}</h2>
        <p class="vt-page-subtitle">
          {{ $t('profiles.older-adults.subtitle', {count: store.olderAdultsCount, max: subscriptionsStore.currentPlan.maxOlderAdults}) }}
        </p>
      </div>
      <pv-button :label="$t('profiles.older-adults.new')" icon="pi pi-plus" :disabled="!canAddOlderAdult"
                 @click="router.push({name: 'profiles-older-adult-new'})"/>
    </div>

    <pv-message v-if="!canAddOlderAdult" severity="warn" class="mb-3">
      <div class="flex flex-wrap align-items-center justify-content-between gap-2 w-full">
        <span>{{ $t('profiles.errors.plan-limit') }}</span>
        <view-plans-button/>
      </div>
    </pv-message>

    <div v-if="store.isLoading" class="grid">
      <div v-for="index in 2" :key="index" class="col-12 md:col-6"><pv-skeleton height="11rem"/></div>
    </div>

    <div v-else-if="store.olderAdultsCount === 0" class="vt-card empty-state">
      <i class="pi pi-user-plus" aria-hidden="true"/>
      <p class="m-0 text-600">{{ $t('profiles.older-adults.empty') }}</p>
      <pv-button v-if="canAddOlderAdult" :label="$t('profiles.older-adults.new')" icon="pi pi-plus"
                 @click="router.push({name: 'profiles-older-adult-new'})"/>
    </div>

    <ul v-else class="grid list-none p-0 m-0">
      <li v-for="olderAdult in store.olderAdults" :key="olderAdult.id" class="col-12 md:col-6">
        <article class="vt-card h-full flex flex-column gap-3 patient-card"
                 :class="{'selected-card': olderAdult.id === careContext.selectedOlderAdultId}"
                 :aria-label="olderAdult.fullName" @click="openDetail(olderAdult)">
          <div class="flex align-items-center gap-3">
            <pv-avatar :label="olderAdult.initials" size="large" shape="circle" class="patient-avatar" aria-hidden="true"/>
            <div class="flex-1">
              <h3 class="text-lg">
                <button type="button" class="card-title-button" :aria-label="$t('profiles.older-adults.open-detail', {name: olderAdult.fullName})"
                        @click.stop="openDetail(olderAdult)">{{ olderAdult.fullName }}</button>
              </h3>
              <p class="m-0 text-sm text-600">
                {{ $t('profiles.older-adults.age', {age: olderAdult.age}) }} · DNI {{ olderAdult.documentNumber || '—' }}
                · {{ $t('profiles.fields.blood-type') }} {{ olderAdult.bloodType || '—' }}
              </p>
            </div>
          </div>
          <div>
            <p class="m-0 text-xs font-semibold text-600 mb-1">{{ $t('profiles.fields.allergies') }}</p>
            <div class="flex flex-wrap gap-1">
              <pv-tag v-for="allergy in olderAdult.allergies" :key="allergy" severity="danger" :value="allergy"/>
              <span v-if="!olderAdult.allergies.length" class="text-sm text-600">{{ $t('common.no-records') }}</span>
            </div>
          </div>
          <div>
            <p class="m-0 text-xs font-semibold text-600 mb-1">{{ $t('profiles.fields.chronic-conditions') }}</p>
            <div class="flex flex-wrap gap-1">
              <pv-tag v-for="condition in olderAdult.chronicConditions" :key="condition" severity="info" :value="condition"/>
              <span v-if="!olderAdult.chronicConditions.length" class="text-sm text-600">{{ $t('common.no-records') }}</span>
            </div>
          </div>
          <div v-if="olderAdult.emergencyContact.name || olderAdult.emergencyContact.phoneNumber">
            <p class="m-0 text-xs font-semibold text-600 mb-1">{{ $t('profiles.fields.emergency-contact') }}</p>
            <p class="m-0 text-sm mb-2">
              {{ olderAdult.emergencyContact.name }}
              <span v-if="olderAdult.emergencyContact.relationship" class="text-600">
                · {{ $t(`profiles.relationships.${olderAdult.emergencyContact.relationship}`) }}
              </span>
            </p>
            <contact-actions :name="olderAdult.emergencyContact.name" :phone-number="olderAdult.emergencyContact.phoneNumber"/>
          </div>
          <div class="flex flex-wrap gap-2 mt-auto" @click.stop>
            <span v-if="olderAdult.id === careContext.selectedOlderAdultId" class="vt-chip selected-chip">
              <i class="pi pi-check-circle" aria-hidden="true"/> {{ $t('profiles.older-adults.selected') }}
            </span>
            <pv-button v-else :label="$t('profiles.older-adults.select')" size="small" outlined
                       @click="careContext.selectOlderAdult(olderAdult.id)"/>
            <pv-button :label="$t('common.edit')" icon="pi pi-pencil" size="small" text
                       @click="router.push({name: 'profiles-older-adult-edit', params: {id: olderAdult.id}})"/>
            <pv-button :label="$t('profiles.older-adults.archive')" icon="pi pi-inbox" size="small" text severity="danger"
                       :aria-label="$t('profiles.older-adults.archive-for', {name: olderAdult.fullName})"
                       @click="confirmArchive(olderAdult)"/>
          </div>
        </article>
      </li>
    </ul>
    <older-adult-detail v-model:visible="detailVisible" :older-adult="detailOlderAdult"/>
  </section>
</template>

<style scoped>
.patient-avatar { background: var(--vt-mint); color: var(--vt-primary); font-weight: 700; }
.selected-card { border-color: var(--vt-secondary); box-shadow: 0 0 0 2px var(--vt-mint); }
.selected-chip { display: inline-flex; align-items: center; gap: 0.35rem; }
.patient-card { cursor: pointer; transition: box-shadow 0.15s; }
.patient-card:hover { box-shadow: 0 4px 14px rgba(15, 76, 58, 0.12); }
.card-title-button { all: unset; cursor: pointer; font: inherit; color: inherit; border-radius: 4px; }
.card-title-button:focus-visible { outline: 3px solid var(--vt-secondary); outline-offset: 2px; }
.empty-state { display: flex; flex-direction: column; align-items: center; gap: 0.75rem; text-align: center; padding: 2rem 1rem; }
.empty-state > .pi { font-size: 2rem; color: var(--vt-secondary); }
</style>
