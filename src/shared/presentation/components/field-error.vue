<script setup>
/**
 * Error shown under an invalid field. Give the field aria-describedby with the same id
 * and :invalid, so screen readers read the message and the field shows the p-invalid style.
 * The error is an i18n key, or {key, params} when the message has values.
 */
defineProps({
  id: {type: String, required: true},
  error: {type: [String, Object], default: null}
});
</script>

<template>
  <small v-if="error" :id="id" class="p-error field-error" role="alert">
    {{ typeof error === 'string' ? $t(error) : $t(error.key, error.params ?? {}) }}
  </small>
</template>

<style scoped>
.field-error { font-size: 0.8rem; }
</style>
