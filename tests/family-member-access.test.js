import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {createPinia, setActivePinia} from 'pinia';
import {saveSession} from '../src/iam/application/session-storage.js';
import {fakeAccount, fakeToken, startFakeVitalitaApi, useMemoryLocalStorage} from './support/fake-vitalita-api.js';

const access = {id: 31, olderAdultId: 5, familyMemberId: 9, invitedEmail: 'family@example.test',
    invitationCode: 'VITA-ABCD2345', relationship: 'Son', status: 'Active'};

/** Like the Vitalita API, a family member cannot read the accesses of others or a caregiver plan. */
function handle(request) {
    const url = new URL(request.path, 'http://fake');
    const path = url.pathname.replace('/api/v1', '');
    if (path === '/family-member-profiles') return {status: 200, body: [{id: 9, userId: fakeAccount.id,
        firstName: 'Luis', lastName: 'Demo', phoneNumber: ''}]};
    if (path === '/family-access') {
        return url.searchParams.get('familyMemberId') === '9' ? {status: 200, body: [access]} : {status: 403, body: {}};
    }
    if (path === '/older-adults') return {status: 200, body: [{id: 5, caregiverId: 2, firstName: 'Rosa', lastName: 'Demo',
        birthDate: '1948-03-09', allergies: [], chronicConditions: [], status: 'Active',
        emergencyContact: {name: '', phoneNumber: '', relationship: ''}}]};
    if (path === '/caregiver-profiles/2') return {status: 200, body: {id: 2, userId: 50, firstName: 'Ana', lastName: 'Quispe'}};
    if (path === '/subscriptions') return {status: 403, body: {}};
    return {status: 200, body: []};
}

test('a family member only requests what the API lets them read', async t => {
    useMemoryLocalStorage();
    t.after(() => delete globalThis.localStorage);
    const api = await startFakeVitalitaApi({handle});
    t.after(() => api.close());
    process.env.VITE_VITALITA_API_URL = api.url;
    t.after(() => delete process.env.VITE_VITALITA_API_URL);
    const vite = await createServer({server: {middlewareMode: true}, appType: 'custom', logLevel: 'silent'});
    t.after(() => vite.close());
    await vite.ssrLoadModule('/src/iam/application/iam.store.js');
    const useProfilesStore = (await vite.ssrLoadModule('/src/profiles/application/profiles.store.js')).default;
    const useAssetStore = (await vite.ssrLoadModule('/src/asset-management/application/asset-management.store.js')).default;
    const token = fakeToken(Date.now() + 10 * 60 * 1000);
    api.validTokens.add(token);
    saveSession({id: fakeAccount.id, email: fakeAccount.email, role: 'FamilyMember', status: 'Active'}, token);
    setActivePinia(createPinia());
    const profiles = useProfilesStore();

    await profiles.initialize(fakeAccount.id, false);
    await profiles.fetchFamilyAccesses(5);
    assert.deepEqual(profiles.errors, []);
    assert.deepEqual(profiles.familyAccesses.map(item => item.id), [31]);
    assert.equal(profiles.getFamilyMemberName(9), 'Luis Demo');

    await useAssetStore().prepareEmergencyData(fakeAccount.id, false);
    assert.equal(profiles.responsibleCaregiver.firstName, 'Ana');
    const requested = prefix => api.requests.filter(request => request.path.startsWith(`/api/v1${prefix}`));
    assert.equal(requested('/family-access?olderAdultId').length, 0);
    assert.equal(requested('/subscriptions').length, 0);
});
