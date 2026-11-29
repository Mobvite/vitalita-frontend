import {Subscription} from "../domain/model/subscription.entity.js";

/**
 * Maps subscription resources into domain entities, field by field.
 *
 * @class SubscriptionAssembler
 */
export class SubscriptionAssembler {
    /**
     * @param {Object} resource - Subscription resource.
     * @returns {Subscription} Subscription entity.
     */
    static toEntityFromResource(resource) {
        return new Subscription({
            id: resource.id,
            userId: resource.userId,
            planId: resource.planId,
            startDate: resource.startDate,
            endDate: resource.endDate,
            status: resource.status
        });
    }

    /**
     * @param {import('axios').AxiosResponse} response - HTTP response with subscription resources.
     * @returns {Subscription[]} Subscription entities.
     */
    static toEntitiesFromResponse(response) {
        if (response.status !== 200 || !Array.isArray(response.data)) {
            console.error(`${response.status}, ${response.statusText}`);
            return [];
        }
        return response.data.map(resource => this.toEntityFromResource(resource));
    }

    /**
     * The API sets the owner, the status and the dates.
     * @param {number} planId - Chosen plan.
     * @returns {{planId: number}} Body of POST /subscriptions.
     */
    static toCreateResource(planId) {
        return {planId};
    }
}
