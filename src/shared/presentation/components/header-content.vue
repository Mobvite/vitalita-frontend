<script setup>
import {computed} from "vue";
import {useRoute} from "vue-router";
import LanguageSwitcher from "./language-switcher.vue";
import ProfileAvatar from "../../../profiles/presentation/components/profile-avatar.vue";
import NotificationBell from "../../../planning/presentation/components/notification-bell.vue";
import {featureFlags} from "../../infrastructure/feature-flags.js";
import useIamStore from "../../../iam/application/iam.store.js";
import useProfilesStore from "../../../profiles/application/profiles.store.js";

defineEmits(['toggle-menu']);
const route = useRoute();
const iamStore = useIamStore();
const profilesStore = useProfilesStore();
/** Same name as the menu option; some pages have another name for a family member. */
const titleKey = computed(() => (!iamStore.isCaregiver && route.meta['familyTitle']) || route.meta['title'] || 'navigation.home');
const patient = computed(() => profilesStore.selectedOlderAdult);
</script>

<template>
  <header class="app-header">
    <div class="flex align-items-center gap-1 min-w-0">
      <pv-button icon="pi pi-bars" text rounded class="lg:hidden menu-button" :aria-label="$t('navigation.open-menu')"
                 aria-controls="mobile-navigation" @click="$emit('toggle-menu')"/>
      <router-link to="/home" class="header-brand lg:hidden" :aria-label="$t('navigation.go-home')">
        <img src="/brand/vitalita-icon-green.png" alt="Vitalita" class="header-brand-icon"/>
      </router-link>
      <!-- Phones: the name of the page (the page hides its own title) -->
      <p class="header-title">{{ $t(titleKey) }}</p>
      <!-- Desktop: the selected patient; the page shows its own title -->
      <template v-if="patient">
        <router-link v-if="iamStore.isCaregiver" :to="{name: 'profiles-older-adults'}" class="patient-chip"
                     :aria-label="$t('navigation.patient-chip-aria', {name: patient.fullName})">
          <profile-avatar :photo-url="patient.photoUrl" :initials="patient.initials" class="patient-chip-avatar"/>
          <span class="patient-chip-text">{{ $t('navigation.patient-chip', {name: patient.fullName}) }}</span>
        </router-link>
        <span v-else class="patient-chip patient-chip--static">
          <profile-avatar :photo-url="patient.photoUrl" :initials="patient.initials" class="patient-chip-avatar"/>
          <span class="patient-chip-text">{{ $t('navigation.patient-chip', {name: patient.fullName}) }}</span>
        </span>
      </template>
    </div>
    <div class="flex align-items-center gap-1 flex-shrink-0">
      <notification-bell v-if="featureFlags.planning"/>
      <language-switcher class="switcher-full"/>
      <language-switcher class="switcher-small" size="small"/>
      <language-switcher class="switcher-compact" compact/>
    </div>
  </header>
</template>

<style scoped>
.app-header {
  display: flex; align-items: center; justify-content: space-between; gap: 0.5rem;
  background: var(--vt-surface); border-bottom: 1px solid var(--vt-border);
  padding: 0.9rem 1.5rem; position: sticky; top: 0; z-index: 10;
}
.header-title { display: none; margin: 0; font-weight: 600; color: var(--vt-heading); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 0; }
.patient-chip {
  display: inline-flex; align-items: center; gap: 0.5rem; min-width: 0; max-width: 28rem; min-height: 40px;
  padding: 0.25rem 0.9rem 0.25rem 0.25rem; border-radius: 999px; background: var(--vt-mint); border: 1px solid var(--vt-border);
  color: var(--vt-primary-dark); font-weight: 600; font-size: 0.9rem; transition: background-color 150ms;
}
a.patient-chip:hover { background: var(--vt-mint-strong); }
.patient-chip-avatar { width: 2rem; height: 2rem; font-size: 0.75rem; font-weight: 700; background: var(--vt-primary); color: #fff; flex-shrink: 0; }
.patient-chip-text { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 0; }
.header-brand { display: inline-flex; flex-shrink: 0; border-radius: 8px; margin-right: 0.25rem; }
.header-brand-icon { height: 28px; width: auto; }
.switcher-small, .switcher-compact { display: none !important; }

/* Phones: one row of 56 px */
@media (max-width: 768px) {
  .app-header { height: 56px; padding: 0 0.75rem 0 0.25rem; }
  .header-title { display: block; font-size: 1rem; }
  .patient-chip { display: none; }
  .switcher-full { display: none !important; }
  .switcher-small { display: inline-flex !important; }
}
/* Very narrow: the language becomes a globe button with a menu */
@media (max-width: 430px) {
  .switcher-small { display: none !important; }
  .switcher-compact { display: inline-flex !important; }
}
/* If the title still does not fit, the heart icon goes away */
@media (max-width: 374px) {
  .header-brand { display: none; }
}
</style>
