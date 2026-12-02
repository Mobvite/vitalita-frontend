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

/** Side of the usual range a value falls on. */
export const VitalSignDirection = Object.freeze({LOW: 'low', HIGH: 'high'});

const LEVEL_RANK = {[VitalSignLevel.NORMAL]: 0, [VitalSignLevel.ATTENTION]: 1, [VitalSignLevel.ALERT]: 2};

/**
 * @param {string} key - A VitalSignType value, or BloodPressureDiastolic.
 * @param {?number} value - Measured or typed value.
 * @returns {?{level: string, direction: ?string}} Level and side of the usual range (null when normal),
 * or null when there is no value.
 */
export function assessValue(key, value) {
    const level = levelOf(key, value);
    if (!level) return null;
    const [normalMin, normalMax] = VitalSignReference[key].normal;
    const direction = value < normalMin ? VitalSignDirection.LOW : value > normalMax ? VitalSignDirection.HIGH : null;
    return {level, direction};
}

/**
 * Assessment of a saved measurement. Blood pressure takes the worse of the systolic and the diastolic value.
 * @param {{type: string, value: number, secondaryValue?: ?number}} sign - Vital sign.
 * @returns {?{level: string, direction: ?string}} Assessment, or null without a known type or value.
 */
export function assessVitalSign(sign) {
    if (!sign) return null;
    if (sign.type !== 'BloodPressure') return assessValue(sign.type, sign.value);
    const results = [assessValue('BloodPressure', sign.value), assessValue('BloodPressureDiastolic', sign.secondaryValue)]
        .filter(Boolean);
    if (!results.length) return null;
    return results.reduce((worst, item) => LEVEL_RANK[item.level] > LEVEL_RANK[worst.level] ? item : worst);
}

/**
 * Short label key of an assessment: normal, slightly-high/low (attention) or high/low (alert).
 * @param {?{level: string, direction: ?string}} assessment - Result of assessValue.
 * @param {boolean} [detailed=false] - True to tell "slightly" apart from the alert level.
 * @returns {?string} Key under monitoring.vitals.status.
 */
export function statusKeyOf(assessment, detailed = false) {
    if (!assessment) return null;
    if (assessment.level === VitalSignLevel.NORMAL || !assessment.direction) return 'normal';
    if (detailed && assessment.level === VitalSignLevel.ATTENTION) return `slightly-${assessment.direction}`;
    return assessment.direction;
}

/** PrimeVue severity of each level. */
export const LEVEL_SEVERITY = Object.freeze({
    [VitalSignLevel.NORMAL]: 'success', [VitalSignLevel.ATTENTION]: 'warn', [VitalSignLevel.ALERT]: 'danger'
});
