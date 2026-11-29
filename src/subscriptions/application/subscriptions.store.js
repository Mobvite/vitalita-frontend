import {defineStore} from "pinia";
import {computed, ref} from "vue";
import {SubscriptionsApi} from "../infrastructure/subscription-api.js";
import {PlanAssembler} from "../infrastructure/plan.assembler.js";
import {SubscriptionAssembler} from "../infrastructure/subscription.assembler.js";
import {PaymentAssembler} from "../infrastructure/payment.assembler.js";
import {PaymentGateway} from "../infrastructure/payment-gateway.js";
import {Plan} from "../domain/model/plan.entity.js";

const subscriptionsApi = new SubscriptionsApi();

/**
 * Chooses the i18n key for a failed checkout.
 * @param {{status?: number}} error - Error of the API client.
 * @param {boolean} charging - True when the failed request was the payment.
 * @returns {string} i18n key.
 */
function checkoutErrorKey(error, charging) {
    if (error.status === 403) return 'subscriptions.errors.forbidden';
    if (!charging) {
        return [404, 409].includes(error.status) ? 'subscriptions.errors.plan-unavailable' : 'subscriptions.errors.subscribe';
    }
    if (error.status === 400) return 'subscriptions.errors.invalid-payment';
    if (error.status === 409) return 'subscriptions.errors.not-payable';
    if (error.status === 502) return 'subscriptions.errors.gateway-unavailable';
    // Without a clear answer the charge may have been made.
    return 'subscriptions.errors.unconfirmed';
}

/**
 * Application store for the Subscriptions and Payment Management context.
 * Errors are saved as i18n keys; errorDetail keeps the text of the API or of
 * Culqi, which is shown as it is.
 *
 * Other contexts must only use canManageAnotherOlderAdult,
 * canInviteAnotherFamilyMember and canExportPdf. They work as the Plan
 * Entitlement Contract: they answer yes or no without showing how billing works.
 */
const useSubscriptionsStore = defineStore('subscriptions', () => {
    const plans = ref([]);
    const subscriptions = ref([]);
    const payments = ref([]);
    const plansLoaded = ref(false);
    const subscriptionLoaded = ref(false);
    const errors = ref([]);
    const errorDetail = ref('');
    const isProcessing = ref(false);
    /** User of the loaded data. It avoids mixing data after a new sign-in. */
    let loadedForUserId = null;

    /** The latest subscription with status Active, or null. */
    const currentSubscription = computed(() => subscriptions.value
        .filter(subscription => subscription.status === 'Active')
        .sort((a, b) => a.id - b.id)
        .at(-1) ?? null);

    /** Plan in use. Without an active subscription the free plan applies. */
    const currentPlan = computed(() => {
        const subscription = currentSubscription.value;
        const active = subscription?.isActive() ? plans.value.find(plan => plan.id === subscription.planId) : null;
        return active ?? plans.value.find(plan => !plan.isPaid()) ?? Plan.freemium();
    });

    function clearErrors() {
        errors.value = [];
        errorDetail.value = '';
    }

    /**
     * @param {string} key - i18n key.
     * @param {string} [detail=''] - Text of the API or of the gateway.
     */
    function addError(key, detail = '') {
        if (!errors.value.includes(key)) errors.value.push(key);
        if (detail) errorDetail.value = detail;
    }

    async function loadPlans() {
        plans.value = PlanAssembler.toEntitiesFromResponse(await subscriptionsApi.getPlans());
        plansLoaded.value = true;
    }

    /** @param {number} userId - Signed-in user. */
    async function loadSubscriptions(userId) {
        if (loadedForUserId !== userId) {
            subscriptions.value = [];
            payments.value = [];
            subscriptionLoaded.value = false;
            loadedForUserId = userId;
        }
        if (!plansLoaded.value) await loadPlans();
        const loaded = SubscriptionAssembler.toEntitiesFromResponse(await subscriptionsApi.getSubscriptionsByUserId(userId));
        // A plan that is not sold anymore is not in the list, but its limits still apply.
        const missingPlanIds = new Set(loaded
            .filter(item => item.status === 'Active' && !plans.value.some(plan => plan.id === item.planId))
            .map(item => item.planId));
        for (const planId of missingPlanIds) {
            plans.value.push(PlanAssembler.toEntityFromResource((await subscriptionsApi.getPlanById(planId)).data));
        }
        subscriptions.value = loaded;
        subscriptionLoaded.value = true;
    }

    async function loadPayments() {
        const ids = subscriptions.value.map(subscription => subscription.id);
        payments.value = ids.length > 0
            ? PaymentAssembler.toEntitiesFromResponse(await subscriptionsApi.getPaymentsBySubscriptionIds(ids))
            : [];
    }

    /**
     * Loads again after a change. A failure here never hides the result of the change.
     * @param {number} userId - Signed-in user.
     */
    async function reload(userId) {
        try {
            await loadSubscriptions(userId);
            await loadPayments();
        } catch (error) {
            console.error(error);
            addError('subscriptions.errors.load');
        }
    }

    /** Loads the active plans. */
    async function fetchPlans() {
        clearErrors();
        try {
            await loadPlans();
        } catch (error) {
            console.error(error);
            addError('subscriptions.errors.load');
        }
    }

    /**
     * Loads the subscriptions of the user and the plans.
     * @param {number} userId - Signed-in user.
     */
    async function fetchCurrentSubscription(userId) {
        if (!userId) return;
        clearErrors();
        try {
            await loadSubscriptions(userId);
        } catch (error) {
            console.error(error);
            addError('subscriptions.errors.load');
        }
    }

    /** Loads the payments of every subscription of the user (US38). */
    async function fetchPayments() {
        try {
            await loadPayments();
        } catch (error) {
            console.error(error);
            addError('subscriptions.errors.load');
        }
    }

    /**
     * Plan Entitlement Contract: can the caregiver add one more older adult?
     * @param {number} currentCount - Older adults already managed.
     * @returns {boolean} True when the plan allows it.
     */
    function canManageAnotherOlderAdult(currentCount) {
        return currentPlan.value.allowsAnotherOlderAdult(currentCount);
    }

    /**
     * Plan Entitlement Contract: can the caregiver invite one more family member?
     * @param {number} currentCount - Family members of the older adult.
     * @returns {boolean} True when the plan allows it.
     */
    function canInviteAnotherFamilyMember(currentCount) {
        return currentPlan.value.allowsAnotherFamilyMember(currentCount);
    }

    /**
     * Plan Entitlement Contract: can the summary be exported to PDF (US37)?
     * @returns {boolean} True when the plan includes PDF export.
     */
    function canExportPdf() {
        return currentPlan.value.pdfExport;
    }

    /**
     * Checks if the caregiver can move to a plan without breaking its limits (US28, scenario 2).
     * @param {Plan} plan - Target plan.
     * @param {number} olderAdultsCount - Older adults managed today.
     * @returns {boolean} True when the older adults fit in the new plan.
     */
    function canChangeTo(plan, olderAdultsCount) {
        return olderAdultsCount <= plan.maxOlderAdults;
    }

    /**
     * Returns the Pending subscription of the plan, so a retry does not create another one.
     * @param {number} userId - Signed-in user.
     * @param {Plan} plan - Chosen paid plan.
     * @returns {Promise<import('../domain/model/subscription.entity.js').Subscription>} Subscription to pay.
     */
    async function findOrCreatePending(userId, plan) {
        await loadSubscriptions(userId);
        const pending = subscriptions.value.find(item => item.isPending() && item.planId === plan.id);
        if (pending) return pending;
        const response = await subscriptionsApi.createSubscription(SubscriptionAssembler.toCreateResource(plan.id));
        const created = SubscriptionAssembler.toEntityFromResource(response.data);
        subscriptions.value.push(created);
        return created;
    }

    /**
     * Subscribes to a plan (US29). The free plan is active at once. A paid plan stays
     * Pending until the API approves the payment of the gateway token; the API then
     * cancels the previous subscription, so the frontend never does it.
     * @param {Object} params - Checkout data.
     * @param {number} params.userId - Signed-in user.
     * @param {Plan} params.plan - Chosen plan.
     * @param {Object} [params.gatewayData] - Data for the gateway (card, Yape code or Culqi info).
     * @returns {Promise<'approved'|'rejected'|'error'>} Result of the checkout.
     */
    async function subscribe({userId, plan, gatewayData}) {
        clearErrors();
        isProcessing.value = true;
        let charging = false;
        try {
            if (!plan.isPaid()) {
                await subscriptionsApi.createSubscription(SubscriptionAssembler.toCreateResource(plan.id));
                await reload(userId);
                return 'approved';
            }
            const subscription = await findOrCreatePending(userId, plan);

            // The gateway may stay open for a long time, or be closed without any answer.
            isProcessing.value = false;
            const result = PaymentGateway.isCulqiConfigured()
                ? await PaymentGateway.payWithCulqi({amountInCents: plan.priceInCents, ...gatewayData})
                : await PaymentGateway.payWithSimulator(gatewayData);
            if (!result.token) {
                addError('subscriptions.errors.gateway', result.message);
                return 'error';
            }

            isProcessing.value = true;
            charging = true;
            await subscriptionsApi.createPayment(PaymentAssembler.toCreateResource(
                {subscriptionId: subscription.id, paymentMethod: result.paymentMethod, token: result.token}));
            await reload(userId);
            return 'approved';
        } catch (error) {
            console.error(error);
            if (charging && error.status === 402) {
                addError('subscriptions.errors.rejected', error.message);
                const rejected = error.problem?.payment;
                if (rejected) payments.value.unshift(PaymentAssembler.toEntityFromResource(rejected));
                return 'rejected';
            }
            // The API sends a localized explanation for these answers.
            const detail = [400, 403, 404, 409].includes(error.status) ? error.message : '';
            // The data may be outdated, or the charge may have reached the API.
            if (charging) await reload(userId);
            addError(checkoutErrorKey(error, charging), detail);
            return 'error';
        } finally {
            isProcessing.value = false;
        }
    }

    return {
        plans, currentSubscription, currentPlan, plansLoaded, subscriptionLoaded, errors, errorDetail, subscriptions,
        payments, isProcessing, fetchPlans, fetchCurrentSubscription, fetchPayments, canManageAnotherOlderAdult,
        canInviteAnotherFamilyMember, canExportPdf, canChangeTo, subscribe
    };
});

export default useSubscriptionsStore;
