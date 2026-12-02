<script setup>
import {computed, onMounted, reactive} from "vue";
import {useRoute, useRouter} from "vue-router";
import {useI18n} from "vue-i18n";
import {useToast} from "primevue";
import useIamStore from "../../../iam/application/iam.store.js";
import useProfilesStore from "../../application/profiles.store.js";
import {OlderAdult} from "../../domain/model/older-adult.entity.js";
import {FamilyRelationship} from "../../domain/model/family-relationship.js";
import SuggestionTagsInput from "../components/suggestion-tags-input.vue";
import PhotoPicker from "../components/photo-picker.vue";
import {COMMON_ALLERGIES, COMMON_CHRONIC_CONDITIONS} from "../constants/health-suggestions.js";
import {useSubmitGuard} from "../../../shared/presentation/composables/use-submit-guard.js";
import ViewPlansButton from "../../../subscriptions/presentation/components/view-plans-button.vue";

const {t, locale} = useI18n();
const lang = computed(() => locale.value === 'es' ? 'es' : 'en');
const route = useRoute();
const router = useRouter();
const toast = useToast();
const iamStore = useIamStore();
const store = useProfilesStore();
const {isSubmitting, guard} = useSubmitGuard();
const {isSubmitting: isUploadingPhoto, guard: guardPhoto} = useSubmitGuard();

const isEdit = computed(() => route.name === 'profiles-older-adult-edit');
const bloodTypes = ['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'];
const relationshipOptions = computed(() => Object.values(FamilyRelationship)
    .map(value => ({label: t(`profiles.relationships.${value}`), value})));

const form = reactive({
  firstName: '', lastName: '', birthDate: null, documentNumber: '', bloodType: '',
  allergies: [], chronicConditions: [], observations: '',
  contactName: '', contactPhone: '', contactRelationship: FamilyRelationship.SON,
  photoUrl: '', submitted: false
});

/** Initials shown while there is no photo, taken from the names typed so far. */
const initials = computed(() => `${form.firstName.trim().charAt(0)}${form.lastName.trim().charAt(0)}`.toUpperCase() || '?');
const photoAria = computed(() => form.firstName.trim()
    ? t('profiles.photo.older-adult-aria', {name: `${form.firstName} ${form.lastName}`.trim()})
    : t('profiles.photo.older-adult-aria-new'));

/**
 * Uploads the chosen photo right away; it is saved with the rest of the form.
 * @param {File} file - Image already checked by the picker.
 */
function changePhoto(file) {
  guardPhoto(async () => {
    const photoUrl = await store.uploadOlderAdultPhoto(file);
    if (photoUrl) {
      form.photoUrl = photoUrl;
      toast.add({severity: 'success', summary: t('profiles.photo.ready'), life: 3000});
    } else {
      toast.add({severity: 'error', summary: t(store.errors[0] ?? 'profiles.photo.upload-failed'),
        detail: t('profiles.photo.formats'), life: 5000});
    }
  });
}

const invalid = computed(() => ({
  firstName: form.submitted && !form.firstName.trim(),
  lastName: form.submitted && !form.lastName.trim(),
  birthDate: form.submitted && !form.birthDate,
  documentNumber: form.submitted && form.documentNumber !== '' && !/^\d{8}$/.test(form.documentNumber)
}));

onMounted(async () => {
  await store.initialize(iamStore.currentUserId, iamStore.isCaregiver);
  if (!isEdit.value) return;
  const olderAdult = store.getOlderAdultById(route.params.id);
  if (!olderAdult) return router.replace({name: 'profiles-older-adults'});
  Object.assign(form, {
    firstName: olderAdult.firstName, lastName: olderAdult.lastName,
    birthDate: olderAdult.birthDate ? new Date(`${olderAdult.birthDate}T00:00:00`) : null,
    documentNumber: olderAdult.documentNumber, bloodType: olderAdult.bloodType,
    allergies: [...olderAdult.allergies], chronicConditions: [...olderAdult.chronicConditions],
    observations: olderAdult.observations, contactName: olderAdult.emergencyContact.name,
    contactPhone: olderAdult.emergencyContact.phoneNumber,
    contactRelationship: olderAdult.emergencyContact.relationship || FamilyRelationship.SON,
    photoUrl: olderAdult.photoUrl
  });
});

/**
 * Formats the picked day as a DateOnly ("YYYY-MM-DD") with the local calendar,
 * so the day never moves because of the time zone.
 * @param {Date|null} date - Picked date.
 * @returns {string|null} Date or null.
 */
function toIsoDate(date) {
  if (!date) return null;
  const pad = value => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

const save = () => guard(async () => {
  form.submitted = true;
  if (isUploadingPhoto.value || Object.values(invalid.value).some(Boolean)) return;
  const current = isEdit.value ? store.getOlderAdultById(route.params.id) : null;
  const olderAdult = new OlderAdult({
    id: current?.id ?? null,
    caregiverId: current?.caregiverId ?? null,
    status: current?.status ?? 'Active',
    firstName: form.firstName, lastName: form.lastName, birthDate: toIsoDate(form.birthDate),
    documentNumber: form.documentNumber, bloodType: form.bloodType,
    allergies: form.allergies, chronicConditions: form.chronicConditions, observations: form.observations,
    photoUrl: form.photoUrl,
    emergencyContact: {name: form.contactName, phoneNumber: form.contactPhone, relationship: form.contactRelationship}
  });
  const saved = isEdit.value ? await store.updateOlderAdult(olderAdult) : await store.addOlderAdult(olderAdult);
  if (saved) {
    toast.add({severity: 'success', summary: t('profiles.older-adult-form.saved'), life: 3000});
    await router.push({name: 'profiles-older-adults'});
  }
});
</script>

<template>
  <form class="vt-card form-card" novalidate aria-labelledby="older-adult-form-title" @submit.prevent="save">
    <h1 id="older-adult-form-title" class="vt-page-title">
      {{ $t(isEdit ? 'profiles.older-adult-form.edit-title' : 'profiles.older-adult-form.new-title') }}
    </h1>
    <p class="vt-page-subtitle mb-4">{{ $t('profiles.older-adult-form.subtitle') }}</p>

    <fieldset class="form-section">
      <legend>{{ $t('profiles.older-adult-form.basic-data') }}</legend>
      <div class="photo-row">
        <photo-picker :photo-url="form.photoUrl" :initials="initials" :busy="isUploadingPhoto" :aria-label="photoAria"
                      :remove-message="$t('profiles.photo.older-adult-remove-message')"
                      @select="changePhoto" @remove="form.photoUrl = ''"/>
        <div>
          <p class="m-0 font-semibold">{{ $t('profiles.photo.older-adult-title') }}</p>
          <p class="m-0 text-sm text-600">{{ $t('profiles.photo.older-adult-hint') }}</p>
          <p class="m-0 text-xs text-600">{{ $t('profiles.photo.formats') }}</p>
        </div>
      </div>
      <div class="grid">
        <div class="col-12 md:col-6 flex flex-column gap-2">
          <label for="first-name">{{ $t('iam.fields.first-name') }} *</label>
          <pv-input-text id="first-name" v-model="form.firstName" :invalid="invalid.firstName" aria-required="true"/>
          <small v-if="invalid.firstName" class="p-error">{{ $t('iam.validation.required') }}</small>
        </div>
        <div class="col-12 md:col-6 flex flex-column gap-2">
          <label for="last-name">{{ $t('iam.fields.last-name') }} *</label>
          <pv-input-text id="last-name" v-model="form.lastName" :invalid="invalid.lastName" aria-required="true"/>
          <small v-if="invalid.lastName" class="p-error">{{ $t('iam.validation.required') }}</small>
        </div>
        <div class="col-12 md:col-4 flex flex-column gap-2">
          <label for="birth-date">{{ $t('profiles.fields.birth-date') }} *</label>
          <pv-date-picker input-id="birth-date" v-model="form.birthDate" date-format="dd/mm/yy" :max-date="new Date()"
                          show-icon :invalid="invalid.birthDate" aria-required="true"/>
          <small v-if="invalid.birthDate" class="p-error">{{ $t('iam.validation.required') }}</small>
        </div>
        <div class="col-12 md:col-4 flex flex-column gap-2">
          <label for="document-number">DNI</label>
          <pv-input-text id="document-number" v-model="form.documentNumber" maxlength="8" inputmode="numeric" :invalid="invalid.documentNumber"/>
          <small v-if="invalid.documentNumber" class="p-error">{{ $t('profiles.validation.document') }}</small>
        </div>
        <div class="col-12 md:col-4 flex flex-column gap-2">
          <label for="blood-type">{{ $t('profiles.fields.blood-type') }}</label>
          <pv-select input-id="blood-type" v-model="form.bloodType" :options="bloodTypes" show-clear/>
        </div>
      </div>
    </fieldset>

    <fieldset class="form-section">
      <legend>{{ $t('profiles.older-adult-form.health-data') }}</legend>
      <div class="grid">
        <div class="col-12 md:col-6 flex flex-column gap-2">
          <label for="allergies">{{ $t('profiles.fields.allergies') }}</label>
          <suggestion-tags-input v-model="form.allergies" input-id="allergies" :options="COMMON_ALLERGIES[lang]" :placeholder="$t('profiles.fields.allergies-placeholder')"/>
        </div>
        <div class="col-12 md:col-6 flex flex-column gap-2">
          <label for="chronic-conditions">{{ $t('profiles.fields.chronic-conditions') }}</label>
          <suggestion-tags-input v-model="form.chronicConditions" input-id="chronic-conditions" :options="COMMON_CHRONIC_CONDITIONS[lang]" :placeholder="$t('profiles.fields.conditions-placeholder')"/>
        </div>
        <div class="col-12 flex flex-column gap-2">
          <label for="observations">{{ $t('profiles.fields.observations') }}</label>
          <pv-textarea id="observations" v-model="form.observations" rows="3" auto-resize/>
        </div>
      </div>
    </fieldset>

    <fieldset class="form-section">
      <legend>{{ $t('profiles.fields.emergency-contact') }}</legend>
      <div class="grid">
        <div class="col-12 md:col-5 flex flex-column gap-2">
          <label for="contact-name">{{ $t('profiles.fields.contact-name') }}</label>
          <pv-input-text id="contact-name" v-model="form.contactName" autocomplete="off"/>
        </div>
        <div class="col-12 md:col-4 flex flex-column gap-2">
          <label for="contact-phone">{{ $t('profiles.fields.phone') }}</label>
          <pv-input-text id="contact-phone" v-model="form.contactPhone" inputmode="tel"/>
        </div>
        <div class="col-12 md:col-3 flex flex-column gap-2">
          <label for="contact-relationship">{{ $t('profiles.family.relationship') }}</label>
          <pv-select input-id="contact-relationship" v-model="form.contactRelationship" :options="relationshipOptions"
                     option-label="label" option-value="value"/>
        </div>
      </div>
    </fieldset>

    <div aria-live="polite">
      <pv-message v-for="error in store.errors" :key="error" severity="error" class="mb-3">
          <div class="flex flex-wrap align-items-center justify-content-between gap-2 w-full">
            <span>{{ $t(error) }}</span>
            <view-plans-button v-if="['profiles.errors.plan-limit', 'profiles.errors.family-limit'].includes(error)"/>
          </div>
        </pv-message>
    </div>

    <div class="flex justify-content-end gap-2">
      <pv-button :label="$t('common.cancel')" text severity="secondary" @click="router.back()"/>
      <pv-button type="submit" :label="$t('common.save')" icon="pi pi-check" :loading="isSubmitting" :disabled="isUploadingPhoto"/>
    </div>
  </form>
</template>

<style scoped>
.form-card { max-width: 60rem; }
.form-section { border: none; padding: 0; margin: 0 0 1.5rem; }
.form-section legend { font-weight: 700; margin-bottom: 0.75rem; color: var(--vt-primary); }
.photo-row { display: flex; align-items: center; gap: 1rem; margin-bottom: 1rem; }
@media (max-width: 480px) {
  .photo-row { flex-direction: column; text-align: center; }
}
label { font-size: 0.875rem; font-weight: 500; }
</style>
