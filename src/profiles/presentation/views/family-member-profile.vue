<script setup>
import {computed, onMounted, reactive, ref} from "vue";
import {useI18n} from "vue-i18n";
import {useToast} from "primevue";
import useIamStore from "../../../iam/application/iam.store.js";
import useProfilesStore from "../../application/profiles.store.js";
import {FamilyMemberProfile} from "../../domain/model/family-member-profile.entity.js";
import {PERU_PREFIX, PeruPhone} from "../../domain/model/peru-phone.js";
import PhotoPicker from "../components/photo-picker.vue";
import ProfileAvatar from "../components/profile-avatar.vue";
import {useSubmitGuard} from "../../../shared/presentation/composables/use-submit-guard.js";
import FieldError from "../../../shared/presentation/components/field-error.vue";
import ContactActions from "../../../shared/presentation/components/contact-actions.vue";

/**
 * "My profile" of a family member: the same layout as the caregiver profile, with the photo,
 * the contact data, the older adults the family member can follow and the "Profile completed" bar.
 */
const {t} = useI18n();
const toast = useToast();
const iamStore = useIamStore();
const store = useProfilesStore();
const {isSubmitting, guard} = useSubmitGuard();
const {isSubmitting: isSavingPhoto, guard: guardPhoto} = useSubmitGuard();
/** Errors by field of the form. */
const fieldErrors = ref({});

/** phoneNumber holds only the 9 digits typed after +51. */
const form = reactive({firstName: '', lastName: '', phoneNumber: ''});
const profile = computed(() => store.familyMemberProfile);

/** Parts of the profile that count for "Profile completed". */
const completion = computed(() => {
  const items = [
    {key: 'names', done: Boolean(profile.value?.firstName && profile.value?.lastName)},
    {key: 'phone', done: Boolean(profile.value?.phoneNumber)},
    {key: 'photo', done: Boolean(profile.value?.photoUrl)}
  ];
  const done = items.filter(item => item.done).length;
  return {percent: Math.round(done / items.length * 100), missing: items.filter(item => !item.done)};
});

function fillForm() {
  if (!profile.value) return;
  const {firstName, lastName, phoneNumber} = profile.value;
  Object.assign(form, {firstName, lastName, phoneNumber: PeruPhone.localPart(phoneNumber)});
}

onMounted(async () => {
  await store.initialize(iamStore.currentUserId, iamStore.isCaregiver);
  fillForm();
});

const save = () => guard(async () => {
  const errors = {};
  if (!form.firstName.trim()) errors.firstName = 'iam.validation.required';
  if (!form.lastName.trim()) errors.lastName = 'iam.validation.required';
  const phoneError = PeruPhone.validate(form.phoneNumber);
  if (phoneError) errors.phoneNumber = phoneError;
  fieldErrors.value = errors;
  if (Object.keys(errors).length > 0) return;
  const updated = new FamilyMemberProfile({
    ...profile.value, firstName: form.firstName, lastName: form.lastName, phoneNumber: PeruPhone.toSaved(form.phoneNumber)
  });
  if (await store.updateFamilyMemberProfile(updated)) {
    fillForm();
    toast.add({severity: 'success', summary: t('profiles.family-member.saved'), life: 3000});
  }
});

/**
 * Uploads the chosen image right away; the card and the side menu show it at once.
 * @param {File} file - Image already checked by the picker.
 */
function changePhoto(file) {
  guardPhoto(async () => {
    if (await store.changeFamilyMemberPhoto(file)) {
      toast.add({severity: 'success', summary: t('profiles.photo.saved'), life: 3000});
    } else {
      toast.add({severity: 'error', summary: t(store.errors[0] ?? 'profiles.photo.upload-failed'),
        detail: t('profiles.photo.formats'), life: 5000});
    }
  });
}

function removePhoto() {
  guardPhoto(async () => {
    if (await store.removeFamilyMemberPhoto()) {
      toast.add({severity: 'success', summary: t('profiles.photo.removed'), life: 3000});
    } else {
      toast.add({severity: 'error', summary: t(store.errors[0] ?? 'profiles.errors.save'), life: 4000});
    }
  });
}
</script>

<template>
  <section class="grid" aria-labelledby="family-member-page-title">
    <div class="col-12">
      <h1 id="family-member-page-title" class="vt-page-title">{{ $t('profiles.family-member.title') }}</h1>
      <p class="vt-page-subtitle">{{ $t('profiles.family-member.subtitle') }}</p>
    </div>

    <div class="col-12 lg:col-4">
      <article class="vt-card flex flex-column align-items-center text-center gap-2 profile-card" aria-live="polite">
        <pv-skeleton v-if="!profile" shape="circle" size="6rem"/>
        <photo-picker v-else :photo-url="profile.photoUrl" :initials="profile.initials" :busy="isSavingPhoto"
                      :aria-label="$t('profiles.photo.change-aria')" :remove-message="$t('profiles.photo.remove-message')"
                      @select="changePhoto" @remove="removePhoto"/>

        <h2 class="text-xl mt-2">{{ profile?.fullName || $t('common.loading') }}</h2>
        <p class="m-0 text-600">{{ $t('iam.roles.family-member') }}</p>
        <template v-if="profile?.phoneNumber">
          <p class="m-0 text-sm"><i class="pi pi-phone mr-1" aria-hidden="true"/>{{ profile.phoneNumber }}</p>
          <contact-actions :name="profile.fullName" :phone-number="profile.phoneNumber" class="justify-content-center"/>
        </template>

        <section class="w-full text-left mt-3" aria-labelledby="family-access-title">
          <h3 id="family-access-title" class="access-title">{{ $t('profiles.family-member.access') }}</h3>
          <ul v-if="store.olderAdults.length" class="list-none p-0 m-0 flex flex-column gap-2">
            <li v-for="olderAdult in store.olderAdults" :key="olderAdult.id" class="access-row">
              <profile-avatar :photo-url="olderAdult.photoUrl" :initials="olderAdult.initials"/>
              <div class="min-w-0">
                <p class="m-0 font-semibold">{{ olderAdult.fullName }}</p>
                <p v-if="olderAdult.age !== null" class="m-0 text-xs text-600">{{ $t('profiles.older-adults.age', {age: olderAdult.age}) }}</p>
              </div>
            </li>
          </ul>
          <p v-else class="m-0 text-sm text-600">{{ $t('profiles.selector.no-access') }}</p>
        </section>

        <div v-if="profile" class="w-full text-left mt-3">
          <div class="flex justify-content-between text-sm font-semibold mb-2">
            <span id="family-completion-label">{{ $t('profiles.caregiver.completion', {percent: completion.percent}) }}</span>
          </div>
          <pv-progress-bar :value="completion.percent" :show-value="false" class="completion-bar" aria-labelledby="family-completion-label"/>
          <template v-if="completion.missing.length">
            <p class="m-0 mt-2 text-xs text-600">{{ $t('profiles.caregiver.missing') }}</p>
            <ul class="list-none p-0 m-0 mt-1 flex flex-wrap gap-1">
              <li v-for="item in completion.missing" :key="item.key" class="vt-chip vt-chip--alert">
                {{ $t(`profiles.family-member.parts.${item.key}`) }}
              </li>
            </ul>
          </template>
        </div>
      </article>
    </div>

    <div class="col-12 lg:col-8">
      <form class="vt-card" novalidate aria-labelledby="family-member-form-title" @submit.prevent="save">
        <h3 id="family-member-form-title" class="text-lg mb-3">{{ $t('profiles.family-member.edit') }}</h3>
        <fieldset class="form-section">
          <legend>{{ $t('profiles.caregiver.sections.personal') }}</legend>
          <div class="grid">
            <div class="col-12 md:col-6 flex flex-column gap-2">
              <label for="family-member-first-name">{{ $t('iam.fields.first-name') }} *</label>
              <pv-input-text id="family-member-first-name" v-model="form.firstName" autocomplete="given-name" aria-required="true"
                             :invalid="Boolean(fieldErrors.firstName)" aria-describedby="family-member-first-name-error"/>
              <field-error id="family-member-first-name-error" :error="fieldErrors.firstName"/>
            </div>
            <div class="col-12 md:col-6 flex flex-column gap-2">
              <label for="family-member-last-name">{{ $t('iam.fields.last-name') }} *</label>
              <pv-input-text id="family-member-last-name" v-model="form.lastName" autocomplete="family-name" aria-required="true"
                             :invalid="Boolean(fieldErrors.lastName)" aria-describedby="family-member-last-name-error"/>
              <field-error id="family-member-last-name-error" :error="fieldErrors.lastName"/>
            </div>
            <div class="col-12 md:col-6 flex flex-column gap-2">
              <label for="family-member-phone">{{ $t('profiles.fields.phone') }}</label>
              <pv-input-group>
                <pv-input-group-addon aria-hidden="true">{{ PERU_PREFIX }}</pv-input-group-addon>
                <pv-input-text id="family-member-phone" v-model="form.phoneNumber" inputmode="numeric" autocomplete="tel-national"
                               maxlength="11" placeholder="987654321" :invalid="Boolean(fieldErrors.phoneNumber)"
                               :aria-label="$t('profiles.fields.phone-peru')" aria-describedby="family-member-phone-help family-member-phone-error"/>
              </pv-input-group>
              <small id="family-member-phone-help" class="text-600">{{ $t('profiles.fields.phone-help') }}</small>
              <field-error id="family-member-phone-error" :error="fieldErrors.phoneNumber"/>
            </div>
          </div>
        </fieldset>

        <div aria-live="polite">
          <pv-message v-for="error in store.errors" :key="error" severity="error" class="mb-3">{{ $t(error) }}</pv-message>
        </div>
        <div class="flex justify-content-end">
          <pv-button type="submit" :label="$t('common.save')" icon="pi pi-check" :loading="isSubmitting" :disabled="!profile"/>
        </div>
      </form>
    </div>
  </section>
</template>

<style scoped>
.completion-bar { height: 0.5rem; }
.access-title { font-size: 0.8rem; font-weight: 700; color: var(--vt-primary); margin-bottom: 0.5rem; }
.access-row { display: flex; align-items: center; gap: 0.6rem; padding: 0.5rem; border-radius: 10px; background: var(--vt-background); }
.form-section { border: none; padding: 0; margin: 0 0 1.5rem; min-width: 0; }
.form-section legend { font-weight: 700; margin-bottom: 0.75rem; color: var(--vt-primary); }
label { font-size: 0.875rem; font-weight: 500; }
@media (min-width: 992px) {
  .profile-card { position: sticky; top: 5rem; }
}
</style>
