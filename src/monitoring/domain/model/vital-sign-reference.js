import {VitalSignType} from "./vital-sign-type.js";

/**
 * Reference ranges shown next to each vital sign while it is typed, so the caregiver sees
 * at a glance if a value is usual (normal), deserves attention (attention) or is far from
 * the usual values (alert). They are orientation for an older adult, not a diagnosis, and
 * they never block saving: the accepted format is checked by VitalSignRules.
 * @readonly
 */
export const VitalSignLevel = Object.freeze({NORMAL: 'normal', ATTENTION: 'attention', ALERT: 'alert'});

/**
 * normal: [min, max] of the usual values; attention: [min, max] outside of which a value is an alert.
 * BloodPressureDiastolic is the second value of BloodPressure.
 */
export const VitalSignReference = Object.freeze({
    [VitalSignType.HEART_RATE]: {normal: [60, 100], attention: [50, 120], unit: 'bpm'},
    [VitalSignType.BLOOD_PRESSURE]: {normal: [90, 129], attention: [80, 159], unit: 'mmHg'},
    BloodPressureDiastolic: {normal: [60, 84], attention: [50, 99], unit: 'mmHg'},
    [VitalSignType.TEMPERATURE]: {normal: [36, 37.4], attention: [35, 38], unit: '°C'},
    [VitalSignType.OXYGEN_SATURATION]: {normal: [95, 100], attention: [90, 100], unit: '%'},
    [VitalSignType.GLUCOSE]: {normal: [70, 140], attention: [60, 199], unit: 'mg/dL'}
});

/**
 * @param {string} key - A VitalSignType value, or BloodPressureDiastolic.
 * @param {?number} value - Typed value.
 * @returns {?string} A VitalSignLevel value, or null when there is no value yet.
 */
export function levelOf(key, value) {
    const reference = VitalSignReference[key];
    if (!reference || typeof value !== 'number' || isNaN(value)) return null;
    const [normalMin, normalMax] = reference.normal;
    const [attentionMin, attentionMax] = reference.attention;
    if (value >= normalMin && value <= normalMax) return VitalSignLevel.NORMAL;
    if (value >= attentionMin && value <= attentionMax) return VitalSignLevel.ATTENTION;
    return VitalSignLevel.ALERT;
}
