<script setup>
import {ref} from "vue";
import {useI18n} from "vue-i18n";
import {filterSuggestions} from "../../../monitoring/presentation/constants/form-suggestions.js";

/**
 * List of values with an AutoComplete (multiple): it suggests common values and also accepts
 * the caregiver's own, which is offered as the first suggestion ("Add …") while typing.
 */
const props = defineProps({
  inputId: {type: String, required: true},
  /** Suggestions in the current language. */
  options: {type: Array, default: () => []},
  placeholder: {type: String, default: ''}
});
const values = defineModel({type: Array, default: () => []});
const {t} = useI18n();
const suggestions = ref([]);

const sameText = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** @param {{query: string}} event - Event of the AutoComplete. */
function search(event) {
  const query = event.query.trim();
  const available = filterSuggestions(props.options, query).filter(option => !values.value.some(value => sameText(value, option)));
  const isNew = query && !props.options.some(option => sameText(option, query)) && !values.value.some(value => sameText(value, query));
  suggestions.value = isNew ? [{label: t('common.add-value', {value: query}), value: query}, ...available.map(toOption)]
      : available.map(toOption);
}

const toOption = value => ({label: value, value});

/**
 * The AutoComplete keeps option objects; the model keeps plain texts without repeats.
 * @param {Array<string|{value: string}>} selected - Selected items.
 */
function update(selected) {
  const texts = (selected ?? []).map(item => typeof item === 'string' ? item.trim() : item.value.trim()).filter(Boolean);
  values.value = texts.filter((text, index) => texts.findIndex(other => sameText(other, text)) === index);
}
</script>

<template>
  <pv-auto-complete :input-id="inputId" :model-value="values.map(toOption)" multiple :suggestions="suggestions"
                    option-label="label" dropdown fluid :placeholder="values.length ? '' : placeholder"
                    @complete="search" @update:model-value="update"/>
</template>
