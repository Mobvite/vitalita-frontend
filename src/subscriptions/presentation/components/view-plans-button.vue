<script setup>
import {useRouter} from "vue-router";

/** Shown next to a plan limit: opens the plans section of "My subscription". */
defineProps({size: {type: String, default: 'small'}});
const router = useRouter();
</script>

<template>
  <pv-button :label="$t('subscriptions.plans.view-plans')" icon="pi pi-star" :size="size" severity="contrast" outlined
             @click="router.push({name: 'subscriptions-my-subscription', hash: '#plans'})"/>
</template>
