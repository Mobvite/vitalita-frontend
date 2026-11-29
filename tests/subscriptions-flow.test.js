import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {createPinia, setActivePinia} from 'pinia';
import {saveSession} from '../src/iam/application/session-storage.js';
import {fakeAccount, fakeToken, startFakeVitalitaApi, useMemoryLocalStorage} from './support/fake-vitalita-api.js';

const plan = (id, type, price, maxOlderAdults) => ({id, name: type, type, price, billingPeriod: 'Monthly', maxOlderAdults,
    maxFamilyMembers: maxOlderAdults === 1 ? 2 : 5, maxStorageMb: 100, pdfExport: price > 0, emailReminders: price > 0,
    active: true});
const DECLINE_MESSAGE = 'Your card has insufficient funds.';

/**
 * Subscriptions endpoints of the fake API. state.paymentAnswer decides what the gateway does:
 * 'approve', 'decline' or 'unavailable'.
 */
function fakeBackend() {
    const state = {plans: [plan(1, 'Freemium', 0, 1), plan(2, 'Pro', 19.9, 3)], subscriptions: [], payments: [],
        paymentAnswer: 'approve'};
    const json = (status, body) => ({status, body});
    const problem = (status, title, extra = {}) =>
        ({status, body: {title, status, message: title, ...extra}, type: 'application/problem+json'});
    const cancelOthers = current => state.subscriptions
        .filter(item => item !== current && item.status === 'Active')
        .forEach(item => { item.status = 'Cancelled'; });
    const handle = request => {
        const url = new URL(request.path, 'http://fake');
        const path = url.pathname.replace('/api/v1', '');
        if (path === '/plans') return json(200, state.plans);
        if (!request.authorized) return problem(401, 'Unauthorized');
        if (path === '/subscriptions' && request.method === 'GET') return json(200, state.subscriptions);
        if (path === '/subscriptions' && request.method === 'POST') {
            const chosen = state.plans.find(item => item.id === request.body.planId);
            const created = {id: state.subscriptions.length + 1, userId: request.userId, planId: chosen.id,
                startDate: new Date().toISOString(), endDate: null, status: chosen.price > 0 ? 'Pending' : 'Active'};
            state.subscriptions.push(created);
            if (created.status === 'Active') cancelOthers(created);
            return json(201, created);
        }
        if (path === '/payments' && request.method === 'GET') {
            const ids = url.searchParams.getAll('subscriptionId').map(Number);
            return json(200, state.payments.filter(item => ids.includes(item.subscriptionId)).toReversed());
        }
        if (path === '/payments' && request.method === 'POST') {
            if (state.paymentAnswer === 'unavailable') return problem(502, 'Gateway unavailable.');
            const approved = state.paymentAnswer === 'approve';
            const subscription = state.subscriptions.find(item => item.id === request.body.subscriptionId);
            const payment = {id: state.payments.length + 1, subscriptionId: subscription.id, amount: 19.9,
                paymentMethod: request.body.paymentMethod, transactionId: approved ? 'chr_test_1' : null,
                status: approved ? 'Approved' : 'Rejected', paidAt: new Date().toISOString()};
            state.payments.push(payment);
            if (!approved) return problem(402, DECLINE_MESSAGE, {payment});
            Object.assign(subscription, {status: 'Active', endDate: new Date(Date.now() + 30 * 86_400_000).toISOString()});
            cancelOthers(subscription);
            return json(201, payment);
        }
        return undefined;
    };
    return {state, handle};
}

test('subscription checkout against the Vitalita API', async t => {
    useMemoryLocalStorage();
    t.after(() => delete globalThis.localStorage);
    const backend = fakeBackend();
    const api = await startFakeVitalitaApi({handle: backend.handle});
    t.after(() => api.close());
    process.env.VITE_VITALITA_API_URL = api.url;
    t.after(() => delete process.env.VITE_VITALITA_API_URL);
    // Without a public key the simulated gateway creates the tokens.
    process.env.VITE_CULQI_PUBLIC_KEY = '';
    t.after(() => delete process.env.VITE_CULQI_PUBLIC_KEY);
    const vite = await createServer({server: {middlewareMode: true}, appType: 'custom', logLevel: 'silent'});
    t.after(() => vite.close());
    const originalError = console.error;
    console.error = () => {};
    t.after(() => { console.error = originalError; });
    await vite.ssrLoadModule('/src/iam/application/iam.store.js');
    const {default: useSubscriptionsStore} = await vite.ssrLoadModule('/src/subscriptions/application/subscriptions.store.js');

    const token = fakeToken(Date.now() + 10 * 60 * 1000);
    api.validTokens.add(token);
    saveSession({id: fakeAccount.id, email: fakeAccount.email, role: 'Caregiver', status: 'Active'}, token);
    setActivePinia(createPinia());
    const store = useSubscriptionsStore();
    const posts = path => api.requests.filter(request => request.method === 'POST' && request.path === `/api/v1${path}`);
    const card = {paymentMethod: 'CreditCard', cardNumber: '4111 1111 1111 1111'};
    const pay = (planId, gatewayData = card) => store.subscribe(
        {userId: fakeAccount.id, plan: store.plans.find(item => item.id === planId), gatewayData});

    await t.test('without a subscription the free plan of the API applies', async () => {
        await store.fetchCurrentSubscription(fakeAccount.id);
        assert.equal(store.currentSubscription, null);
        assert.equal(store.currentPlan.id, 1);
        assert.equal(store.canManageAnotherOlderAdult(1), false);
    });

    await t.test('the free plan is active at once and sends only the plan', async () => {
        assert.equal(await pay(1), 'approved');
        assert.deepEqual(posts('/subscriptions').at(-1).body, {planId: 1});
        assert.equal(store.currentSubscription.planId, 1);
        assert.equal(posts('/payments').length, 0);
    });

    await t.test('a rejected payment keeps the plan, shows the gateway message and joins the history', async () => {
        backend.state.paymentAnswer = 'decline';
        assert.equal(await pay(2), 'rejected');
        assert.deepEqual(store.errors, ['subscriptions.errors.rejected']);
        assert.equal(store.errorDetail, DECLINE_MESSAGE);
        assert.equal(store.payments[0].status, 'Rejected');
        assert.equal(store.currentPlan.id, 1, 'the previous subscription is not cancelled');
        assert.equal(backend.state.subscriptions[0].status, 'Active');
    });

    await t.test('when Culqi is unavailable the retry reuses the pending subscription', async () => {
        backend.state.paymentAnswer = 'unavailable';
        assert.equal(await pay(2), 'error');
        assert.deepEqual(store.errors, ['subscriptions.errors.gateway-unavailable']);
        assert.equal(store.isProcessing, false);
        assert.equal(posts('/subscriptions').length, 2, 'one free and one pending');
    });

    await t.test('an approved retry activates the pending subscription and raises the limits', async () => {
        backend.state.paymentAnswer = 'approve';
        assert.equal(await pay(2), 'approved');
        assert.deepEqual(store.errors, []);
        assert.equal(store.errorDetail, '');
        assert.equal(posts('/subscriptions').length, 2, 'no new subscription for the retry');
        const body = posts('/payments').at(-1).body;
        assert.deepEqual(Object.keys(body).sort(), ['paymentMethod', 'subscriptionId', 'token']);
        assert.equal(body.subscriptionId, 2);
        assert.match(body.token, /^tkn_/);
        assert.equal(store.currentSubscription.id, 2);
        assert.equal(store.currentPlan.id, 2);
        assert.equal(store.canManageAnotherOlderAdult(1), true);
        assert.deepEqual(store.payments.map(item => item.status), ['Approved', 'Rejected']);
        assert.equal(api.requests.some(request => request.method === 'PUT'), false, 'the API cancels the old plan');
    });

    await t.test('Yape sends an ype_ token', async () => {
        assert.equal(await pay(2, {paymentMethod: 'Yape', yapeCode: '123456'}), 'approved');
        assert.match(posts('/payments').at(-1).body.token, /^ype_/);
    });

    await t.test('another user does not keep the plan of the previous one', async () => {
        backend.state.subscriptions = [];
        await store.fetchCurrentSubscription(99);
        assert.equal(store.currentPlan.id, 1);
        assert.deepEqual(store.payments, []);
    });
});
