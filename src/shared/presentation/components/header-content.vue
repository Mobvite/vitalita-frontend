<script setup>
import {computed} from "vue";
import {useRoute} from "vue-router";
import LanguageSwitcher from "./language-switcher.vue";
import NotificationBell from "../../../planning/presentation/components/notification-bell.vue";
import {featureFlags} from "../../infrastructure/feature-flags.js";

defineEmits(['toggle-menu']);
const route = useRoute();
const titleKey = computed(() => route.meta['title'] ?? 'navigation.home');
</script>

<template>
  <header class="app-header">
    <div class="flex align-items-center gap-1 min-w-0">
      <pv-button icon="pi pi-bars" text rounded class="lg:hidden menu-button" :aria-label="$t('navigation.open-menu')"
                 aria-controls="mobile-navigation" @click="$emit('toggle-menu')"/>
      <router-link to="/home" class="header-brand lg:hidden" :aria-label="$t('navigation.go-home')">
        <img src="/brand/vitalita-icon-green.png" alt="Vitalita" class="header-brand-icon"/>
      </router-link>
      <h1 class="header-title">{{ $t(titleKey) }}</h1>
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
.header-title { margin: 0; font-size: 1.25rem; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 0; }
.header-brand { display: inline-flex; flex-shrink: 0; border-radius: 8px; margin-right: 0.25rem; }
.header-brand-icon { height: 28px; width: auto; }
.switcher-small, .switcher-compact { display: none !important; }

/* Phones: one row of 56 px */
@media (max-width: 768px) {
  .app-header { height: 56px; padding: 0 0.75rem 0 0.25rem; }
  .header-title { font-size: 1rem; }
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
