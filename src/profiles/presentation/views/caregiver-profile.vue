<script setup>
import {computed, onMounted, reactive, ref, watch} from "vue";
import {useI18n} from "vue-i18n";
import {useConfirm, useToast} from "primevue";
import useIamStore from "../../../iam/application/iam.store.js";
import useProfilesStore from "../../application/profiles.store.js";
import useCareContextStore from "../../../shared/application/care-context.store.js";
import {CaregiverProfile} from "../../domain/model/caregiver-profile.entity.js";
import {FamilyMemberProfile} from "../../domain/model/family-member-profile.entity.js";
import {PHOTO_CONTENT_TYPES, ProfilePhoto} from "../../domain/model/profile-photo.js";
import {PERU_PREFIX, PeruPhone} from "../../domain/model/peru-phone.js";
import SuggestionTagsInput from "../components/suggestion-tags-input.vue";
import CaregiverAvatar from "../components/caregiver-avatar.vue";
import {CERTIFICATIONS, PROFESSIONAL_TITLES} from "../constants/caregiver-suggestions.js";
import {filterSuggestions} from "../../../monitoring/presentation/constants/form-suggestions.js";
import {useSubmitGuard} from "../../../shared/presentation/composables/use-submit-guard.js";
import FieldError from "../../../shared/presentation/components/field-error.vue";
import ContactActions from "../../../shared/presentation/components/contact-actions.vue";

/** Max length of "About me" in the Vitalita API. */
const BIO_MAX_LENGTH = 500;

const {t, locale} = useI18n();
const toast = useToast();
const confirm = useConfirm();
const iamStore = useIamStore();
const store = useProfilesStore();
const careContext = useCareContextStore();
const {isSubmitting, guard} = useSubmitGuard();
const {isSubmitting: isSavingPhoto, guard: guardPhoto} = useSubmitGuard();
/** Errors by field of the form being saved. */
const fieldErrors = ref({});
const lang = computed(() => locale.value === 'es' ? 'es' : 'en');

/**
 * @param {{firstName: string, lastName: string}} data - Names typed in the form.
 * @returns {Object<string, string>} Errors by field.
 */
function validateNames(data) {
  const errors = {};
  if (!data.firstName.trim()) errors.firstName = 'iam.validation.required';
  if (!data.lastName.trim()) errors.lastName = 'iam.validation.required';
  return errors;
}

/** phoneNumber holds only the 9 digits typed after +51. */
const form = reactive({firstName: '', lastName: '', phoneNumber: '', professionalTitle: '', bio: '', certifications: []});
/** Own data of a family member, shown next to the profile of the caregiver in charge. */
const familyForm = reactive({firstName: '', lastName: '', phoneNumber: ''});
const shownProfile = computed(() => iamStore.isCaregiver ? store.caregiverProfile : store.responsibleCaregiver);
const titleSuggestions = ref([]);

function searchTitles(event) {
  titleSuggestions.value = filterSuggestions(PROFESSIONAL_TITLES[lang.value], event.query);
}

/** Parts of the profile that count for "Profile completed", with the field to focus. */
const completion = computed(() => {
  const profile = shownProfile.value;
  const items = [
    {key: 'photo', done: Boolean(profile?.photoUrl)},
    {key: 'professional-title', done: Boolean(profile?.professionalTitle)},
    {key: 'phone', done: Boolean(profile?.phoneNumber)},
    {key: 'bio', done: Boolean(profile?.bio)},
    {key: 'certifications', done: Boolean(profile?.certifications?.length)}
  ];
  const done = items.filter(item => item.done).length;
  return {percent: Math.round(done / items.length * 100), missing: items.filter(item => !item.done)};
});

function fillForm() {
  if (!store.caregiverProfile) return;
  const {firstName, lastName, phoneNumber, professionalTitle, bio, certifications} = store.caregiverProfile;
  Object.assign(form, {firstName, lastName, phoneNumber: PeruPhone.localPart(phoneNumber), professionalTitle, bio,
    certifications: [...certifications]});
}

async function load() {
  await store.initialize(iamStore.currentUserId, iamStore.isCaregiver);
  profileLoaded.value = store.errors.length === 0;
  if (iamStore.isCaregiver) fillForm();
  else {
    fillFamilyForm();
    await store.fetchResponsibleCaregiver();
  }
}

function fillFamilyForm() {
  if (!store.familyMemberProfile) return;
  const {firstName, lastName, phoneNumber} = store.familyMemberProfile;
  Object.assign(familyForm, {firstName, lastName, phoneNumber});
}

const saveFamilyMember = () => guard(async () => {
  fieldErrors.value = validateNames(familyForm);
  if (Object.keys(fieldErrors.value).length > 0) return;
  const updated = new FamilyMemberProfile({...store.familyMemberProfile, ...familyForm});
  if (await store.updateFamilyMemberProfile(updated)) {
    toast.add({severity: 'success', summary: t('profiles.family-member.saved'), life: 3000});
  }
});

/** True when the account was created but the profile step did not finish. */
const profileLoaded = ref(false);
const isProfileMissing = computed(() => profileLoaded.value && iamStore.isCaregiver && !store.caregiverProfile);

const save = () => guard(async () => {
  const errors = validateNames(form);
  const phoneError = PeruPhone.validate(form.phoneNumber);
  if (phoneError) errors.phoneNumber = phoneError;
  fieldErrors.value = errors;
  if (Object.keys(errors).length > 0) return;
  const data = {...form, professionalTitle: form.professionalTitle.trim(), phoneNumber: PeruPhone.toSaved(form.phoneNumber)};
  const saved = isProfileMissing.value
    ? await store.createCaregiverProfile({...data, userId: iamStore.currentUserId})
    : await store.updateCaregiverProfile(new CaregiverProfile({...store.caregiverProfile, ...data}));
  if (saved) {
    fillForm();
    toast.add({severity: 'success', summary: t('profiles.caregiver.saved'), life: 3000});
  }
});

// ---------- Photo ----------
/** Hidden file input opened by the avatar. */
const photoInput = ref(null);

function openPhotoPicker() {
  if (isSavingPhoto.value) return;
  photoInput.value?.click();
}

function showPhotoError(key) {
  toast.add({severity: 'error', summary: t(key), detail: t('profiles.photo.formats'), life: 5000});
}

/**
 * Uploads the chosen image right away; the store replaces the profile, so the card,
 * the side menu and the emergency summary show the new photo at once.
 * @param {Event} event - Change event of the hidden input.
 */
function onPhotoChosen(event) {
  const file = event.target.files?.[0];
  // Clearing the input lets the same file be chosen again after an error.
  event.target.value = '';
  if (!file) return;
  const error = ProfilePhoto.validateFile(file);
  if (error) {
    showPhotoError(error);
    return;
  }
  guardPhoto(async () => {
    if (await store.changeCaregiverPhoto(file)) {
      toast.add({severity: 'success', summary: t('profiles.photo.saved'), life: 3000});
    } else {
      showPhotoError(store.errors[0] ?? 'profiles.photo.upload-failed');
    }
  });
}

function confirmRemovePhoto() {
  confirm.require({
    header: t('profiles.photo.remove-header'),
    message: t('profiles.photo.remove-message'),
    icon: 'pi pi-exclamation-triangle',
    rejectProps: {label: t('common.cancel'), severity: 'secondary', text: true},
    acceptProps: {label: t('profiles.photo.remove'), severity: 'danger'},
    accept: () => guardPhoto(async () => {
      if (await store.removeCaregiverPhoto()) {
        toast.add({severity: 'success', summary: t('profiles.photo.removed'), life: 3000});
      } else {
        toast.add({severity: 'error', summary: t(store.errors[0] ?? 'profiles.errors.save'), life: 4000});
      }
    })
  });
}

onMounted(load);
watch(() => careContext.selectedOlderAdultId, () => { if (iamStore.isFamilyMember) store.fetchResponsibleCaregiver(); });
</script>

<template>
  <section class="grid" aria-labelledby="caregiver-page-title">
    <div class="col-12">
      <h1 id="caregiver-page-title" class="vt-page-title">
        {{ $t(iamStore.isCaregiver ? 'profiles.caregiver.title' : 'profiles.caregiver.family-title') }}
      </h1>
      <p class="vt-page-subtitle">{{ $t(iamStore.isCaregiver ? 'profiles.caregiver.subtitle' : 'profiles.caregiver.family-subtitle') }}</p>
    </div>
    <div class="col-12 lg:col-4">
      <article class="vt-card flex flex-column align-items-center text-center gap-2 profile-card" aria-live="polite">
        <template v-if="iamStore.isCaregiver && store.caregiverProfile">
          <button type="button" class="avatar-picker" :class="{'avatar-picker--busy': isSavingPhoto}"
                  :aria-label="$t('profiles.photo.change-aria')" :aria-busy="isSavingPhoto" :disabled="isSavingPhoto"
                  @click="openPhotoPicker">
            <caregiver-avatar :photo-url="shownProfile?.photoUrl" :initials="shownProfile?.initials" size="xlarge" class="profile-avatar"/>
            <span class="avatar-overlay" aria-hidden="true">
              <pv-progress-spinner v-if="isSavingPhoto" stroke-width="5" class="avatar-spinner"/>
              <span v-else class="avatar-overlay-text">{{ $t('profiles.photo.change') }}</span>
            </span>
            <span class="avatar-camera" aria-hidden="true"><i class="pi pi-camera"/></span>
          </button>
          <input ref="photoInput" type="file" :accept="PHOTO_CONTENT_TYPES.join(',')" class="hidden" tabindex="-1" aria-hidden="true"
                 @change="onPhotoChosen"/>
          <button v-if="store.caregiverProfile.photoUrl" type="button" class="remove-photo-link" :disabled="isSavingPhoto"
                  @click="confirmRemovePhoto">
            {{ $t('profiles.photo.remove') }}
          </button>
        </template>
        <caregiver-avatar v-else :photo-url="shownProfile?.photoUrl" :initials="shownProfile?.initials" size="xlarge" class="profile-avatar"/>

        <h2 id="caregiver-title" class="text-xl mt-2">{{ shownProfile?.fullName || $t('common.loading') }}</h2>
        <p class="m-0 text-600">{{ shownProfile?.professionalTitle || $t('profiles.caregiver.no-title') }}</p>
        <template v-if="shownProfile?.phoneNumber">
          <p class="m-0 text-sm"><i class="pi pi-phone mr-1" aria-hidden="true"/>{{ shownProfile.phoneNumber }}</p>
          <contact-actions :name="shownProfile.fullName" :phone-number="shownProfile.phoneNumber" class="justify-content-center"/>
        </template>
        <p v-if="shownProfile?.bio" class="m-0 text-sm text-600 bio-text">{{ shownProfile.bio }}</p>
        <div v-if="shownProfile?.certifications?.length" class="flex flex-wrap justify-content-center gap-1 mt-2">
          <pv-tag v-for="certification in shownProfile.certifications" :key="certification" :value="certification" icon="pi pi-verified"/>
        </div>

        <div v-if="iamStore.isCaregiver && store.caregiverProfile" class="w-full text-left mt-3 completion">
          <div class="flex justify-content-between text-sm font-semibold mb-2">
            <span id="completion-label">{{ $t('profiles.caregiver.completion', {percent: completion.percent}) }}</span>
          </div>
          <pv-progress-bar :value="completion.percent" :show-value="false" class="completion-bar" aria-labelledby="completion-label"/>
          <template v-if="completion.missing.length">
            <p class="m-0 mt-2 text-xs text-600">{{ $t('profiles.caregiver.missing') }}</p>
            <ul class="list-none p-0 m-0 mt-1 flex flex-wrap gap-1">
              <li v-for="item in completion.missing" :key="item.key" class="vt-chip vt-chip--alert">
                {{ $t(`profiles.caregiver.parts.${item.key}`) }}
              </li>
            </ul>
          </template>
        </div>
      </article>
    </div>

    <div v-if="iamStore.isCaregiver" class="col-12 lg:col-8">
      <form class="vt-card" novalidate @submit.prevent="save">
        <h3 class="text-lg mb-3">{{ $t('profiles.caregiver.edit') }}</h3>
        <pv-message v-if="isProfileMissing" severity="warn" class="mb-3">{{ $t('profiles.caregiver.complete-profile') }}</pv-message>

        <fieldset class="form-section">
          <legend>{{ $t('profiles.caregiver.sections.personal') }}</legend>
          <div class="grid">
            <div class="col-12 md:col-6 flex flex-column gap-2">
              <label for="caregiver-first-name">{{ $t('iam.fields.first-name') }} *</label>
              <pv-input-text id="caregiver-first-name" v-model="form.firstName" autocomplete="given-name" aria-required="true"
                             :invalid="Boolean(fieldErrors.firstName)" aria-describedby="caregiver-first-name-error"/>
              <field-error id="caregiver-first-name-error" :error="fieldErrors.firstName"/>
            </div>
            <div class="col-12 md:col-6 flex flex-column gap-2">
              <label for="caregiver-last-name">{{ $t('iam.fields.last-name') }} *</label>
              <pv-input-text id="caregiver-last-name" v-model="form.lastName" autocomplete="family-name" aria-required="true"
                             :invalid="Boolean(fieldErrors.lastName)" aria-describedby="caregiver-last-name-error"/>
              <field-error id="caregiver-last-name-error" :error="fieldErrors.lastName"/>
            </div>
            <div class="col-12 md:col-6 flex flex-column gap-2">
              <label for="caregiver-phone">{{ $t('profiles.fields.phone') }}</label>
              <pv-input-group>
                <pv-input-group-addon aria-hidden="true">{{ PERU_PREFIX }}</pv-input-group-addon>
                <pv-input-text id="caregiver-phone" v-model="form.phoneNumber" inputmode="numeric" autocomplete="tel-national"
                               maxlength="11" placeholder="987654321" :invalid="Boolean(fieldErrors.phoneNumber)"
                               :aria-label="$t('profiles.fields.phone-peru')" aria-describedby="caregiver-phone-help caregiver-phone-error"/>
              </pv-input-group>
              <small id="caregiver-phone-help" class="text-600">{{ $t('profiles.fields.phone-help') }}</small>
              <field-error id="caregiver-phone-error" :error="fieldErrors.phoneNumber"/>
            </div>
          </div>
        </fieldset>

        <fieldset class="form-section">
          <legend>{{ $t('profiles.caregiver.sections.professional') }}</legend>
          <div class="grid">
            <div class="col-12 flex flex-column gap-2">
              <label for="professional-title">{{ $t('profiles.fields.professional-title') }}</label>
              <pv-auto-complete input-id="professional-title" v-model="form.professionalTitle" :suggestions="titleSuggestions"
                                dropdown fluid maxlength="100" :placeholder="$t('profiles.fields.professional-title-placeholder')"
                                @complete="searchTitles"/>
            </div>
            <div class="col-12 flex flex-column gap-2">
              <label for="certifications">{{ $t('profiles.fields.certifications') }}</label>
              <suggestion-tags-input v-model="form.certifications" input-id="certifications" :options="CERTIFICATIONS[lang]"
                                     :placeholder="$t('profiles.fields.certifications-suggest')"/>
            </div>
          </div>
        </fieldset>

        <fieldset class="form-section">
          <legend>{{ $t('profiles.caregiver.sections.about') }}</legend>
          <div class="flex flex-column gap-2">
            <label for="bio">{{ $t('profiles.fields.bio') }}</label>
            <pv-textarea id="bio" v-model="form.bio" rows="4" auto-resize :maxlength="BIO_MAX_LENGTH" aria-describedby="bio-count"
                         :placeholder="$t('profiles.fields.bio-placeholder')"/>
            <small id="bio-count" class="text-600 text-right" aria-live="polite">
              {{ $t('profiles.fields.characters', {count: form.bio.length, max: BIO_MAX_LENGTH}) }}
            </small>
          </div>
        </fieldset>

        <div aria-live="polite">
          <pv-message v-for="error in store.errors" :key="error" severity="error" class="mb-3">{{ $t(error) }}</pv-message>
        </div>
        <div class="flex justify-content-end">
          <pv-button type="submit" :label="$t('common.save')" icon="pi pi-check" :loading="isSubmitting"/>
        </div>
      </form>
    </div>

    <div v-else-if="store.familyMemberProfile" class="col-12 lg:col-8">
      <form class="vt-card" novalidate aria-labelledby="family-member-title" @submit.prevent="saveFamilyMember">
        <h3 id="family-member-title" class="text-lg mb-3">{{ $t('profiles.family-member.edit') }}</h3>
        <div class="grid">
          <div class="col-12 md:col-6 flex flex-column gap-2">
            <label for="family-member-first-name">{{ $t('iam.fields.first-name') }} *</label>
            <pv-input-text id="family-member-first-name" v-model="familyForm.firstName" autocomplete="given-name" aria-required="true" :invalid="Boolean(fieldErrors.firstName)"
                          aria-describedby="family-member-first-name-error"/>
            <field-error id="family-member-first-name-error" :error="fieldErrors.firstName"/>
          </div>
          <div class="col-12 md:col-6 flex flex-column gap-2">
            <label for="family-member-last-name">{{ $t('iam.fields.last-name') }} *</label>
            <pv-input-text id="family-member-last-name" v-model="familyForm.lastName" autocomplete="family-name" aria-required="true" :invalid="Boolean(fieldErrors.lastName)"
                          aria-describedby="family-member-last-name-error"/>
            <field-error id="family-member-last-name-error" :error="fieldErrors.lastName"/>
          </div>
          <div class="col-12 md:col-6 flex flex-column gap-2">
            <label for="family-member-phone">{{ $t('profiles.fields.phone') }}</label>
            <pv-input-text id="family-member-phone" v-model="familyForm.phoneNumber" inputmode="tel" autocomplete="tel"/>
          </div>
        </div>
        <div aria-live="polite">
          <pv-message v-for="error in store.errors" :key="error" severity="error" class="mb-3">{{ $t(error) }}</pv-message>
        </div>
        <div class="flex justify-content-end">
          <pv-button type="submit" :label="$t('common.save')" icon="pi pi-check" :loading="isSubmitting"/>
        </div>
      </form>
    </div>
  </section>
</template>

<style scoped>
.profile-avatar { width: 6rem !important; height: 6rem !important; font-size: 2rem; }
.avatar-picker {
  position: relative; width: 6rem; height: 6rem; padding: 0; border: none; border-radius: 50%;
  background: transparent; cursor: pointer;
}
.avatar-picker:focus-visible { outline: 3px solid var(--vt-secondary); outline-offset: 3px; }
.avatar-picker--busy { cursor: progress; }
.avatar-overlay {
  position: absolute; inset: 0; border-radius: 50%; display: grid; place-items: center;
  background: rgba(11, 31, 28, 0.45); color: #fff; opacity: 0; transition: opacity 0.15s;
}
/* At rest the initials or the photo stay clear: the layer shows on mouse hover, keyboard focus or while uploading.
   On touch screens only the camera badge is shown. */
@media (hover: hover) and (pointer: fine) {
  .avatar-picker:hover .avatar-overlay { opacity: 1; }
}
.avatar-picker:focus-visible .avatar-overlay, .avatar-picker--busy .avatar-overlay { opacity: 1; }
.avatar-overlay-text { font-size: 0.75rem; font-weight: 600; padding: 0 0.5rem; }
.avatar-spinner { width: 2.25rem; height: 2.25rem; }
.avatar-spinner :deep(circle) { stroke: #fff !important; }
.avatar-camera {
  position: absolute; right: -0.1rem; bottom: -0.1rem; width: 2rem; height: 2rem; border-radius: 50%;
  display: grid; place-items: center; background: var(--vt-primary); color: #fff; border: 2px solid var(--vt-surface);
  font-size: 0.85rem; box-shadow: var(--vt-shadow);
}
.remove-photo-link {
  border: none; background: none; padding: 0.25rem; cursor: pointer; font-size: 0.8rem;
  color: var(--vt-danger); text-decoration: underline;
}
.remove-photo-link:disabled { opacity: 0.5; cursor: default; }
.bio-text { white-space: pre-wrap; overflow-wrap: anywhere; }
.completion-bar { height: 0.5rem; }
.form-section { border: none; padding: 0; margin: 0 0 1.5rem; min-width: 0; }
.form-section legend { font-weight: 700; margin-bottom: 0.75rem; color: var(--vt-primary); }
label { font-size: 0.875rem; font-weight: 500; }
@media (min-width: 992px) {
  .profile-card { position: sticky; top: 5rem; }
}
</style>
