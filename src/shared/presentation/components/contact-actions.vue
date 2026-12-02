<script setup>
import {computed} from "vue";
import {PhoneLinks} from "../../domain/model/phone-links.js";

/** "Call" and "WhatsApp" links of a contact. Nothing is shown without a phone number. */
const props = defineProps({
  name: {type: String, default: ''},
  phoneNumber: {type: String, default: ''},
  /** True for the large red call button of the emergency summary. */
  prominent: {type: Boolean, default: false}
});
const callUrl = computed(() => PhoneLinks.call(props.phoneNumber));
const whatsAppUrl = computed(() => PhoneLinks.whatsApp(props.phoneNumber));
</script>

<template>
  <div v-if="callUrl" class="contact-actions" :class="{'contact-actions--prominent': prominent}" @click.stop>
    <a :href="callUrl" class="contact-link contact-link--call" :aria-label="$t('common.call-to', {name: name || phoneNumber})">
      <i class="pi pi-phone" aria-hidden="true"/> <span>{{ $t('common.call') }}</span>
    </a>
    <a :href="whatsAppUrl" target="_blank" rel="noopener noreferrer" class="contact-link contact-link--whatsapp"
       :aria-label="$t('common.whatsapp-to', {name: name || phoneNumber})">
      <i class="pi pi-whatsapp" aria-hidden="true"/> <span>WhatsApp</span>
    </a>
  </div>
</template>

<style scoped>
.contact-actions { display: flex; flex-wrap: wrap; gap: 0.5rem; }
.contact-link {
  display: inline-flex; align-items: center; justify-content: center; gap: 0.4rem; min-height: 44px;
  padding: 0.5rem 0.9rem; border-radius: 10px; font-weight: 600; font-size: 0.875rem; text-decoration: none;
  border: 1px solid var(--vt-border); color: var(--vt-primary); background: var(--vt-surface);
}
.contact-link:hover { background: var(--vt-mint); }
.contact-link:focus-visible { outline: 3px solid var(--vt-secondary); outline-offset: 2px; }
.contact-link--whatsapp { color: var(--vt-primary); }
.contact-actions--prominent .contact-link { flex: 1; font-size: 1rem; }
.contact-actions--prominent .contact-link--call { background: var(--vt-danger); border-color: var(--vt-danger); color: #fff; }
.contact-actions--prominent .contact-link--call:hover { background: #991B1B; }
</style>
