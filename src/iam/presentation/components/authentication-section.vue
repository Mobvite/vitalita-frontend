<script setup>
import {computed} from "vue";
import {useRouter} from "vue-router";
import useIamStore from "../../application/iam.store.js";
import useProfilesStore from "../../../profiles/application/profiles.store.js";
import CaregiverAvatar from "../../../profiles/presentation/components/caregiver-avatar.vue";

const router = useRouter();
const store = useIamStore();
const profilesStore = useProfilesStore();
/** The caregiver shows her photo and initials; a family member keeps the initials of the email. */
const caregiverProfile = computed(() => store.isCaregiver ? profilesStore.caregiverProfile : null);
const initials = computed(() => caregiverProfile.value?.initials || (store.currentUser?.email ?? '?').slice(0, 2).toUpperCase());
/** The caregiver's name when her profile is loaded, otherwise the email. */
const displayName = computed(() => caregiverProfile.value?.fullName || store.currentUser?.email || '');
const roleKey = computed(() => store.isCaregiver ? 'iam.roles.caregiver' : 'iam.roles.family-member');
</script>

<template>
  <div v-if="store.isSignedIn" class="flex align-items-center gap-2">
    <caregiver-avatar :photo-url="caregiverProfile?.photoUrl" :initials="initials"/>
    <div class="flex-1 overflow-hidden">
      <p class="m-0 text-sm font-semibold white-space-nowrap overflow-hidden text-overflow-ellipsis user-name" :title="displayName"
         v-tooltip.top="displayName">{{ displayName }}</p>
      <p class="m-0 text-xs text-600 user-role">{{ $t(roleKey) }}</p>
    </div>
    <pv-button icon="pi pi-sign-out" text rounded severity="secondary" class="sign-out-button"
               :aria-label="$t('iam.sign-out')" v-tooltip.top="$t('iam.sign-out')"
               @click="store.signOut(router)"/>
  </div>
</template>
