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
    <div class="flex align-items-center gap-2 min-w-0">
      <pv-button icon="pi pi-bars" text rounded class="lg:hidden" :aria-label="$t('navigation.open-menu')"
                 aria-controls="mobile-navigation" @click="$emit('toggle-menu')"/>
      <router-link to="/home" class="header-brand lg:hidden" :aria-label="$t('navigation.go-home')">
        <img src="/brand/vitalita-icon-green.png" alt="Vitalita" class="header-brand-icon"/>
      </router-link>
      <h1 class="text-xl font-semibold header-title">{{ $t(titleKey) }}</h1>
    </div>
    <div class="flex align-items-center gap-2 flex-shrink-0">
      <notification-bell v-if="featureFlags.planning"/>
      <language-switcher/>
    </div>
  </header>
</template>

<style scoped>
.app-header {
  display: flex; align-items: center; justify-content: space-between;
  background: var(--vt-surface); border-bottom: 1px solid var(--vt-border);
  padding: 0.9rem 1.5rem; position: sticky; top: 0; z-index: 10; gap: 0.5rem;
}
.header-title { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.header-brand { display: inline-flex; flex-shrink: 0; border-radius: 8px; }
.header-brand-icon { height: 2.25rem; width: auto; }
@media (max-width: 768px) {
  .app-header { padding: 0.5rem 1rem; }
  .header-title { font-size: 1.05rem; }
}
</style>
