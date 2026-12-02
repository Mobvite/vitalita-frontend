<script setup>
import {computed, ref, watch} from "vue";
import {useI18n} from "vue-i18n";
import {LOCALE_STORAGE_KEY} from "../../../i18n.js";

/**
 * Segmented ES | EN pill based on the PrimeVue SelectButton.
 * - variant "light": on white surfaces (app header, white side of the sign-in pages).
 * - variant "dark": on the green brand panel.
 * - size "small": about 30 px high, for the mobile header.
 * - compact: only a globe button that opens a menu with Español and English, for very narrow screens.
 */
const props = defineProps({
  variant: {type: String, default: 'light', validator: value => ['light', 'dark'].includes(value)},
  size: {type: String, default: 'normal', validator: value => ['normal', 'small'].includes(value)},
  compact: {type: Boolean, default: false}
});
const LANGUAGE_NAMES = {es: 'Español', en: 'English'};
const menu = ref(null);
const menuItems = computed(() => options.value.map(code => ({
  label: LANGUAGE_NAMES[code], code, icon: locale.value === code ? 'pi pi-check' : 'pi pi-fw', command: () => { locale.value = code; }
})));
const {locale, availableLocales} = useI18n();
/** Spanish first. */
const options = computed(() => ['es', 'en'].filter(code => availableLocales.includes(code)));

watch(locale, (value) => {
  localStorage.setItem(LOCALE_STORAGE_KEY, value);
  document.documentElement.lang = value;
}, {immediate: true});

/** Arrow keys move between the options, as in any radio group. */
function onKeydown(event) {
  if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return;
  event.preventDefault();
  const step = ['ArrowLeft', 'ArrowUp'].includes(event.key) ? -1 : 1;
  const list = options.value;
  const next = list[(list.indexOf(locale.value) + step + list.length) % list.length];
  locale.value = next;
  // Focus follows the selected option.
  requestAnimationFrame(() => event.currentTarget?.querySelector?.('[aria-checked="true"]')?.focus());
}

const pt = {
  root: {role: 'radiogroup', 'aria-label': 'Idioma / Language'},
  pcToggleButton: {
    root: ({context}) => ({
      role: 'radio',
      'aria-checked': String(Boolean(context?.active)),
      'aria-pressed': undefined,
      tabindex: context?.active ? 0 : -1
    })
  }
};
</script>

<template>
  <span v-if="compact" class="language-compact">
    <pv-button icon="pi pi-globe" text rounded severity="secondary" aria-label="Idioma / Language" aria-haspopup="menu"
               class="language-globe" @click="menu.toggle($event)"/>
    <pv-menu ref="menu" :model="menuItems" popup>
      <template #item="{item, props: itemProps}">
        <a v-bind="itemProps.action" role="menuitemradio" :aria-checked="String(locale === item.code)" :lang="item.code">
          <i :class="item.icon" aria-hidden="true"/> <span>{{ item.label }}</span>
        </a>
      </template>
    </pv-menu>
  </span>
  <div v-else class="language-switcher" :class="[`language-switcher--${props.variant}`, `language-switcher--${props.size}`]"
       @keydown="onKeydown">
    <i class="pi pi-globe language-switcher__icon" aria-hidden="true"/>
    <pv-select-button v-model="locale" :options="options" :allow-empty="false" :pt="pt" class="language-switcher__options">
      <template #option="slotProps">
        <span :lang="slotProps.option">{{ slotProps.option.toUpperCase() }}</span>
      </template>
    </pv-select-button>
  </div>
</template>

<style scoped>
.language-compact { display: inline-flex; }
.language-switcher {
  --ls-height: 34px;
  display: inline-flex; align-items: center; gap: 0.15rem; flex-shrink: 0;
  height: var(--ls-height); padding: 0 3px 0 0.6rem; border-radius: 999px; border: 1px solid;
}
.language-switcher--small { --ls-height: 30px; padding-left: 0.5rem; }
.language-switcher__icon { font-size: 0.85rem; margin-right: 0.15rem; }
.language-switcher__options { display: inline-flex; gap: 2px; background: transparent; border: none; box-shadow: none; }

.language-switcher :deep(.p-togglebutton) {
  position: relative; min-height: 0 !important; min-width: 0 !important;
  height: calc(var(--ls-height) - 8px); padding: 0 0.6rem; border: none !important; border-radius: 999px !important;
  background: transparent; box-shadow: none !important; font-weight: 600; font-size: 0.8rem; letter-spacing: 0.02em;
  text-transform: none; transition: background-color 150ms ease, color 150ms ease;
}
/* Touch area of 44 px without making the pill taller */
.language-switcher :deep(.p-togglebutton)::before {
  content: ''; position: absolute; left: 0; right: 0; top: 50%; height: 44px; transform: translateY(-50%);
}
.language-switcher :deep(.p-togglebutton-content) { background: transparent !important; box-shadow: none !important; padding: 0; color: inherit; }
.language-switcher :deep(.p-togglebutton:focus-visible) { outline: 3px solid var(--vt-secondary); outline-offset: 2px; }

/* Light: on white */
.language-switcher--light { background: var(--vt-surface); border-color: var(--vt-border); color: var(--p-surface-700, #334155); }
.language-switcher--light .language-switcher__icon { color: var(--vt-text-secondary); }
.language-switcher--light :deep(.p-togglebutton) { color: var(--p-surface-700, #334155); }
.language-switcher--light :deep(.p-togglebutton:not(.p-togglebutton-checked):hover) { background: var(--vt-mint); color: var(--vt-primary); }
.language-switcher--light :deep(.p-togglebutton.p-togglebutton-checked) { background: var(--vt-primary) !important; color: #fff !important; }

/* Dark: on the green panel */
.language-switcher--dark { background: rgba(255, 255, 255, 0.15); border-color: rgba(255, 255, 255, 0.35); color: #fff; }
.language-switcher--dark :deep(.p-togglebutton) { color: #fff; }
.language-switcher--dark :deep(.p-togglebutton:not(.p-togglebutton-checked):hover) { background: rgba(255, 255, 255, 0.15); }
.language-switcher--dark :deep(.p-togglebutton.p-togglebutton-checked) { background: #fff !important; color: var(--vt-primary) !important; }
.language-switcher--dark :deep(.p-togglebutton:focus-visible) { outline-color: #fff; }
</style>
