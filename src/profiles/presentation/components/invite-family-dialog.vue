<script setup>
import {computed, reactive, ref} from "vue";
import {useI18n} from "vue-i18n";
import {useToast} from "primevue";
import useProfilesStore from "../../application/profiles.store.js";
import {FamilyRelationship} from "../../domain/model/family-relationship.js";
import {Email} from "../../../shared/domain/model/email.js";
import {InvitationShare} from "../../domain/model/invitation-share.js";
import {copyToClipboard} from "../../../shared/infrastructure/clipboard.js";
import {useDateFormat} from "../../../shared/presentation/composables/use-date-format.js";
import {useSubmitGuard} from "../../../shared/presentation/composables/use-submit-guard.js";
import FieldError from "../../../shared/presentation/components/field-error.vue";
import ViewPlansButton from "../../../subscriptions/presentation/components/view-plans-button.vue";

const visible = defineModel('visible', {type: Boolean, default: false});
const {t} = useI18n();
const toast = useToast();
const store = useProfilesStore();
const {formatDate} = useDateFormat();
const {isSubmitting, guard} = useSubmitGuard();

const form = reactive({invitedEmail: '', relationship: FamilyRelationship.SON, submitted: false});
const invitation = ref(null);

const relationshipOptions = computed(() => Object.values(FamilyRelationship)
    .map(value => ({label: t(`profiles.relationships.${value}`), value})));
const emailInvalid = computed(() => form.submitted && !Email.isValid(form.invitedEmail));
const invitationLink = computed(() => invitation.value
    ? InvitationShare.signUpLink(window.location.origin, invitation.value.invitationCode) : '');
/** Message in the current language, with the names, the link, the code and the expiry date. */
const invitationMessage = computed(() => invitation.value ? t('profiles.invite.whatsapp-message', {
  caregiver: store.caregiverProfile?.fullName ?? t('profiles.invite.your-caregiver'),
  olderAdult: store.selectedOlderAdult?.fullName ?? t('profiles.invite.your-relative'),
  link: invitationLink.value,
  code: invitation.value.invitationCode,
  date: formatDate(invitation.value.expiresAt)
}) : '');

const sendInvitation = () => guard(async () => {
  form.submitted = true;
  if (emailInvalid.value) return;
  invitation.value = await store.inviteFamilyMember(form);
});

/** Opens WhatsApp in a new tab with the message already written. */
function shareOnWhatsApp() {
  window.open(InvitationShare.whatsAppUrl(invitationMessage.value), '_blank', 'noopener,noreferrer');
}

async function copyLink() {
  const copied = await copyToClipboard(invitationLink.value);
  toast.add(copied
      ? {severity: 'success', summary: t('profiles.invite.copied'), life: 3000}
      : {severity: 'warn', summary: t('profiles.invite.copy-failed'), detail: invitationLink.value, life: 8000});
}

function close() {
  visible.value = false;
  invitation.value = null;
  Object.assign(form, {invitedEmail: '', relationship: FamilyRelationship.SON, submitted: false});
}
</script>

<template>
  <pv-dialog v-model:visible="visible" modal :header="$t('profiles.invite.title')" :style="{width: '32rem'}"
             :breakpoints="{'640px': '95vw'}" @hide="close">
    <form v-if="!invitation" novalidate class="flex flex-column gap-3" @submit.prevent="sendInvitation">
      <p class="m-0 text-600">{{ $t('profiles.invite.description') }}</p>
      <div class="flex flex-column gap-2">
        <label for="invited-email" class="font-medium text-sm">{{ $t('iam.fields.email') }}</label>
        <pv-input-text id="invited-email" v-model="form.invitedEmail" type="email" :invalid="emailInvalid"
                       aria-required="true" aria-describedby="invited-email-error"/>
        <field-error id="invited-email-error" :error="emailInvalid ? 'iam.validation.email' : null"/>
      </div>
      <div class="flex flex-column gap-2">
        <label for="relationship" class="font-medium text-sm">{{ $t('profiles.family.relationship') }}</label>
        <pv-select input-id="relationship" v-model="form.relationship" :options="relationshipOptions"
                   option-label="label" option-value="value"/>
      </div>
      <div aria-live="polite">
        <pv-message v-for="error in store.errors" :key="error" severity="error">
          <div class="flex flex-wrap align-items-center justify-content-between gap-2 w-full">
            <span>{{ $t(error) }}</span>
            <view-plans-button v-if="['profiles.errors.plan-limit', 'profiles.errors.family-limit'].includes(error)"/>
          </div>
        </pv-message>
      </div>
      <div class="flex justify-content-end gap-2">
        <pv-button :label="$t('common.cancel')" text severity="secondary" @click="close"/>
        <pv-button type="submit" :label="$t('profiles.invite.submit')" icon="pi pi-send" :loading="isSubmitting"/>
      </div>
    </form>

    <div v-else class="flex flex-column gap-3" aria-live="polite">
      <pv-message severity="success">{{ $t('profiles.invite.created', {email: invitation.invitedEmail}) }}</pv-message>
      <div class="code-box">
        <span class="text-sm text-600">{{ $t('profiles.invite.code') }}</span>
        <strong class="text-2xl">{{ invitation.invitationCode }}</strong>
      </div>
      <p class="m-0 text-sm text-600">{{ $t('profiles.invite.expires', {date: formatDate(invitation.expiresAt)}) }}</p>
      <div class="flex flex-wrap gap-2">
        <pv-button :label="$t('profiles.invite.copy-link')" icon="pi pi-copy" outlined @click="copyLink"/>
        <pv-button :label="$t('profiles.invite.share-whatsapp')" icon="pi pi-whatsapp" severity="success"
                   @click="shareOnWhatsApp"/>
      </div>
      <div class="flex justify-content-end">
        <pv-button :label="$t('common.close')" @click="close"/>
      </div>
    </div>
  </pv-dialog>
</template>

<style scoped>
.code-box { display: flex; flex-direction: column; align-items: center; gap: 0.25rem; padding: 1rem; background: var(--vt-mint); border-radius: 12px; color: var(--vt-primary); }
</style>
