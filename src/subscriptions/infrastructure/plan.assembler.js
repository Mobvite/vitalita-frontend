import {Plan} from "../domain/model/plan.entity.js";

/**
 * Maps plan resources into domain entities, field by field.
 *
 * @class PlanAssembler
 */
export class PlanAssembler {
    /**
     * @param {Object} resource - Plan resource.
     * @returns {Plan} Plan entity.
     */
    static toEntityFromResource(resource) {
        return new Plan({
            id: resource.id,
            name: resource.name,
            type: resource.type,
            price: resource.price,
            billingPeriod: resource.billingPeriod,
            maxOlderAdults: resource.maxOlderAdults,
            maxFamilyMembers: resource.maxFamilyMembers,
            maxStorageMb: resource.maxStorageMb,
            pdfExport: resource.pdfExport,
            emailReminders: resource.emailReminders,
            active: resource.active
        });
    }

    /**
     * @param {import('axios').AxiosResponse} response - HTTP response with plan resources.
     * @returns {Plan[]} Plan entities.
     */
    static toEntitiesFromResponse(response) {
        if (response.status !== 200 || !Array.isArray(response.data)) {
            console.error(`${response.status}, ${response.statusText}`);
            return [];
        }
        return response.data.map(resource => this.toEntityFromResource(resource));
    }
}
