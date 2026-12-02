<script setup>
import {computed, nextTick, onMounted, ref} from "vue";
import {useRoute, useRouter} from "vue-router";
import {useI18n} from "vue-i18n";
import useIamStore from "../../../iam/application/iam.store.js";
import useSubscriptionsStore from "../../application/subscriptions.store.js";
import useProfilesStore from "../../../profiles/application/profiles.store.js";
import {useDateFormat} from "../../../shared/presentation/composables/use-date-format.js";
import PlanCards from "../components/plan-cards.vue";

const router = useRouter();
const route = useRoute();
const {t} = useI18n();
const iamStore = useIamStore();
const store = useSubscriptionsStore();
const profilesStore = useProfilesStore();
const {formatDate, formatDateTime} = useDateFormat();

const subscription = computed(() => store.currentSubscription);
const status = computed(() => subscription.value?.effectiveStatus ?? 'Active');
const usage = computed(() => Math.min(100, Math.round((profilesStore.olderAdultsCount / store.currentPlan.maxOlderAdults) * 100)));
const statusSeverity = {Active: 'success', Expired: 'danger', Cancelled: 'secondary', Pending: 'warn'};
const paymentSeverity = {Approved: 'success', Rejected: 'danger'};
const billingPeriod = ref('Monthly');
const periodOptions = computed(() => [
  {label: t('subscriptions.plans.monthly'), value: 'Monthly'},
  {label: t('subscriptions.plans.annual'), value: 'Annual'}
]);
const visiblePlans = computed(() => store.plans
    .filter(plan => plan.active && (!plan.isPaid() || plan.billingPeriod === billingPeriod.value)));

onMounted(async () => {
  await profilesStore.initialize(iamStore.currentUserId, iamStore.isCaregiver);
  await store.fetchCurrentSubscription(iamStore.currentUserId);
  await store.fetchPayments();
  if (store.plans.length === 0) await store.fetchPlans();
  if (store.currentPlan.isPaid()) billingPeriod.value = store.currentPlan.billingPeriod;
  // "View plans" buttons of other screens open this page at the plans section.
  if (route.hash === '#plans') {
    await nextTick();
    document.getElementById('plans')?.scrollIntoView({behavior: 'smooth', block: 'start'});
  }
});
</script>

<template>
  <section aria-labelledby="subscription-title">
    <div class="flex flex-wrap align-items-start justify-content-between gap-3 mb-4">
      <div>
        <h2 id="subscription-title" class="vt-page-title">{{ $t('subscriptions.mine.title') }}</h2>
        <p class="vt-page-subtitle">{{ $t('subscriptions.mine.subtitle') }}</p>
      </div>
      <pv-button :label="$t('subscriptions.mine.change')" icon="pi pi-sync" outlined @click="router.push({name: 'subscriptions-plans'})"/>
    </div>

    <div aria-live="assertive">
      <pv-message v-for="error in store.errors" :key="error" severity="error" class="mb-3">{{ $t(error) }}</pv-message>
    </div>

    <div class="grid">
      <div class="col-12 lg:col-5 flex flex-column gap-3">
        <article class="vt-card" aria-live="polite">
          <div class="flex align-items-center justify-content-between">
            <h3 class="text-xl">{{ $t(`subscriptions.plan-names.${store.currentPlan.type}`) }}</h3>
            <pv-tag :severity="statusSeverity[status]" :value="$t(`subscriptions.status.${status}`)"/>
          </div>
          <p class="text-2xl font-bold text-primary my-3">
            S/ {{ store.currentPlan.formattedPrice }}
            <span v-if="store.currentPlan.isPaid()" class="text-sm font-normal text-600">{{ $t(`subscriptions.plans.per-${store.currentPlan.billingPeriod}`) }}</span>
          </p>
          <p v-if="subscription?.endDate" class="m-0 text-sm">
            {{ $t(status === 'Expired' ? 'subscriptions.mine.expired-on' : 'subscriptions.mine.valid-until', {date: formatDate(subscription.endDate)}) }}
            <strong v-if="status === 'Active'"> · {{ $t('subscriptions.mine.days-left', {count: subscription.remainingDays}, subscription.remainingDays) }}</strong>
          </p>
          <p v-else class="m-0 text-sm text-600">{{ $t('subscriptions.mine.no-end') }}</p>
          <pv-message v-if="status === 'Expired'" severity="warn" class="mt-3">{{ $t('subscriptions.mine.expired-message') }}</pv-message>
        </article>

        <article class="vt-card">
          <h3 class="text-lg mb-3">{{ $t('subscriptions.mine.usage') }}</h3>
          <p class="m-0 mb-2 text-sm">{{ $t('subscriptions.mine.older-adults-usage', {count: profilesStore.olderAdultsCount, max: store.currentPlan.maxOlderAdults}) }}</p>
          <div class="usage-bar" role="progressbar" :aria-valuenow="profilesStore.olderAdultsCount" aria-valuemin="0"
               :aria-valuemax="store.currentPlan.maxOlderAdults" :aria-label="$t('subscriptions.mine.usage')">
            <span :style="{width: `${usage}%`}"/>
          </div>
        </article>
      </div>

      <div class="col-12 lg:col-7">
        <article class="vt-card">
          <h3 class="text-lg mb-3">{{ $t('subscriptions.mine.payments') }}</h3>
          <pv-data-table :value="store.payments" data-key="id" v-stack-table :aria-label="$t('subscriptions.mine.payments')">
            <template #empty>
              <div class="vt-empty">
                <i class="pi pi-receipt" aria-hidden="true"/>
                <p>{{ $t('subscriptions.mine.no-payments') }}</p>
              </div>
            </template>
            <pv-column :header="$t('monitoring.records.date')"><template #body="{data}">{{ formatDateTime(data.paidAt) }}</template></pv-column>
            <pv-column :header="$t('subscriptions.checkout.method')"><template #body="{data}">{{ $t(`subscriptions.methods.${data.paymentMethod}`) }}</template></pv-column>
            <pv-column :header="$t('subscriptions.checkout.total')"><template #body="{data}">S/ {{ data.amount.toFixed(2) }}</template></pv-column>
            <pv-column :header="$t('profiles.family.status')">
              <template #body="{data}"><pv-tag :severity="paymentSeverity[data.status]" :value="$t(`subscriptions.payment-status.${data.status}`)"/></template>
            </pv-column>
          </pv-data-table>
        </article>
      </div>
    </div>

    <section id="plans" class="mt-5" aria-labelledby="my-plans-title" tabindex="-1">
      <div class="flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
        <div>
          <h3 id="my-plans-title" class="text-xl">{{ $t('subscriptions.mine.compare-title') }}</h3>
          <p class="vt-page-subtitle m-0">{{ $t('subscriptions.mine.compare-subtitle') }}</p>
        </div>
        <pv-select-button v-model="billingPeriod" :options="periodOptions" option-label="label" option-value="value"
                          :allow-empty="false" :aria-label="$t('subscriptions.plans.period')"/>
      </div>
      <plan-cards :plans="visiblePlans" :older-adults-count="profilesStore.olderAdultsCount" upgrade-labels/>
    </section>
  </section>
</template>

<style scoped>
.usage-bar { height: 0.75rem; background: var(--vt-background); border-radius: 999px; overflow: hidden; border: 1px solid var(--vt-border); }
.usage-bar span { display: block; height: 100%; background: var(--vt-secondary); border-radius: 999px; }
</style>
