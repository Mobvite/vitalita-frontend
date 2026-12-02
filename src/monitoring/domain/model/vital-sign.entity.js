import {VitalSignRules, VitalSignType} from "./vital-sign-type.js";

/**
 * Entity that keeps one vital sign measurement.
 *
 * @class VitalSign
 */
export class VitalSign {
    /**
     * @param {Object} params - Entity attributes.
     * @param {?number} [params.id=null] - Measurement identifier.
     * @param {?number} [params.olderAdultId=null] - Older adult measured.
     * @param {string} [params.type='HeartRate'] - One of the VitalSignType values.
     * @param {?number} [params.value=null] - Main value (systolic for blood pressure).
     * @param {?number} [params.secondaryValue=null] - Diastolic value for blood pressure.
     * @param {string} [params.unit=''] - Unit. It comes from the type when it is empty.
     * @param {?string} [params.measuredAt=null] - Date of the measurement.
     */
    constructor({id = null, olderAdultId = null, type = VitalSignType.HEART_RATE, value = null, secondaryValue = null,
                    unit = '', measuredAt = null}) {
        this.id = id;
        this.olderAdultId = olderAdultId;
        this.type = type;
        this.value = value;
        this.secondaryValue = secondaryValue;
        this.unit = unit || VitalSignRules[type]?.unit || '';
        this.measuredAt = measuredAt ?? new Date().toISOString();
    }

    /** @returns {string} Value ready to show, for example 120/80. */
    get displayValue() {
        return this.type === VitalSignType.BLOOD_PRESSURE ? `${this.value}/${this.secondaryValue}` : `${this.value}`;
    }

    /**
     * Checks each value and returns the error of each invalid one, with the i18n key and its
     * parameters, so the form can show it under the field. For BloodPressure, value is the
     * systolic and secondaryValue the diastolic pressure.
     * @returns {{value?: {key: string, params?: Object}, secondaryValue?: {key: string, params?: Object}}} Errors by field.
     */
    validate() {
        const rules = VitalSignRules[this.type];
        const errors = {};
        if (!rules) return {value: {key: 'iam.validation.required'}};
        const check = (value, min, max) => {
            if (typeof value !== 'number' || isNaN(value)) return {key: 'iam.validation.required'};
            if (value < min || value > max) return {key: 'monitoring.validation.out-of-range', params: {min, max, unit: rules.unit}};
            return null;
        };
        const mainError = check(this.value, rules.min, rules.max);
        if (mainError) errors.value = mainError;
        if (this.type === VitalSignType.BLOOD_PRESSURE) {
            const secondaryError = check(this.secondaryValue, rules.secondaryMin, rules.secondaryMax);
            if (secondaryError) errors.secondaryValue = secondaryError;
            else if (!mainError && this.value <= this.secondaryValue) errors.value = {key: 'monitoring.validation.systolic-greater'};
        }
        return errors;
    }

    /**
     * Checks that the value has a valid format for its type (US14).
     * @returns {boolean} True when the value can be saved.
     */
    hasValidFormat() {
        const rules = VitalSignRules[this.type];
        if (!rules || typeof this.value !== 'number' || isNaN(this.value)) return false;
        const mainIsValid = this.value >= rules.min && this.value <= rules.max;
        if (this.type !== VitalSignType.BLOOD_PRESSURE) return mainIsValid;
        const secondaryIsValid = typeof this.secondaryValue === 'number'
            && this.secondaryValue >= rules.secondaryMin && this.secondaryValue <= rules.secondaryMax;
        return mainIsValid && secondaryIsValid && this.value > this.secondaryValue;
    }
}
