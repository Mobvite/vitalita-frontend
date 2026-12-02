import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {createPinia, setActivePinia} from 'pinia';
import {saveSession} from '../src/iam/application/session-storage.js';
import {fakeAccount, fakeToken, startFakeVitalitaApi, useMemoryLocalStorage} from './support/fake-vitalita-api.js';

/**
 * Asset Management endpoints of the fake API with the error codes of the Vitalita API.
 * The first evidence of exam 1 fails with a 500, exam 2 already has the file (409) and a
 * file named rejected.png gets a 415.
 */
function fakeBackend() {
    const state = {evidenceAttempts: 0, nextAssetId: 70};
    const json = (status, body) => ({status, body});
    const problem = (status, title) => ({status, body: {title, status, message: title}, type: 'application/problem+json'});
    const handle = request => {
        if (!request.authorized) return problem(401, 'Unauthorized');
        const path = new URL(request.path, 'http://fake').pathname.replace('/api/v1', '');
        if (path === '/clinical-assets' && request.method === 'POST') {
            if (request.body.fileName === 'rejected.png') return problem(415, 'Unsupported file type.');
            return json(201, {...request.body, id: state.nextAssetId++, uploadedAt: new Date().toISOString(),
                uploadedByUserId: fakeAccount.id});
        }
        if (path === '/exam-evidences' && request.method === 'POST') {
            if (request.body.examId === 2) return problem(409, 'Duplicate evidence.');
            state.evidenceAttempts += 1;
            if (state.evidenceAttempts === 1) return problem(500, 'Unexpected error.');
            return json(201, {...request.body, id: 90});
        }
        return undefined;
    };
    return {handle};
}

test('evidences translate the API errors and reuse the saved asset on retry', async t => {
    useMemoryLocalStorage();
    t.after(() => delete globalThis.localStorage);
    const api = await startFakeVitalitaApi({handle: fakeBackend().handle});
    t.after(() => api.close());
    process.env.VITE_VITALITA_API_URL = api.url;
    t.after(() => delete process.env.VITE_VITALITA_API_URL);
    // The browser uploads the file to Cloudinary: answer it here so nothing leaves the machine.
    const originalFetch = globalThis.fetch;
    const uploads = [];
    globalThis.fetch = async (url, options) => {
        if (String(url).startsWith('https://api.cloudinary.com/')) {
            uploads.push(url);
            return new Response(JSON.stringify({secure_url: `https://res.cloudinary.com/demo/image/upload/v1/file-${uploads.length}.png`}),
                {status: 200, headers: {'Content-Type': 'application/json'}});
        }
        return originalFetch(url, options);
    };
    t.after(() => { globalThis.fetch = originalFetch; });
    const vite = await createServer({server: {middlewareMode: true}, appType: 'custom', logLevel: 'silent'});
    t.after(() => vite.close());
    const originalError = console.error;
    console.error = () => {};
    t.after(() => { console.error = originalError; });

    const token = fakeToken(Date.now() + 10 * 60 * 1000);
    api.validTokens.add(token);
    saveSession({id: fakeAccount.id, email: fakeAccount.email, role: 'Caregiver', status: 'Active'}, token);
    // The IAM store is loaded first, because the API client and the store import each other.
    await vite.ssrLoadModule('/src/iam/application/iam.store.js');
    const {default: useAssetManagementStore} = await vite.ssrLoadModule('/src/asset-management/application/asset-management.store.js');
    setActivePinia(createPinia());
    const store = useAssetManagementStore();
    const assetPosts = () => api.requests.filter(request => request.method === 'POST' && request.path === '/api/v1/clinical-assets');
    const pngFile = name => new File([new Uint8Array([137, 80, 78, 71])], name, {type: 'image/png', lastModified: 1});

    await t.test('a failed evidence keeps the saved asset and a retry only creates the evidence', async () => {
        const file = pngFile('hemogram.png');
        assert.equal(await store.attachEvidence({olderAdultId: 5, examId: 1, file}), false);
        assert.deepEqual(store.errors, ['asset-management.errors.upload']);
        assert.equal(store.clinicalAssets.length, 1, 'the asset saved in the API is listed');
        assert.equal(store.clinicalAssets[0].uploadedByUserId, fakeAccount.id);

        assert.equal(await store.attachEvidence({olderAdultId: 5, examId: 1, file}), true);
        assert.equal(uploads.length, 1, 'the file is not uploaded twice');
        assert.equal(assetPosts().length, 1, 'the asset is not created twice');
        assert.deepEqual(store.evidences.map(evidence => evidence.assetId), [70]);
    });

    await t.test('a file already linked to the exam (409) gets its own message', async () => {
        assert.equal(await store.attachEvidence({olderAdultId: 5, examId: 2, file: pngFile('xray.png')}), false);
        assert.deepEqual(store.errors, ['asset-management.errors.duplicated-evidence']);
    });

    await t.test('a file type the API does not accept (415) gets the file type message', async () => {
        assert.equal(await store.attachEvidence({olderAdultId: 5, examId: 3, file: pngFile('rejected.png')}), false);
        assert.deepEqual(store.errors, ['asset-management.errors.file-type']);
    });
});
