<script setup>
import {useRouter} from "vue-router";
import useSubscriptionsStore from "../../application/subscriptions.store.js";

/**
 * Cards of the plans side by side, with price and benefits. The current plan is highlighted;
 * a more expensive plan offers "Upgrade to <plan>" and opens the existing checkout (Culqi).
 */
const props = defineProps({
  plans: {type: Array, required: true},
  olderAdultsCount: {type: Number, default: 0},
  /** True to name the button "Upgrade to <plan>" for the plans above the current one. */
  upgradeLabels: {type: Boolean, default: false}
});
const router = useRouter();
const store = useSubscriptionsStore();

function features(plan) {
  return [
    {key: 'subscriptions.features.older-adults', params: {count: plan.maxOlderAdults}, included: true},
    {key: plan.maxFamilyMembers === null ? 'subscriptions.features.family-unlimited' : 'subscriptions.features.family', params: {count: plan.maxFamilyMembers}, included: true},
    {key: 'subscriptions.features.follow-up', params: {}, included: true},
    {key: 'subscriptions.features.emergency-screen', params: {}, included: true},
    {key: 'subscriptions.features.pdf', params: {}, included: plan.pdfExport},
    {key: 'subscriptions.features.email-reminders', params: {}, included: plan.emailReminders},
    {key: 'subscriptions.features.storage', params: {size: plan.maxStorageMb >= 1024 ? `${plan.maxStorageMb / 1024} GB` : `${plan.maxStorageMb} MB`}, included: true}
  ];
}

const isCurrent = (plan) => store.currentPlan.id === plan.id;
const fits = (plan) => store.canChangeTo(plan, props.olderAdultsCount);
const isUpgrade = (plan) => plan.maxOlderAdults > store.currentPlan.maxOlderAdults
    || (plan.pdfExport && !store.currentPlan.pdfExport);
</script>

<template>
  <div v-if="!plans.length" class="grid" aria-busy="true">
    <div v-for="index in 3" :key="index" class="col-12 md:col-4"><pv-skeleton height="22rem"/></div>
  </div>
  <ul v-else class="grid list-none p-0 m-0">
    <li v-for="plan in plans" :key="plan.id" class="col-12 md:col-4">
      <article class="vt-card h-full flex flex-column plan-card"
               :class="{'plan-card--featured': plan.type === 'Pro' && !isCurrent(plan), 'plan-card--current': isCurrent(plan)}"
               :aria-labelledby="`plan-${plan.id}`">
        <span v-if="isCurrent(plan)" class="featured-label featured-label--current">{{ $t('subscriptions.plans.current') }}</span>
        <span v-else-if="plan.type === 'Pro'" class="featured-label">{{ $t('subscriptions.plans.recommended') }}</span>
        <h3 :id="`plan-${plan.id}`" class="text-xl">{{ $t(`subscriptions.plan-names.${plan.type}`) }}</h3>
        <p class="plan-price">
          S/ {{ plan.formattedPrice }}
          <span class="text-sm font-normal text-600">{{ plan.isPaid() ? $t(`subscriptions.plans.per-${plan.billingPeriod}`) : '' }}</span>
        </p>
        <ul class="list-none p-0 m-0 flex flex-column gap-2 flex-1">
          <li v-for="feature in features(plan)" :key="feature.key" class="flex align-items-center gap-2 text-sm" :class="{'text-400': !feature.included}">
            <i :class="feature.included ? 'pi pi-check-circle text-primary' : 'pi pi-minus-circle'" aria-hidden="true"/>
            <span>
              <span class="sr-only">{{ feature.included ? $t('subscriptions.plans.included') : $t('subscriptions.plans.not-included') }}:</span>
              {{ $t(feature.key, feature.params) }}
            </span>
          </li>
        </ul>
        <pv-tag v-if="isCurrent(plan)" icon="pi pi-check" :value="$t('subscriptions.plans.current')" class="mt-4 align-self-center"/>
        <template v-else>
          <pv-button class="mt-4" :disabled="!fits(plan)" :outlined="!(upgradeLabels ? isUpgrade(plan) : plan.type === 'Pro')"
                     :icon="upgradeLabels && isUpgrade(plan) ? 'pi pi-arrow-up' : undefined"
                     :label="upgradeLabels && isUpgrade(plan)
                         ? $t('subscriptions.plans.upgrade-to', {plan: $t(`subscriptions.plan-names.${plan.type}`)})
                         : $t('subscriptions.plans.choose')"
                     @click="router.push({name: 'subscriptions-checkout', params: {planId: plan.id}})"/>
          <small v-if="!fits(plan)" class="text-center mt-2 text-600">
            {{ $t('subscriptions.plans.does-not-fit', {count: olderAdultsCount, max: plan.maxOlderAdults}) }}
          </small>
        </template>
      </article>
    </li>
  </ul>
</template>

<style scoped>
.plan-card { position: relative; }
.plan-card--featured { border: 2px solid var(--vt-primary); }
.plan-card--current { border: 2px solid var(--vt-secondary); box-shadow: 0 0 0 3px var(--vt-mint); }
.featured-label {
  position: absolute; top: -0.75rem; left: 50%; transform: translateX(-50%);
  background: var(--vt-primary); color: #fff; font-size: 0.7rem; font-weight: 700; padding: 0.25rem 0.75rem; border-radius: 999px;
  white-space: nowrap;
}
.featured-label--current { background: var(--vt-secondary); }
.plan-price { font-size: 2rem; font-weight: 800; margin: 0.75rem 0 1.25rem; color: var(--vt-primary); }
</style>
