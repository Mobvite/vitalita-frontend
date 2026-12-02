<script setup>
import {computed, reactive, ref} from "vue";
import {useI18n} from "vue-i18n";
import {useToast} from "primevue";
import {useMonitoringData} from "../../../shared/presentation/composables/use-monitoring-data.js";
import {useDateFormat} from "../../../shared/presentation/composables/use-date-format.js";
import {CareActivity} from "../../domain/model/care-activity.entity.js";
import {CareActivityType} from "../../domain/model/care-activity-type.js";
import DailyReportDialog from "../components/daily-report-dialog.vue";
import {featureFlags} from "../../../shared/infrastructure/feature-flags.js";
import {useSubmitGuard} from "../../../shared/presentation/composables/use-submit-guard.js";
import FieldError from "../../../shared/presentation/components/field-error.vue";
import {NOTE_TEMPLATES, inLocale} from "../constants/form-suggestions.js";

const {t, locale} = useI18n();
const toast = useToast();
const {iamStore, profilesStore, monitoringStore} = useMonitoringData();
const {formatDateTime} = useDateFormat();

const PAGE_SIZE = 5;
const filter = ref('All');
const first = ref(0);
const reportVisible = ref(false);
const note = reactive({activityType: CareActivityType.OBSERVATION, description: ''});
/** Errors of the note, by field. */
const fieldErrors = ref({});
const {isSubmitting, guard} = useSubmitGuard();
const noteTemplates = computed(() => inLocale(NOTE_TEMPLATES[note.activityType] ?? {es: [], en: []}, locale.value));

/** @param {string} text - Quick text added to the note. */
function useTemplate(text) {
  const current = note.description.trim();
  note.description = current ? `${current} ${text}` : text;
}

const typeOptions = computed(() => Object.values(CareActivityType)
    .map(value => ({label: t(`monitoring.activity-types.${value}`), value})));
const filterOptions = computed(() => [{label: t('monitoring.notes.all'), value: 'All'}, ...typeOptions.value]);
const filteredNotes = computed(() => monitoringStore.sortedCareActivities
    .filter(activity => filter.value === 'All' || activity.activityType === filter.value));
const pagedNotes = computed(() => filteredNotes.value.slice(first.value, first.value + PAGE_SIZE));
const notesToday = computed(() => monitoringStore.careActivities
    .filter(activity => new Date(activity.performedAt).toDateString() === new Date().toDateString()).length);
const dosesGiven = computed(() => monitoringStore.todayDoses.filter(dose => dose.given).length);
// Brand tones only; a symptom uses the warning tone
const typeColor = {Observation: 'teal', Medication: 'teal-strong', Feeding: 'mint', Symptom: 'amber', Therapy: 'teal-strong'};

const saveNote = () => guard(async () => {
  const activity = new CareActivity({
    ...note, description: note.description.trim(), olderAdultId: profilesStore.selectedOlderAdult?.id,
    recordedByUserId: iamStore.currentUserId
  });
  fieldErrors.value = activity.validate();
  if (Object.keys(fieldErrors.value).length > 0) return;
  if (await monitoringStore.addCareActivity(activity)) {
    toast.add({severity: 'success', summary: t('monitoring.notes.saved'), life: 3000});
    note.description = '';
    first.value = 0;
  }
});
</script>

<template>
  <section aria-labelledby="notes-title">
    <h1 id="notes-title" class="vt-page-title">{{ $t('monitoring.notes.heading') }}</h1>
    <p class="vt-page-subtitle mb-4">{{ $t(featureFlags.monitoringExtended ? 'monitoring.notes.subtitle' : 'monitoring.notes.subtitle-report', {name: profilesStore.selectedOlderAdult?.fullName ?? ''}) }}</p>

    <div class="grid">
      <div v-if="featureFlags.monitoringExtended" class="col-12 xl:col-8 flex flex-column gap-3">
        <form v-if="iamStore.isCaregiver" class="vt-card flex flex-column gap-3" novalidate @submit.prevent="saveNote">
          <h3 class="text-lg">{{ $t('monitoring.notes.new') }}</h3>
          <div class="flex flex-column gap-2 md:w-4">
            <label for="note-category" class="text-sm font-medium">{{ $t('monitoring.records.category') }}</label>
            <pv-select input-id="note-category" v-model="note.activityType" :options="typeOptions" option-label="label" option-value="value"/>
          </div>
          <div class="flex flex-wrap gap-2" role="group" :aria-label="$t('monitoring.notes.templates')">
            <pv-button v-for="text in noteTemplates" :key="text" :label="text" size="small" rounded outlined
                       severity="secondary" icon="pi pi-plus" @click="useTemplate(text)"/>
          </div>
          <label for="note-description" class="sr-only">{{ $t('monitoring.notes.placeholder') }}</label>
          <pv-textarea id="note-description" v-model="note.description" rows="3" auto-resize
                       :placeholder="$t('monitoring.notes.placeholder')" aria-required="true"
                       :invalid="Boolean(fieldErrors.description)" aria-describedby="note-description-error"/>
          <field-error id="note-description-error" :error="fieldErrors.description"/>
          <div aria-live="polite">
            <pv-message v-for="error in monitoringStore.errors" :key="error" severity="error">{{ $t(error) }}</pv-message>
          </div>
          <div class="flex justify-content-end">
            <pv-button type="submit" :label="$t('monitoring.notes.save')" icon="pi pi-check" :loading="isSubmitting"/>
          </div>
        </form>

        <pv-select-button v-model="filter" :options="filterOptions" option-label="label" option-value="value"
                          :allow-empty="false" class="vt-scroll-x" :aria-label="$t('monitoring.notes.filter')" @change="first = 0"/>

        <article class="vt-card" aria-labelledby="history-title">
          <h3 id="history-title" class="text-lg mb-3">{{ $t('monitoring.notes.history') }}</h3>
          <div v-if="monitoringStore.isLoading && !filteredNotes.length" class="flex flex-column gap-2" aria-busy="true">
            <pv-skeleton v-for="index in 3" :key="index" height="4rem"/>
          </div>
          <div v-else-if="!filteredNotes.length" class="vt-empty">
            <i class="pi pi-pen-to-square" aria-hidden="true"/>
            <p>{{ $t('monitoring.notes.empty') }}</p>
          </div>
          <ol v-else class="timeline">
            <li v-for="activity in pagedNotes" :key="activity.id" class="timeline-item">
              <span class="timeline-dot" :class="`dot--${typeColor[activity.activityType]}`" aria-hidden="true"/>
              <div class="flex flex-wrap align-items-center gap-2">
                <span class="text-xs text-600">{{ formatDateTime(activity.performedAt) }}</span>
                <span class="type-chip" :class="`chip--${typeColor[activity.activityType]}`">
                  {{ $t(`monitoring.activity-types.${activity.activityType}`) }}
                </span>
              </div>
              <p class="mt-1 mb-0">{{ activity.description }}</p>
            </li>
          </ol>
          <pv-paginator v-if="filteredNotes.length > PAGE_SIZE" v-model:first="first" :rows="PAGE_SIZE"
                        :total-records="filteredNotes.length" :aria-label="$t('monitoring.notes.pages')"/>
        </article>
      </div>

      <div class="col-12 xl:col-4 flex flex-column gap-3">
        <article class="vt-card" aria-labelledby="today-title">
          <h3 id="today-title" class="text-lg mb-3">{{ $t('monitoring.notes.today-summary') }}</h3>
          <dl class="summary-list">
            <div v-if="featureFlags.monitoringExtended"><dt>{{ $t('monitoring.notes.notes-today') }}</dt><dd>{{ notesToday }}</dd></div>
            <div v-if="featureFlags.monitoringExtended"><dt>{{ $t('monitoring.notes.medications') }}</dt><dd>{{ dosesGiven }} / {{ monitoringStore.todayDoses.length }}</dd></div>
            <div>
              <dt>{{ $t('monitoring.report.condition') }}</dt>
              <dd>{{ monitoringStore.latestDailyReport ? $t(`monitoring.conditions.${monitoringStore.latestDailyReport.generalCondition}`) : '—' }}</dd>
            </div>
            <div>
              <dt>{{ $t('monitoring.report.mood') }}</dt>
              <dd>{{ monitoringStore.latestDailyReport ? $t(`monitoring.moods.${monitoringStore.latestDailyReport.mood}`) : '—' }}</dd>
            </div>
          </dl>
          <pv-button v-if="iamStore.isCaregiver" :label="$t('monitoring.report.title')" icon="pi pi-clipboard"
                     outlined class="w-full mt-3" @click="reportVisible = true"/>
        </article>
        <aside v-if="featureFlags.monitoringExtended" class="tip-card" aria-labelledby="tip-title">
          <h3 id="tip-title" class="text-base text-primary">{{ $t('monitoring.notes.tip-title') }}</h3>
          <p class="m-0 mt-2 text-sm">{{ $t('monitoring.notes.tip-text') }}</p>
        </aside>
      </div>
    </div>

    <daily-report-dialog v-model:visible="reportVisible" :older-adult-id="profilesStore.selectedOlderAdult?.id ?? null"
                         :user-id="iamStore.currentUserId"/>
  </section>
</template>

<style scoped>
.timeline { list-style: none; padding: 0 0 0 1.25rem; margin: 0; border-left: 2px solid var(--vt-border); }
.timeline-item { position: relative; padding: 0 0 1.25rem 0.75rem; }
.timeline-dot { position: absolute; left: -1.95rem; top: 0.25rem; width: 0.75rem; height: 0.75rem; border-radius: 50%; }
.type-chip { font-size: 0.7rem; font-weight: 600; padding: 0.15rem 0.55rem; border-radius: 999px; }
.dot--teal { background: var(--vt-primary); } .chip--teal { background: var(--vt-mint); color: var(--vt-primary-dark); }
.dot--teal-strong { background: var(--vt-primary-dark); } .chip--teal-strong { background: var(--vt-primary); color: #fff; }
.dot--mint { background: var(--vt-secondary); } .chip--mint { background: var(--vt-mint-strong); color: var(--vt-primary-dark); }
.dot--amber { background: var(--vt-warn-strong); } .chip--amber { background: var(--vt-warn-soft); color: var(--vt-warn); }
.summary-list { margin: 0; display: flex; flex-direction: column; gap: 0.5rem; }
.summary-list div { display: flex; justify-content: space-between; background: var(--vt-background); border-radius: 10px; padding: 0.6rem 0.8rem; }
.summary-list dt { color: var(--vt-text-secondary); font-size: 0.875rem; }
.summary-list dd { margin: 0; font-weight: 600; }
.tip-card { background: var(--vt-mint); border-radius: var(--vt-radius); padding: 1rem 1.25rem; }
</style>
