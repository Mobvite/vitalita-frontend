<script setup>
import {computed} from "vue";
import {useRouter} from "vue-router";
import useIamStore from "../../application/iam.store.js";
import useProfilesStore from "../../../profiles/application/profiles.store.js";
import ProfileAvatar from "../../../profiles/presentation/components/profile-avatar.vue";

const router = useRouter();
const store = useIamStore();
const profilesStore = useProfilesStore();
/** Own profile of the signed-in user: the caregiver profile or the family member profile. */
const ownProfile = computed(() => store.isCaregiver ? profilesStore.caregiverProfile : profilesStore.familyMemberProfile);
const initials = computed(() => ownProfile.value?.initials || (store.currentUser?.email ?? '?').slice(0, 2).toUpperCase());
/** The name when the profile is loaded, otherwise the email. */
const displayName = computed(() => ownProfile.value?.fullName || store.currentUser?.email || '');
const roleKey = computed(() => store.isCaregiver ? 'iam.roles.caregiver' : 'iam.roles.family-member');
</script>

<template>
  <div v-if="store.isSignedIn" class="flex align-items-center gap-2">
    <profile-avatar :photo-url="ownProfile?.photoUrl" :initials="initials"/>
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
