<script setup>
import {computed} from "vue";
import {useRouter} from "vue-router";
import useIamStore from "../../../iam/application/iam.store.js";
import AuthenticationSection from "../../../iam/presentation/components/authentication-section.vue";

/** showBrand false: the mobile drawer already shows the logo in its own top row. */
defineProps({showBrand: {type: Boolean, default: true}});
defineEmits(['navigate']);
const router = useRouter();
const iamStore = useIamStore();

// Items are shown only when their route exists and the user role can open it.
// New bounded contexts appear in the menu as soon as their routes are added.
const items = [
  {label: 'navigation.home', icon: 'pi pi-home', route: 'home', caregiverRoute: 'monitoring-summary', familyRoute: 'dashboard-home'},
  {label: 'navigation.patients', icon: 'pi pi-heart', route: 'profiles-older-adults'},
  {label: 'navigation.notes', icon: 'pi pi-file-edit', route: 'monitoring-notes'},
  {label: 'navigation.exams', icon: 'pi pi-folder-open', route: 'monitoring-exams'},
  {label: 'navigation.history', icon: 'pi pi-history', route: 'dashboard-history'},
  {label: 'navigation.calendar', icon: 'pi pi-calendar', route: 'planning-calendar'},
  {label: 'navigation.family', icon: 'pi pi-users', route: 'profiles-family-members'},
  {label: 'navigation.emergency', icon: 'pi pi-exclamation-circle', route: 'asset-management-emergency-summary'},
  {label: 'navigation.subscription', icon: 'pi pi-credit-card', route: 'subscriptions-my-subscription'},
  {label: 'navigation.profile', familyLabel: 'navigation.caregiver-profile', icon: 'pi pi-id-card', route: 'profiles-caregiver-profile'},
  // Only for family members (the route allows that role only)
  {label: 'navigation.profile', icon: 'pi pi-user', route: 'profiles-family-member-profile'}
];

// Some items open a different page depending on the role, like Home.
const routeFor = (item) => {
  const roleRoute = iamStore.isCaregiver ? item.caregiverRoute : item.familyRoute;
  return roleRoute && router.hasRoute(roleRoute) ? roleRoute : item.route;
};

const visibleItems = computed(() => items.map(item => ({
  ...item,
  label: !iamStore.isCaregiver && item.familyLabel ? item.familyLabel : item.label,
  route: routeFor(item)
})).filter(item => {
  if (!router.hasRoute(item.route)) return false;
  const roles = router.resolve({name: item.route}).meta['roles'] ?? [];
  return roles.length === 0 || roles.includes(iamStore.currentRole);
}));
</script>

<template>
  <div class="side-navigation">
    <router-link v-if="showBrand" to="/home" class="brand-link mb-5" :aria-label="$t('navigation.go-home')">
      <img src="/brand/vitalita-logo-white.png" alt="Vitalita" class="brand-logo"/>
    </router-link>
    <nav :aria-label="$t('navigation.main')" class="side-nav-scroll">
      <ul class="list-none p-0 m-0 flex flex-column gap-1">
        <li v-for="item in visibleItems" :key="item.route">
          <router-link :to="{name: item.route}" class="nav-link" active-class="nav-link--active" @click="$emit('navigate')">
            <i :class="item.icon" aria-hidden="true"/>
            <span>{{ $t(item.label) }}</span>
          </router-link>
        </li>
      </ul>
    </nav>
    <div class="side-nav-footer">
      <slot name="context"/>
      <hr class="side-nav-divider"/>
      <authentication-section/>
    </div>
  </div>
</template>

<style scoped>
.side-navigation { display: flex; flex-direction: column; height: 100%; min-height: 0; padding: 1.5rem 1rem; }
/* Only the options scroll, with the scrollbar hidden; the patient and the user stay at the bottom */
.side-nav-scroll { flex: 1 1 auto; min-height: 0; overflow-y: auto; scrollbar-width: none; margin: 0 -0.25rem; padding: 0 0.25rem; }
.side-nav-scroll::-webkit-scrollbar { display: none; }
.side-nav-footer { flex-shrink: 0; padding-top: 0.5rem; }
.brand-link { display: inline-flex; align-items: center; align-self: flex-start; border-radius: 8px; }
.brand-logo { height: 2.375rem; width: auto; max-width: 100%; }
/* Dark green menu (desktop and mobile drawer): options in white at 85%, the active one with a mint bar */
.side-navigation { color: #fff; }
.nav-link {
  position: relative; display: flex; align-items: center; gap: 0.75rem; padding: 0.7rem 0.9rem; min-height: 48px;
  border-radius: 10px; color: rgba(255, 255, 255, 0.85); font-weight: 500;
}
.nav-link:hover { background: rgba(255, 255, 255, 0.08); color: #fff; }
.nav-link:focus-visible { outline: 3px solid var(--vt-mint-strong); outline-offset: 1px; }
.nav-link--active { background: rgba(255, 255, 255, 0.14); color: #fff; font-weight: 600; }
.nav-link--active::before {
  content: ""; position: absolute; left: 0; top: 0.6rem; bottom: 0.6rem; width: 4px; border-radius: 0 4px 4px 0;
  background: var(--vt-mint-strong);
}
.side-nav-divider { border: none; border-top: 1px solid rgba(255, 255, 255, 0.16); margin: 1rem 0; }

/* Selected patient and user, adapted to the dark background */
.side-navigation :deep(.patient-card) { background: rgba(255, 255, 255, 0.1); border: 1px solid rgba(255, 255, 255, 0.14); }
.side-navigation :deep(.patient-label) { color: var(--vt-mint-strong); }
.side-navigation :deep(.patient-card .font-semibold) { color: #fff; }
.side-navigation :deep(.patient-card .text-600),
.side-navigation :deep(.user-role) { color: rgba(255, 255, 255, 0.78) !important; }
.side-navigation :deep(.patient-card a) { color: #fff !important; text-decoration: underline; }
.side-navigation :deep(.user-name) { color: #fff; }
.side-navigation :deep(.p-avatar) { background: var(--vt-mint-strong); color: var(--vt-primary-dark); }
.side-navigation :deep(.sign-out-button) { color: rgba(255, 255, 255, 0.85) !important; }
.side-navigation :deep(.sign-out-button:hover) { background: rgba(255, 255, 255, 0.1) !important; color: #fff !important; }
</style>
