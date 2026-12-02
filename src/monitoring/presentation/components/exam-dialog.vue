<script setup>
import {computed, onBeforeUnmount, reactive, ref, watch} from "vue";
import {useI18n} from "vue-i18n";
import {useToast} from "primevue";
import useMonitoringStore from "../../application/monitoring.store.js";
import {MedicalExam} from "../../domain/model/medical-exam.entity.js";
import usePlanningStore from "../../../planning/application/planning.store.js";
import useAssetManagementStore from "../../../asset-management/application/asset-management.store.js";
import {ALLOWED_CONTENT_TYPES, ClinicalAsset, MAX_FILE_SIZE} from "../../../asset-management/domain/model/clinical-asset.entity.js";
import {featureFlags} from "../../../shared/infrastructure/feature-flags.js";
import {useSubmitGuard} from "../../../shared/presentation/composables/use-submit-guard.js";
import FieldError from "../../../shared/presentation/components/field-error.vue";
import {EXAM_TYPES, filterSuggestions, findExamType, inLocale} from "../constants/form-suggestions.js";

const props = defineProps({
  olderAdultId: {type: Number, default: null},
  exam: {type: Object, default: null}
});
const visible = defineModel('visible', {type: Boolean, default: false});
const {t, locale} = useI18n();
const toast = useToast();
const store = useMonitoringStore();
const planningStore = usePlanningStore();
const assetStore = useAssetManagementStore();

const isResultMode = computed(() => props.exam !== null);
const form = reactive({examType: '', category: 'Laboratory', performedAt: new Date(), resultSummary: '', evidenceDescription: ''});
const categoryOptions = computed(() => ['Laboratory', 'MedicalImaging', 'Report']
    .map(value => ({label: t(`monitoring.exam-categories.${value}`), value})));
/** Errors of the form, by field. */
const fieldErrors = ref({});
const {isSubmitting, guard} = useSubmitGuard();
const examTypeSuggestions = ref([]);
/** File chosen to attach to the new exam, with its preview URL when it is an image. */
const evidenceFile = ref(null);
const evidencePreview = ref(null);
const fileUpload = ref(null);
/** Exam already saved whose evidence could not be saved; the dialog offers a retry. */
const pendingEvidenceExam = ref(null);
const canAttach = computed(() => featureFlags.assetManagement && !isResultMode.value);

function clearFile() {
  if (evidencePreview.value) URL.revokeObjectURL(evidencePreview.value);
  evidenceFile.value = null;
  evidencePreview.value = null;
  fileUpload.value?.clear?.();
}

watch(visible, (open) => {
  if (!open) {
    clearFile();
    return;
  }
  Object.assign(form, {examType: '', category: 'Laboratory', performedAt: new Date(), resultSummary: props.exam?.resultSummary ?? '',
    evidenceDescription: ''});
  fieldErrors.value = {};
  pendingEvidenceExam.value = null;
  store.errors = [];
  assetStore.errors = [];
});
onBeforeUnmount(clearFile);

function searchExamTypes(event) {
  examTypeSuggestions.value = filterSuggestions(EXAM_TYPES.map(item => inLocale(item, locale.value)), event.query);
}

/** Choosing a known exam suggests its category; the caregiver can still change it. */
function onExamTypeSelected() {
  const known = findExamType(form.examType);
  if (known) form.category = known.category;
}

/** @param {{files: File[]}} event - Files chosen in the FileUpload. */
function onFileSelect(event) {
  const file = event.files?.[0];
  if (!file) return;
  const error = ClinicalAsset.validateFile(file);
  fieldErrors.value = {...fieldErrors.value, evidence: error ?? undefined};
  if (error) {
    clearFile();
    return;
  }
  if (evidencePreview.value) URL.revokeObjectURL(evidencePreview.value);
  evidenceFile.value = file;
  evidencePreview.value = file.type.startsWith('image/') ? URL.createObjectURL(file) : null;
}

function notifyResult(examName) {
  planningStore.notifyFamilyMembers({
    olderAdultId: props.exam?.olderAdultId ?? props.olderAdultId, type: 'ExamUpdate',
    title: t('planning.messages.exam-title'), message: t('planning.messages.exam-body', {name: examName})
  });
}

/**
 * Saves the chosen file as evidence of the exam (Cloudinary → clinical-assets → exam-evidences).
 * @param {MedicalExam} exam - Saved exam.
 * @returns {Promise<boolean>} True when the evidence was saved.
 */
async function attachEvidence(exam) {
  const attached = await assetStore.attachEvidence({
    olderAdultId: props.olderAdultId, examId: exam.id, file: evidenceFile.value, description: form.evidenceDescription.trim()
  });
  pendingEvidenceExam.value = attached ? null : exam;
  return attached;
}

const retryEvidence = () => guard(async () => {
  if (await attachEvidence(pendingEvidenceExam.value)) {
    toast.add({severity: 'success', summary: t('asset-management.evidence.saved'), life: 3000});
    visible.value = false;
  }
});

const save = () => guard(async () => {
  if (isResultMode.value) {
    // Registering a result means the summary is required (the API answers 400 otherwise).
    fieldErrors.value = form.resultSummary.trim() ? {} : {resultSummary: 'iam.validation.required'};
    if (fieldErrors.value.resultSummary) return;
    if (!await store.registerExamResult(props.exam, form.resultSummary.trim())) return;
    notifyResult(props.exam.examType);
    toast.add({severity: 'success', summary: t('monitoring.records.exam-saved'), life: 3000});
    visible.value = false;
    return;
  }
  const hasResult = form.resultSummary.trim() !== '';
  const exam = new MedicalExam({
    olderAdultId: props.olderAdultId, examType: form.examType.trim(), category: form.category,
    performedAt: form.performedAt?.toISOString() ?? null, resultSummary: form.resultSummary.trim(),
    status: hasResult ? 'Completed' : 'PendingResult'
  });
  fieldErrors.value = exam.validate();
  if (Object.keys(fieldErrors.value).length > 0) return;
  const saved = await store.addExam(exam);
  if (!saved) return;
  if (hasResult) notifyResult(saved.examType);
  toast.add({severity: 'success', summary: t('monitoring.records.exam-saved'), life: 3000});
  // The exam stays saved even if its file fails (US19, scenario 2): the dialog then offers a retry.
  if (evidenceFile.value && !await attachEvidence(saved)) return;
  if (evidenceFile.value) toast.add({severity: 'success', summary: t('asset-management.evidence.saved'), life: 3000});
  visible.value = false;
});
</script>

<template>
  <pv-dialog v-model:visible="visible" modal :style="{width: '34rem'}" :breakpoints="{'640px': '95vw'}"
             :header="isResultMode ? $t('monitoring.records.register-result') : $t('monitoring.records.new-exam')">
    <div v-if="pendingEvidenceExam" class="flex flex-column gap-3" aria-live="polite">
      <pv-message severity="warn">{{ $t('monitoring.records.evidence-failed', {name: pendingEvidenceExam.examType}) }}</pv-message>
      <pv-message v-for="error in assetStore.errors" :key="error" severity="error">{{ $t(error) }}</pv-message>
      <div class="flex justify-content-end gap-2">
        <pv-button :label="$t('common.close')" text severity="secondary" @click="visible = false"/>
        <pv-button :label="$t('common.retry')" icon="pi pi-refresh" :loading="isSubmitting || assetStore.isUploading"
                   @click="retryEvidence"/>
      </div>
    </div>
    <form v-else novalidate class="flex flex-column gap-3" @submit.prevent="save">
      <template v-if="!isResultMode">
        <div class="flex flex-column gap-2">
          <label for="exam-type" class="text-sm font-medium">{{ $t('monitoring.records.exam-type') }} *</label>
          <pv-auto-complete input-id="exam-type" v-model="form.examType" :suggestions="examTypeSuggestions" dropdown fluid
                            aria-required="true" :invalid="Boolean(fieldErrors.examType)" aria-describedby="exam-type-error"
                            @complete="searchExamTypes" @option-select="onExamTypeSelected" @blur="onExamTypeSelected"/>
          <field-error id="exam-type-error" :error="fieldErrors.examType"/>
        </div>
        <div class="grid">
          <div class="col-12 md:col-6 flex flex-column gap-2">
            <label for="exam-category" class="text-sm font-medium">{{ $t('monitoring.records.category') }}</label>
            <pv-select input-id="exam-category" v-model="form.category" :options="categoryOptions" option-label="label" option-value="value"/>
          </div>
          <div class="col-12 md:col-6 flex flex-column gap-2">
            <label for="exam-date" class="text-sm font-medium">{{ $t('monitoring.records.date') }}</label>
            <pv-date-picker input-id="exam-date" v-model="form.performedAt" date-format="dd/mm/yy" show-icon/>
          </div>
        </div>
      </template>
      <p v-else class="m-0 font-semibold">{{ exam.examType }}</p>
      <div class="flex flex-column gap-2">
        <label for="exam-result" class="text-sm font-medium">{{ $t('monitoring.records.result') }}</label>
        <pv-textarea id="exam-result" v-model="form.resultSummary" rows="3" auto-resize :invalid="Boolean(fieldErrors.resultSummary)"
                     aria-describedby="exam-result-help exam-result-error"/>
        <small v-if="!isResultMode" id="exam-result-help" class="text-600">{{ $t('monitoring.records.result-help') }}</small>
        <field-error id="exam-result-error" :error="fieldErrors.resultSummary"/>
      </div>
      <fieldset v-if="canAttach" class="evidence-fieldset">
        <legend class="text-sm font-medium">{{ $t('monitoring.records.attach-file') }}</legend>
        <div class="flex align-items-center gap-3 flex-wrap">
          <pv-file-upload ref="fileUpload" mode="basic" :accept="ALLOWED_CONTENT_TYPES.join(',')" :max-file-size="MAX_FILE_SIZE"
                          :auto="false" custom-upload :choose-label="$t('monitoring.records.choose-file')"
                          choose-icon="pi pi-paperclip" @select="onFileSelect"/>
          <div v-if="evidenceFile" class="evidence-preview">
            <img v-if="evidencePreview" :src="evidencePreview" :alt="evidenceFile.name"/>
            <i v-else class="pi pi-file-pdf" aria-hidden="true"/>
            <span class="text-sm white-space-nowrap overflow-hidden text-overflow-ellipsis">{{ evidenceFile.name }}</span>
            <pv-button icon="pi pi-times" text rounded size="small" severity="secondary"
                       :aria-label="$t('common.remove-item', {item: evidenceFile.name})" @click="clearFile"/>
          </div>
        </div>
        <small class="text-600">{{ $t('asset-management.evidence.formats') }}</small>
        <field-error id="exam-evidence-error" :error="fieldErrors.evidence"/>
        <div v-if="evidenceFile" class="flex flex-column gap-2">
          <label for="exam-evidence-description" class="text-sm font-medium">{{ $t('asset-management.evidence.description') }}</label>
          <pv-input-text id="exam-evidence-description" v-model="form.evidenceDescription"/>
        </div>
      </fieldset>
      <div aria-live="polite">
        <pv-message v-for="error in store.errors" :key="error" severity="error">{{ $t(error) }}</pv-message>
      </div>
      <div class="flex justify-content-end gap-2">
        <pv-button :label="$t('common.cancel')" text severity="secondary" @click="visible = false"/>
        <pv-button type="submit" :label="$t('common.save')" icon="pi pi-check" :loading="isSubmitting"/>
      </div>
    </form>
  </pv-dialog>
</template>

<style scoped>
.evidence-fieldset { border: 1px dashed var(--vt-border); border-radius: 12px; padding: 0.75rem; margin: 0; display: flex; flex-direction: column; gap: 0.5rem; }
.evidence-fieldset legend { padding: 0 0.25rem; }
.evidence-preview { display: flex; align-items: center; gap: 0.5rem; min-width: 0; max-width: 100%; }
.evidence-preview img { width: 3rem; height: 3rem; object-fit: cover; border-radius: 8px; }
.evidence-preview .pi-file-pdf { font-size: 2rem; color: var(--vt-danger); }
</style>
