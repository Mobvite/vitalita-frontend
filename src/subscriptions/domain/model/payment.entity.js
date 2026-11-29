/**
 * Payment entity. It belongs to a subscription and records one transaction.
 *
 * @class Payment
 */
export class Payment {
    /**
     * @param {Object} params - Entity attributes.
     * @param {?number} [params.id=null] - Payment identifier.
     * @param {?number} [params.subscriptionId=null] - Subscription paid.
     * @param {number} [params.amount=0] - Amount in soles.
     * @param {string} [params.paymentMethod='CreditCard'] - One of the PaymentMethod values.
     * @param {string} [params.transactionId=null] - Charge identifier. Null when there was no charge.
     * @param {string} [params.status='Rejected'] - Approved or Rejected.
     * @param {?string} [params.paidAt=null] - Date of the payment.
     */
    constructor({id = null, subscriptionId = null, amount = 0, paymentMethod = 'CreditCard', transactionId = null,
                    status = 'Rejected', paidAt = null}) {
        this.id = id;
        this.subscriptionId = subscriptionId;
        this.amount = amount;
        this.paymentMethod = paymentMethod;
        this.transactionId = transactionId;
        this.status = status;
        this.paidAt = paidAt;
    }

    /** @returns {boolean} True when the money was received. */
    isApproved() {
        return this.status === 'Approved';
    }
}
