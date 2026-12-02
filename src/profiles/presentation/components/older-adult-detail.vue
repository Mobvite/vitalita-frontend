<script setup>
import {computed} from "vue";
import {useRouter} from "vue-router";
import {useI18n} from "vue-i18n";
import {useToast} from "primevue";
import useIamStore from "../../../iam/application/iam.store.js";
import useProfilesStore from "../../application/profiles.store.js";
import useCareContextStore from "../../../shared/application/care-context.store.js";
import {featureFlags} from "../../../shared/infrastructure/feature-flags.js";
import {useDateFormat} from "../../../shared/presentation/composables/use-date-format.js";
import ContactActions from "../../../shared/presentation/components/contact-actions.vue";
import {useSubmitGuard} from "../../../shared/presentation/composables/use-submit-guard.js";
import PhotoPicker from "./photo-picker.vue";
import ProfileAvatar from "./profile-avatar.vue";

/** Drawer with every data of an older adult and links to the screens of their care. */
const props = defineProps({olderAdult: {type: Object, default: null}});
const visible = defineModel('visible', {type: Boolean, default: false});
const {t} = useI18n();
const toast = useToast();
const iamStore = useIamStore();
const store = useProfilesStore();
const {isSubmitting: isSavingPhoto, guard: guardPhoto} = useSubmitGuard();
/** The store replaces the older adult after a save, so the drawer reads the latest copy. */
const current = computed(() => (props.olderAdult && store.getOlderAdultById(props.olderAdult.id)) || props.olderAdult);
const router = useRouter();
const careContext = useCareContextStore();
const {formatDate} = useDateFormat();

const contact = computed(() => current.value?.emergencyContact ?? {});

/**
 * Uploads and saves the photo right away (the PUT sends the full older adult).
 * @param {File} file - Image already checked by the picker.
 */
function changePhoto(file) {
  guardPhoto(async () => {
    if (await store.changeOlderAdultPhoto(current.value, file)) {
      toast.add({severity: 'success', summary: t('profiles.photo.saved'), life: 3000});
    } else {
      toast.add({severity: 'error', summary: t(store.errors[0] ?? 'profiles.photo.upload-failed'),
        detail: t('profiles.photo.formats'), life: 5000});
    }
  });
}

function removePhoto() {
  guardPhoto(async () => {
    if (await store.removeOlderAdultPhoto(current.value)) {
      toast.add({severity: 'success', summary: t('profiles.photo.older-adult-removed'), life: 3000});
    } else {
      toast.add({severity: 'error', summary: t(store.errors[0] ?? 'profiles.errors.save'), life: 4000});
    }
  });
}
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
             :header="current?.fullName ?? ''" :pt="{root: {style: 'width: min(32rem, 100vw)'}}">
    <div v-if="current" class="flex flex-column gap-4">
      <div class="flex align-items-center gap-3">
        <photo-picker v-if="iamStore.isCaregiver" :photo-url="current.photoUrl" :initials="current.initials" :busy="isSavingPhoto"
                      :aria-label="$t('profiles.photo.older-adult-aria', {name: current.fullName})"
                      :remove-message="$t('profiles.photo.older-adult-remove-message')"
                      class="flex-shrink-0" @select="changePhoto" @remove="removePhoto"/>
        <profile-avatar v-else :photo-url="current.photoUrl" :initials="current.initials" size="xlarge" class="patient-avatar"/>
        <dl class="m-0 detail-list">
          <div><dt>{{ $t('profiles.fields.birth-date') }}</dt>
            <dd>{{ current.birthDate ? formatDate(current.birthDate) : '—' }} · {{ $t('profiles.older-adults.age', {age: current.age}) }}</dd></div>
          <div><dt>DNI</dt><dd>{{ current.documentNumber || '—' }}</dd></div>
          <div><dt>{{ $t('profiles.fields.blood-type') }}</dt><dd class="font-bold">{{ current.bloodType || '—' }}</dd></div>
        </dl>
      </div>

      <section aria-labelledby="detail-allergies">
        <h3 id="detail-allergies" class="detail-title">{{ $t('profiles.fields.allergies') }}</h3>
        <div class="flex flex-wrap gap-1">
          <pv-tag v-for="item in current.allergies" :key="item" severity="danger" :value="item"/>
          <span v-if="!current.allergies.length" class="text-sm text-600">{{ $t('common.no-records') }}</span>
        </div>
      </section>
      <section aria-labelledby="detail-conditions">
        <h3 id="detail-conditions" class="detail-title">{{ $t('profiles.fields.chronic-conditions') }}</h3>
        <div class="flex flex-wrap gap-1">
          <pv-tag v-for="item in current.chronicConditions" :key="item" severity="primary" :value="item"/>
          <span v-if="!current.chronicConditions.length" class="text-sm text-600">{{ $t('common.no-records') }}</span>
        </div>
      </section>
      <section aria-labelledby="detail-observations">
        <h3 id="detail-observations" class="detail-title">{{ $t('profiles.fields.observations') }}</h3>
        <p class="m-0 text-sm white-space-prewrap">{{ current.observations || $t('common.no-records') }}</p>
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
.detail-list dt { color: var(--vt-text-secondary); }
.detail-list dd { margin: 0; }
.detail-title { font-size: 0.8rem; font-weight: 700; color: var(--vt-primary); margin: 0 0 0.4rem; }
.white-space-prewrap { white-space: pre-wrap; }
</style>
