import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PlanAssembler} from '../src/subscriptions/infrastructure/plan.assembler.js';
import {SubscriptionAssembler} from '../src/subscriptions/infrastructure/subscription.assembler.js';
import {PaymentAssembler} from '../src/subscriptions/infrastructure/payment.assembler.js';

const ok = data => ({status: 200, data});

test('plans are mapped field by field and null family members means unlimited', () => {
    const resource = {id: 4, name: 'Agency', type: 'Agency', price: 59.9, billingPeriod: 'Monthly', maxOlderAdults: 10,
        maxFamilyMembers: null, maxStorageMb: 10240, pdfExport: true, emailReminders: true, active: true};
    const [plan] = PlanAssembler.toEntitiesFromResponse(ok([{...resource, extra: 'ignored'}]));
    assert.deepEqual({...plan}, resource);
    assert.equal(plan.allowsAnotherFamilyMember(500), true);
    assert.equal(plan.priceInCents, 5990);
});

test('a pending subscription has no end date and is not active', () => {
    const resource = {id: 9, userId: 7, planId: 2, startDate: '2026-11-28T15:00:00Z', endDate: null, status: 'Pending'};
    const [subscription] = SubscriptionAssembler.toEntitiesFromResponse(ok([{...resource, extra: 'ignored'}]));
    assert.deepEqual({...subscription}, resource);
    assert.equal(subscription.isPending(), true);
    assert.equal(subscription.isActive(), false);
});

test('a rejected payment can have no transaction', () => {
    const resource = {id: 3, subscriptionId: 9, amount: 19.9, paymentMethod: 'Yape', transactionId: null,
        status: 'Rejected', paidAt: '2026-11-28T15:00:00Z'};
    const [payment] = PaymentAssembler.toEntitiesFromResponse(ok([{...resource, extra: 'ignored'}]));
    assert.deepEqual({...payment}, resource);
    assert.equal(payment.isApproved(), false);
});

test('request bodies never send amount, dates or status', () => {
    assert.deepEqual(SubscriptionAssembler.toCreateResource(2), {planId: 2});
    assert.deepEqual(PaymentAssembler.toCreateResource(
        {subscriptionId: 9, paymentMethod: 'CreditCard', token: 'tkn_test_1', amount: 19.9, status: 'Approved'}),
        {subscriptionId: 9, paymentMethod: 'CreditCard', token: 'tkn_test_1'});
});
