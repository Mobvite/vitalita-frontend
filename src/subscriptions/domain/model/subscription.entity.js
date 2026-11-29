/**
 * Subscription aggregate root. It links a user with a plan.
 *
 * @class Subscription
 */
export class Subscription {
    /**
     * @param {Object} params - Entity attributes.
     * @param {?number} [params.id=null] - Subscription identifier.
     * @param {?number} [params.userId=null] - Owner user.
     * @param {?number} [params.planId=null] - Contracted plan.
     * @param {?string} [params.startDate=null] - Start date.
     * @param {?string} [params.endDate=null] - End date. Null for the free plan and while Pending.
     * @param {string} [params.status='Active'] - Pending, Active, Cancelled or Expired.
     */
    constructor({id = null, userId = null, planId = null, startDate = null, endDate = null, status = 'Active'}) {
        this.id = id;
        this.userId = userId;
        this.planId = planId;
        this.startDate = startDate;
        this.endDate = endDate;
        this.status = status;
    }

    /**
     * Days until the end date, or null for the free plan.
     * @returns {?number} Remaining days, never negative.
     */
    get remainingDays() {
        if (!this.endDate) return null;
        const days = Math.ceil((new Date(this.endDate) - new Date()) / (24 * 60 * 60 * 1000));
        return Math.max(days, 0);
    }

    /** @returns {string} Effective status: Expired when the end date already passed. */
    get effectiveStatus() {
        return this.status === 'Active' && this.endDate && new Date(this.endDate) <= new Date() ? 'Expired' : this.status;
    }

    /** @returns {boolean} True while the paid plan waits for an approved payment. */
    isPending() {
        return this.status === 'Pending';
    }

    /** @returns {boolean} True when the subscription can be used today. */
    isActive() {
        const notExpired = this.endDate === null || new Date(this.endDate) > new Date();
        return this.status === 'Active' && notExpired;
    }
}
