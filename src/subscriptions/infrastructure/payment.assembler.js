import {Payment} from "../domain/model/payment.entity.js";

/**
 * Maps payment resources into domain entities, field by field.
 *
 * @class PaymentAssembler
 */
export class PaymentAssembler {
    /**
     * @param {Object} resource - Payment resource.
     * @returns {Payment} Payment entity.
     */
    static toEntityFromResource(resource) {
        return new Payment({
            id: resource.id,
            subscriptionId: resource.subscriptionId,
            amount: resource.amount,
            paymentMethod: resource.paymentMethod,
            transactionId: resource.transactionId,
            status: resource.status,
            paidAt: resource.paidAt
        });
    }

    /**
     * @param {import('axios').AxiosResponse} response - HTTP response with payment resources.
     * @returns {Payment[]} Payment entities.
     */
    static toEntitiesFromResponse(response) {
        if (response.status !== 200 || !Array.isArray(response.data)) {
            console.error(`${response.status}, ${response.statusText}`);
            return [];
        }
        return response.data.map(resource => this.toEntityFromResource(resource));
    }

    /**
     * The API takes the amount from the plan and decides the status.
     * @param {Object} params - Payment data.
     * @param {number} params.subscriptionId - Subscription to pay.
     * @param {string} params.paymentMethod - CreditCard or Yape.
     * @param {string} params.token - Token of the gateway.
     * @returns {{subscriptionId: number, paymentMethod: string, token: string}} Body of POST /payments.
     */
    static toCreateResource({subscriptionId, paymentMethod, token}) {
        return {subscriptionId, paymentMethod, token};
    }
}
