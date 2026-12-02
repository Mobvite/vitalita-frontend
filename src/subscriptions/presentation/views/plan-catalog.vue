<script setup>
import {computed, onMounted, ref} from "vue";
import {useRouter} from "vue-router";
import {useI18n} from "vue-i18n";
import useIamStore from "../../../iam/application/iam.store.js";
import useSubscriptionsStore from "../../application/subscriptions.store.js";
import useProfilesStore from "../../../profiles/application/profiles.store.js";
import PlanCards from "../components/plan-cards.vue";

const router = useRouter();
const {t} = useI18n();
const iamStore = useIamStore();
const store = useSubscriptionsStore();
const profilesStore = useProfilesStore();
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
});
</script>

<template>
  <section aria-labelledby="plans-title">
    <div class="text-center mb-4">
      <h1 id="plans-title" class="vt-page-title">{{ $t('subscriptions.plans.heading') }}</h1>
      <p class="vt-page-subtitle">{{ $t('subscriptions.plans.subtitle') }}</p>
      <pv-select-button v-model="billingPeriod" :options="periodOptions" option-label="label" option-value="value"
                        :allow-empty="false" class="mt-3" :aria-label="$t('subscriptions.plans.period')"/>
      <p v-if="billingPeriod === 'Annual'" class="text-sm text-primary font-semibold mt-2">{{ $t('subscriptions.plans.annual-saving') }}</p>
    </div>

    <div aria-live="assertive">
      <pv-message v-for="error in store.errors" :key="error" severity="error" class="mb-3">{{ $t(error) }}</pv-message>
    </div>

    <plan-cards :plans="visiblePlans" :older-adults-count="profilesStore.olderAdultsCount"/>
  </section>
</template>
