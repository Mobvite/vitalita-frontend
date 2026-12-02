<script setup>
import {ref, watch} from "vue";

/** Avatar of a person (caregiver or older adult): the photo when there is one, otherwise the initials. */
const props = defineProps({
  photoUrl: {type: String, default: ''},
  initials: {type: String, default: '?'},
  size: {type: String, default: undefined}
});
/** True when the photo could not be loaded, so the initials are shown instead. */
const failed = ref(false);
watch(() => props.photoUrl, () => { failed.value = false; });
</script>

<template>
  <pv-avatar v-if="photoUrl && !failed" :image="photoUrl" :size="size" shape="circle" class="caregiver-avatar caregiver-avatar--photo"
             aria-hidden="true" @error="failed = true"/>
  <pv-avatar v-else :label="initials || '?'" :size="size" shape="circle" class="caregiver-avatar" aria-hidden="true"/>
</template>

<style scoped>
.caregiver-avatar { background: var(--vt-primary); color: #fff; font-weight: 700; flex-shrink: 0; }
.caregiver-avatar--photo { background: var(--vt-mint); }
.caregiver-avatar--photo :deep(img) { object-fit: cover; width: 100%; height: 100%; }
</style>
