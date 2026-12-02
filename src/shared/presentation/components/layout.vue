<script setup>
import {ref} from "vue";
import SideNavigation from "./side-navigation.vue";
import HeaderContent from "./header-content.vue";
import FooterContent from "./footer-content.vue";
import PatientSelector from "../../../profiles/presentation/components/patient-selector.vue";

const drawer = ref(false);
</script>

<template>
  <a href="#main-content" class="skip-link">{{ $t('navigation.skip-to-content') }}</a>
  <div class="app-shell">
    <aside class="app-sidebar hidden lg:block">
      <side-navigation>
        <template #context><patient-selector/></template>
      </side-navigation>
    </aside>
    <!-- Closes when an option is chosen, when the backdrop is touched and with Esc -->
    <pv-drawer id="mobile-navigation" v-model:visible="drawer" :show-close-icon="false" dismissable close-on-escape
               class="mobile-drawer" :pt="{root: {style: 'width: min(85vw, 320px)'}, content: {class: 'mobile-drawer-content'}}">
      <template #header>
        <div class="mobile-drawer-header">
          <router-link to="/home" :aria-label="$t('navigation.go-home')" class="flex" @click="drawer = false">
            <img src="/brand/vitalita-logo-white.png" alt="Vitalita" class="mobile-drawer-logo"/>
          </router-link>
          <pv-button icon="pi pi-times" text rounded severity="secondary" class="mobile-drawer-close"
                     :aria-label="$t('navigation.close-menu')" @click="drawer = false"/>
        </div>
      </template>
      <side-navigation :show-brand="false" class="mobile-side-navigation" @navigate="drawer = false">
        <template #context><patient-selector/></template>
      </side-navigation>
    </pv-drawer>
    <div class="app-content">
      <header-content @toggle-menu="drawer = !drawer"/>
      <main id="main-content" class="app-main" tabindex="-1">
        <router-view/>
      </main>
      <footer-content/>
    </div>
  </div>
</template>

<style scoped>
.app-shell { display: flex; min-height: 100vh; }
.app-sidebar {
  width: 16rem; flex-shrink: 0; background: linear-gradient(180deg, #0B5F59 0%, #0B6B63 100%);
  position: sticky; top: 0; height: 100vh;
}
.app-content { flex: 1; display: flex; flex-direction: column; min-width: 0; overflow-x: clip; }
.app-main { flex: 1; padding: 1.5rem; min-width: 0; }
@media (max-width: 768px) {
  .app-main { padding: 1rem; }
}
.skip-link {
  position: absolute; left: -999px; top: 0.5rem; z-index: 100;
  background: var(--vt-primary); color: #fff; padding: 0.5rem 1rem; border-radius: 8px;
}
.skip-link:focus { left: 0.5rem; }
.mobile-drawer-header { display: flex; align-items: center; justify-content: space-between; width: 100%; gap: 0.5rem; }
.mobile-drawer-logo { height: 32px; width: auto; }
.mobile-drawer-close { color: #fff !important; }
.mobile-drawer-close:hover { background: rgba(255, 255, 255, 0.12) !important; }
.mobile-drawer-close { width: 40px !important; height: 40px !important; min-height: 40px !important; min-width: 40px !important; }
.mobile-side-navigation { padding: 0.25rem 0.75rem 1rem; }
:global(.mobile-drawer-content) { padding: 0 !important; display: flex; flex-direction: column; min-height: 0; overflow: hidden; }
:global(.mobile-drawer .p-drawer-header) { padding: 0.75rem 0.75rem 0.5rem 1rem; }
:global(.p-drawer.mobile-drawer) { background: linear-gradient(180deg, #0B5F59 0%, #0B6B63 100%); border: none; color: #fff; }
</style>
