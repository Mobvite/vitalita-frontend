import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createServer} from 'vite';
import {createPinia, setActivePinia} from 'pinia';
import {saveSession} from '../src/iam/application/session-storage.js';
import {readFeatureFlags} from '../src/shared/infrastructure/feature-flags.js';
import {fakeAccount, fakeToken, startFakeVitalitaApi, useMemoryLocalStorage} from './support/fake-vitalita-api.js';

const VARIABLES = ['VITE_FEATURE_MONITORING_EXTENDED', 'VITE_FEATURE_PLANNING', 'VITE_FEATURE_ASSET_MANAGEMENT'];
/** Resources the Vitalita API does not have yet. */
const MISSING = ['medication-administrations', 'medical-appointments', 'medical-exams', 'care-activities',
    'reminders', 'notifications', 'clinical-assets', 'exam-evidences', 'emergency-reports'];

test('a flag is on only when its variable is "true"', () => {
    assert.deepEqual(readFeatureFlags({}), {monitoringExtended: false, planning: false, assetManagement: false});
    assert.deepEqual(readFeatureFlags({VITE_FEATURE_MONITORING_EXTENDED: 'false', VITE_FEATURE_PLANNING: 'true',
        VITE_FEATURE_ASSET_MANAGEMENT: '1'}), {monitoringExtended: false, planning: true, assetManagement: false});
});

test('production turns the flags off and development turns them on', () => {
    for (const [file, value] of [['.env.production', 'false'], ['.env.development', 'true']]) {
        const content = readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
        for (const variable of VARIABLES) assert.match(content, new RegExp(`^${variable}="${value}"$`, 'm'), `${file} ${variable}`);
    }
});

/**
 * Loads the application modules with every flag set to the same value and runs
 * the actions that reach the missing resources.
 * @param {Object} t - Test context.
 * @param {boolean} enabled - Value of the flags.
 * @returns {Promise<{routes: string[], requested: string[]}>} Gated route names and requested missing resources.
 */
async function runWithFlags(t, enabled) {
    useMemoryLocalStorage();
    t.after(() => delete globalThis.localStorage);
    const api = await startFakeVitalitaApi({
        handle: request => request.method === 'GET' ? {status: 200, body: []} : {status: 201, body: {id: 1, ...request.body}}
    });
    t.after(() => api.close());
    process.env.VITE_VITALITA_API_URL = api.url;
    for (const variable of VARIABLES) process.env[variable] = String(enabled);
    t.after(() => [...VARIABLES, 'VITE_VITALITA_API_URL'].forEach(variable => delete process.env[variable]));
    const vite = await createServer({server: {middlewareMode: true}, appType: 'custom', logLevel: 'silent'});
    t.after(() => vite.close());
    const originalError = console.error;
    console.error = () => {};
    t.after(() => { console.error = originalError; });

    const load = path => vite.ssrLoadModule(path);
    await load('/src/iam/application/iam.store.js');
    const useMonitoringStore = (await load('/src/monitoring/application/monitoring.store.js')).default;
    const usePlanningStore = (await load('/src/planning/application/planning.store.js')).default;
    const useAssetStore = (await load('/src/asset-management/application/asset-management.store.js')).default;
    const useSubscriptionsStore = (await load('/src/subscriptions/application/subscriptions.store.js')).default;
    const {Plan} = await load('/src/subscriptions/domain/model/plan.entity.js');
    const {Subscription} = await load('/src/subscriptions/domain/model/subscription.entity.js');
    const {EmergencyReportPdf} = await load('/src/asset-management/infrastructure/emergency-report-pdf.js');
    EmergencyReportPdf.download = () => {};

    const routes = [];
    for (const path of ['/src/monitoring/presentation/monitoring-routes.js', '/src/planning/presentation/planning-routes.js']) {
        routes.push(...(await load(path)).default.map(route => route.name));
    }

    const token = fakeToken(Date.now() + 10 * 60 * 1000);
    api.validTokens.add(token);
    saveSession({id: fakeAccount.id, email: fakeAccount.email, role: 'Caregiver', status: 'Active'}, token);
    setActivePinia(createPinia());

    await useMonitoringStore().fetchForOlderAdult(5);
    const planning = usePlanningStore();
    await planning.fetchReminders(5);
    await planning.syncAutomaticReminders(fakeAccount.id);
    await planning.startNotifications(fakeAccount.id);
    t.after(() => planning.stopNotifications());
    const asset = useAssetStore();
    await asset.fetchEvidences(5, [1]);
    const subscriptions = useSubscriptionsStore();
    subscriptions.plans = [new Plan({id: 2, type: 'Pro', price: 19.9, pdfExport: true})];
    subscriptions.subscriptions = [new Subscription({id: 1, planId: 2, status: 'Active'})];
    assert.equal(await asset.exportEmergencyReport({}, {}, String, fakeAccount.id), true, 'the PDF still downloads');

    const requested = MISSING.filter(resource => api.requests.some(request => request.path.startsWith(`/api/v1/${resource}`)));
    return {routes, requested, all: api.requests.map(request => request.path)};
}

test('with the flags off the missing resources are never requested and their screens have no route', async t => {
    const {routes, requested, all} = await runWithFlags(t, false);
    assert.deepEqual(requested, []);
    assert.deepEqual(routes, ['monitoring-summary', 'monitoring-notes']);
    for (const resource of ['daily-reports', 'vital-signs', 'medications']) {
        assert.ok(all.some(path => path.startsWith(`/api/v1/${resource}`)), `${resource} is still loaded`);
    }
});

test('with the flags on the screens and requests are back', async t => {
    const {routes, requested} = await runWithFlags(t, true);
    assert.deepEqual(routes, ['monitoring-summary', 'monitoring-notes', 'monitoring-exams', 'planning-calendar']);
    // Notifications of family members are only written, the rest are read or saved above.
    assert.deepEqual(requested, MISSING);
});
