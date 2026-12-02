/** A wall-clock time HH:mm from 00:00 to 23:59 (same rule as the API). */
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

/**
 * Medication aggregate root. It keeps the prescription and its schedule.
 *
 * @class Medication
 */
export class Medication {
    /**
     * @param {Object} params - Entity attributes.
     * @param {?number} [params.id=null] - Medication identifier.
     * @param {?number} [params.olderAdultId=null] - Older adult.
     * @param {string} [params.name=''] - Medication name.
     * @param {string} [params.dosage=''] - Dose, for example 50 mg.
     * @param {string} [params.frequency=''] - How often it is taken.
     * @param {string[]} [params.scheduleTimes=[]] - Hours in H:mm or HH:mm format; they are kept as HH:mm.
     * @param {string} [params.instructions=''] - Extra instructions.
     * @param {boolean} [params.active=true] - True while the treatment continues.
     */
    constructor({id = null, olderAdultId = null, name = '', dosage = '', frequency = '', scheduleTimes = [],
                    instructions = '', active = true}) {
        this.id = id;
        this.olderAdultId = olderAdultId;
        this.name = name;
        this.dosage = dosage;
        this.frequency = frequency;
        this.scheduleTimes = [...new Set(scheduleTimes.map(Medication.normalizeTime))].sort();
        this.instructions = instructions;
        this.active = active;
    }

    /**
     * Writes an hour as HH:mm, so "8:00" and " 8:05 " become "08:00" and "08:05".
     * A value that is not an hour is returned trimmed, so the validation can reject it.
     * @param {string} time - Hour typed by the user.
     * @returns {string} Hour in HH:mm format.
     */
    static normalizeTime(time) {
        const text = String(time ?? '').trim();
        const match = /^(\d{1,2}):(\d{2})$/.exec(text);
        return match ? `${match[1].padStart(2, '0')}:${match[2]}` : text;
    }

    /**
     * Checks every field and returns the i18n key of the error of each invalid one.
     * @returns {{name?: string, dosage?: string, scheduleTimes?: string}} Errors by field; empty when valid.
     */
    validate() {
        const errors = {};
        if (this.name.trim() === '') errors.name = 'iam.validation.required';
        if (this.dosage.trim() === '') errors.dosage = 'iam.validation.required';
        if (this.scheduleTimes.length === 0) errors.scheduleTimes = 'monitoring.validation.times-required';
        else if (!this.scheduleTimes.every(time => TIME_PATTERN.test(time))) errors.scheduleTimes = 'monitoring.validation.time-format';
        return errors;
    }

    /** @returns {boolean} True when the medication has the required data. */
    isValid() {
        return Object.keys(this.validate()).length === 0;
    }
}
