<script setup>
import {ref} from "vue";
import {useI18n} from "vue-i18n";
import {useConfirm, useToast} from "primevue";
import ProfileAvatar from "./profile-avatar.vue";
import {PHOTO_CONTENT_TYPES, ProfilePhoto} from "../../domain/model/profile-photo.js";

/**
 * Clickable avatar to choose a photo (caregiver or older adult). It opens a hidden file input,
 * checks the type and size, and asks before removing the photo. The parent uploads and saves.
 * The "Change photo" layer only shows on mouse hover, keyboard focus or while busy;
 * on touch screens only the camera badge is shown.
 */
const props = defineProps({
  photoUrl: {type: String, default: ''},
  initials: {type: String, default: '?'},
  /** True while the photo is uploaded or saved: shows a spinner and blocks the picker. */
  busy: {type: Boolean, default: false},
  /** Accessible name of the avatar button, for example "Change profile photo". */
  ariaLabel: {type: String, required: true},
  /** Text of the confirmation before removing the photo. */
  removeMessage: {type: String, required: true}
});
const emit = defineEmits(['select', 'remove']);
const {t} = useI18n();
const toast = useToast();
const confirm = useConfirm();
const input = ref(null);

function open() {
  if (!props.busy) input.value?.click();
}

/** @param {Event} event - Change event of the hidden input. */
function onChosen(event) {
  const file = event.target.files?.[0];
  // Clearing the input lets the same file be chosen again after an error.
  event.target.value = '';
  if (!file) return;
  const error = ProfilePhoto.validateFile(file);
  if (error) {
    toast.add({severity: 'error', summary: t(error), detail: t('profiles.photo.formats'), life: 5000});
    return;
  }
  emit('select', file);
}

function confirmRemove() {
  confirm.require({
    header: t('profiles.photo.remove-header'),
    message: props.removeMessage,
    icon: 'pi pi-exclamation-triangle',
    rejectProps: {label: t('common.cancel'), severity: 'secondary', text: true},
    acceptProps: {label: t('profiles.photo.remove'), severity: 'danger'},
    accept: () => emit('remove')
  });
}
</script>

<template>
  <div class="photo-picker">
    <button type="button" class="avatar-picker" :class="{'avatar-picker--busy': busy}"
            :aria-label="ariaLabel" :aria-busy="busy" :disabled="busy" @click="open">
      <profile-avatar :photo-url="photoUrl" :initials="initials" size="xlarge" class="picker-avatar"/>
      <span class="avatar-overlay" aria-hidden="true">
        <pv-progress-spinner v-if="busy" stroke-width="5" class="avatar-spinner"/>
        <span v-else class="avatar-overlay-text">{{ $t('profiles.photo.change') }}</span>
      </span>
      <span class="avatar-camera" aria-hidden="true"><i class="pi pi-camera"/></span>
    </button>
    <input ref="input" type="file" :accept="PHOTO_CONTENT_TYPES.join(',')" class="hidden" tabindex="-1" aria-hidden="true"
           @change="onChosen"/>
    <button v-if="photoUrl" type="button" class="remove-photo-link" :disabled="busy" @click="confirmRemove">
      {{ $t('profiles.photo.remove') }}
    </button>
  </div>
</template>

<style scoped>
.photo-picker { display: flex; flex-direction: column; align-items: center; gap: 0.25rem; }
.picker-avatar { width: 6rem !important; height: 6rem !important; font-size: 2rem; }
.avatar-picker {
  position: relative; width: 6rem; height: 6rem; padding: 0; border: none; border-radius: 50%;
  background: transparent; cursor: pointer;
}
.avatar-picker:focus-visible { outline: 3px solid var(--vt-secondary); outline-offset: 3px; }
.avatar-picker--busy { cursor: progress; }
.avatar-overlay {
  position: absolute; inset: 0; border-radius: 50%; display: grid; place-items: center;
  background: rgba(11, 31, 28, 0.45); color: #fff; opacity: 0; transition: opacity 0.15s;
}
@media (hover: hover) and (pointer: fine) {
  .avatar-picker:hover .avatar-overlay { opacity: 1; }
}
.avatar-picker:focus-visible .avatar-overlay, .avatar-picker--busy .avatar-overlay { opacity: 1; }
.avatar-overlay-text { font-size: 0.75rem; font-weight: 600; padding: 0 0.5rem; }
.avatar-spinner { width: 2.25rem; height: 2.25rem; }
.avatar-spinner :deep(circle) { stroke: #fff !important; }
.avatar-camera {
  position: absolute; right: -0.1rem; bottom: -0.1rem; width: 2rem; height: 2rem; border-radius: 50%;
  display: grid; place-items: center; background: var(--vt-primary); color: #fff; border: 2px solid var(--vt-surface);
  font-size: 0.85rem; box-shadow: var(--vt-shadow);
}
.remove-photo-link {
  border: none; background: none; padding: 0.25rem; min-height: 32px; cursor: pointer; font-size: 0.8rem;
  color: var(--vt-danger); text-decoration: underline;
}
.remove-photo-link:disabled { opacity: 0.5; cursor: default; }
</style>
