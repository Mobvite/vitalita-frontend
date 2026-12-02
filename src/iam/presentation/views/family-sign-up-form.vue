<script setup>
import {computed, onMounted, reactive, ref} from "vue";
import {useRoute, useRouter} from "vue-router";
import {useI18n} from "vue-i18n";
import {useToast} from "primevue";
import useIamStore from "../../application/iam.store.js";
import useProfilesStore from "../../../profiles/application/profiles.store.js";
import {SignUpCommand} from "../../domain/model/sign-up.command.js";
import {UserRole} from "../../domain/model/user-role.js";
import AuthBrandPanel from "../components/auth-brand-panel.vue";
import LanguageSwitcher from "../../../shared/presentation/components/language-switcher.vue";

const {t} = useI18n();
const route = useRoute();
const router = useRouter();
const toast = useToast();
const iamStore = useIamStore();
const profilesStore = useProfilesStore();

const invitationCode = ref(String(route.query.code ?? '').trim().toUpperCase());
const invitation = ref(null);
const invitationError = ref('');
const isChecking = ref(false);
const isRegistering = ref(false);
const signUpErrors = computed(() => [...iamStore.errors, ...profilesStore.errors]);
const form = reactive({firstName: '', lastName: '', email: '', phoneNumber: '', password: '', confirmPassword: '', submitted: false});

const invalid = computed(() => ({
  firstName: form.submitted && !form.firstName.trim(),
  lastName: form.submitted && !form.lastName.trim(),
  // The account must use the email the caregiver invited.
  email: form.submitted && form.email.trim().toLowerCase() !== invitation.value?.invitedEmail.toLowerCase(),
  password: form.submitted && form.password.length < 8,
  confirmPassword: form.submitted && form.password !== form.confirmPassword
}));

async function checkInvitation() {
  invitationError.value = '';
  if (!invitationCode.value.trim()) return;
  isChecking.value = true;
  invitation.value = await profilesStore.findValidInvitation(invitationCode.value);
  isChecking.value = false;
  if (!invitation.value) invitationError.value = 'iam.family-sign-up.invalid-invitation';
}

async function performSignUp() {
  form.submitted = true;
  if (Object.values(invalid.value).some(Boolean)) return;
  // resumeExisting: a person whose first attempt stopped after the account was created can finish it.
  const user = await iamStore.signUpAndSignIn(new SignUpCommand({
    firstName: form.firstName, lastName: form.lastName, email: invitation.value.invitedEmail,
    password: form.password, role: UserRole.FAMILY_MEMBER
  }), {resumeExisting: true});
  if (!user) return;
  isRegistering.value = true;
  const registered = await profilesStore.registerFamilyMember({
    userId: user.id, firstName: form.firstName, lastName: form.lastName,
    phoneNumber: form.phoneNumber, invitation: invitation.value
  });
  isRegistering.value = false;
  if (registered) {
    toast.add({severity: 'success', summary: t('iam.sign-up.success'), life: 4000});
    await router.push({name: 'home'});
  }
}

onMounted(checkInvitation);
</script>

<template>
  <main class="grid m-0 min-h-screen auth-page">
    <div class="col-12 lg:col-5 p-0 auth-brand-col"><auth-brand-panel/></div>
    <div class="col-12 lg:col-7 flex align-items-start md:align-items-center justify-content-center px-3 py-4 md:p-4 bg-white auth-form-col">
      <language-switcher class="auth-language" variant="light"/>
      <div class="w-full auth-form">
        <h2 class="text-3xl">{{ $t('iam.family-sign-up.title') }}</h2>
        <p class="family-intro">
          <i class="pi pi-info-circle" aria-hidden="true"/>
          <span>{{ $t('iam.family-sign-up.intro') }}</span>
        </p>
        <p class="vt-page-subtitle mb-4">{{ $t('iam.family-sign-up.subtitle') }}</p>

        <form v-if="!invitation" novalidate class="flex flex-column gap-2" @submit.prevent="checkInvitation">
          <label for="invitation-code" class="font-medium text-sm">{{ $t('profiles.invite.code') }}</label>
          <div class="flex gap-2">
            <pv-input-text id="invitation-code" v-model="invitationCode" class="flex-1" placeholder="VITA-XXXX"
                           aria-required="true" :invalid="!!invitationError" aria-describedby="invitation-error"/>
            <pv-button type="submit" :label="$t('iam.family-sign-up.validate')" :loading="isChecking"/>
          </div>
          <small v-if="invitationError" id="invitation-error" class="p-error" aria-live="polite">{{ $t(invitationError) }}</small>
        </form>

        <form v-else novalidate @submit.prevent="performSignUp">
          <pv-message severity="success" class="mb-3">
            {{ $t('iam.family-sign-up.valid-invitation') }}
          </pv-message>
          <div class="grid">
            <div class="col-12 md:col-6 flex flex-column gap-2">
              <label for="family-first-name" class="font-medium text-sm">{{ $t('iam.fields.first-name') }}</label>
              <pv-input-text id="family-first-name" v-model="form.firstName" autocomplete="given-name" :invalid="invalid.firstName" aria-required="true"/>
              <small v-if="invalid.firstName" class="p-error">{{ $t('iam.validation.required') }}</small>
            </div>
            <div class="col-12 md:col-6 flex flex-column gap-2">
              <label for="family-last-name" class="font-medium text-sm">{{ $t('iam.fields.last-name') }}</label>
              <pv-input-text id="family-last-name" v-model="form.lastName" autocomplete="family-name" :invalid="invalid.lastName" aria-required="true"/>
              <small v-if="invalid.lastName" class="p-error">{{ $t('iam.validation.required') }}</small>
            </div>
          </div>
          <div class="flex flex-column gap-2 mt-3">
            <label for="family-email" class="font-medium text-sm">{{ $t('iam.fields.email') }}</label>
            <pv-input-text id="family-email" v-model="form.email" type="email" autocomplete="email" :invalid="invalid.email"
                           aria-required="true" :aria-invalid="invalid.email" aria-describedby="family-email-error"/>
            <small v-if="invalid.email" id="family-email-error" class="p-error">{{ $t('iam.family-sign-up.email-mismatch') }}</small>
          </div>
          <div class="flex flex-column gap-2 my-3">
            <label for="family-phone" class="font-medium text-sm">{{ $t('profiles.fields.phone') }}</label>
            <pv-input-text id="family-phone" v-model="form.phoneNumber" inputmode="tel" autocomplete="tel"/>
          </div>
          <div class="flex flex-column gap-2 mb-3">
            <label for="family-password" class="font-medium text-sm">{{ $t('iam.fields.password') }}</label>
            <pv-password input-id="family-password" v-model="form.password" toggle-mask fluid :invalid="invalid.password" autocomplete="new-password"/>
            <small v-if="invalid.password" class="p-error">{{ $t('iam.validation.password-length') }}</small>
          </div>
          <div class="flex flex-column gap-2 mb-3">
            <label for="family-confirm-password" class="font-medium text-sm">{{ $t('iam.fields.confirm-password') }}</label>
            <pv-password input-id="family-confirm-password" v-model="form.confirmPassword" :feedback="false" toggle-mask fluid
                         :invalid="invalid.confirmPassword" autocomplete="new-password"/>
            <small v-if="invalid.confirmPassword" class="p-error">{{ $t('iam.validation.password-match') }}</small>
          </div>
          <div aria-live="polite">
            <pv-message v-for="error in signUpErrors" :key="error" severity="error" class="mb-3">{{ $t(error) }}</pv-message>
          </div>
          <pv-button type="submit" :label="$t('iam.sign-up.submit')" :loading="iamStore.isLoading || isRegistering" class="w-full"/>
        </form>

        <p class="text-center text-sm mt-4">
          {{ $t('iam.sign-up.has-account') }}
          <router-link :to="{name: 'iam-sign-in', query: {role: 'family'}}" class="text-primary font-semibold">{{ $t('iam.sign-in.submit') }}</router-link>
        </p>
      </div>
    </div>
  </main>
</template>

<style scoped>
.auth-form { max-width: 30rem; }
.family-intro {
  display: flex; gap: 0.5rem; align-items: flex-start; margin: 0.75rem 0 0.5rem; padding: 0.65rem 0.85rem;
  border-radius: 10px; background: var(--vt-mint); color: var(--vt-primary); font-size: 0.875rem;
}
.family-intro .pi { margin-top: 0.15rem; }
</style>
