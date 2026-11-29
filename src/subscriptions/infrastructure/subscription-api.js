import {BaseApi} from "../../shared/infrastructure/base-api.js";
import {BaseEndpoint} from "../../shared/infrastructure/base-endpoint.js";

const plansEndpointPath = import.meta.env.VITE_PLANS_ENDPOINT_PATH;
const subscriptionsEndpointPath = import.meta.env.VITE_SUBSCRIPTIONS_ENDPOINT_PATH;
const paymentsEndpointPath = import.meta.env.VITE_PAYMENTS_ENDPOINT_PATH;

/**
 * Infrastructure gateway for the Subscriptions and Payment Management context.
 *
 * @class SubscriptionsApi
 * @extends BaseApi
 */
export class SubscriptionsApi extends BaseApi {
    #plansEndpoint;
    #subscriptionsEndpoint;
    #paymentsEndpoint;

    constructor() {
        super();
        this.#plansEndpoint = new BaseEndpoint(this, plansEndpointPath);
        this.#subscriptionsEndpoint = new BaseEndpoint(this, subscriptionsEndpointPath);
        this.#paymentsEndpoint = new BaseEndpoint(this, paymentsEndpointPath);
    }

    /** @returns {Promise<import('axios').AxiosResponse>} Active plans. This endpoint is public. */
    getPlans() {
        return this.#plansEndpoint.getAll({active: true});
    }

    /**
     * @param {number} id - Plan identifier, also of a plan that is not sold anymore.
     * @returns {Promise<import('axios').AxiosResponse>} One plan.
     */
    getPlanById(id) {
        return this.#plansEndpoint.getById(id);
    }

    /**
     * @param {number} userId - Signed-in user.
     * @returns {Promise<import('axios').AxiosResponse>} Subscriptions of the user.
     */
    getSubscriptionsByUserId(userId) {
        return this.#subscriptionsEndpoint.getAll({userId});
    }

    /**
     * @param {{planId: number}} resource - Chosen plan. A paid plan starts as Pending.
     * @returns {Promise<import('axios').AxiosResponse>} Created subscription.
     */
    createSubscription(resource) {
        return this.#subscriptionsEndpoint.create(resource);
    }

    /**
     * @param {number[]} ids - Subscription identifiers.
     * @returns {Promise<import('axios').AxiosResponse>} Payments, the most recent first.
     */
    getPaymentsBySubscriptionIds(ids) {
        return this.#paymentsEndpoint.getAll(new URLSearchParams(ids.map(id => ['subscriptionId', String(id)])));
    }

    /**
     * @param {{subscriptionId: number, paymentMethod: string, token: string}} resource - Payment with the gateway token.
     * @returns {Promise<import('axios').AxiosResponse>} Approved payment.
     */
    createPayment(resource) {
        return this.#paymentsEndpoint.create(resource);
    }
}
