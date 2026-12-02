/**
 * Medical appointment aggregate root (US16, US17).
 *
 * @class MedicalAppointment
 */
export class MedicalAppointment {
    /**
     * @param {Object} params - Entity attributes.
     * @param {?number} [params.id=null] - Appointment identifier.
     * @param {?number} [params.olderAdultId=null] - Older adult.
     * @param {string} [params.specialty=''] - Medical specialty.
     * @param {string} [params.doctorName=''] - Doctor name.
     * @param {string} [params.location=''] - Clinic or hospital.
     * @param {?string} [params.scheduledAt=null] - Date and time.
     * @param {string} [params.status='Scheduled'] - Scheduled, Completed or Cancelled.
     * @param {string} [params.result=''] - What the doctor said.
     * @param {string} [params.observations=''] - Indications after the visit.
     */
    constructor({id = null, olderAdultId = null, specialty = '', doctorName = '', location = '', scheduledAt = null,
                    status = 'Scheduled', result = '', observations = ''}) {
        this.id = id;
        this.olderAdultId = olderAdultId;
        this.specialty = specialty;
        this.doctorName = doctorName;
        this.location = location;
        this.scheduledAt = scheduledAt;
        this.status = status;
        this.result = result;
        this.observations = observations;
    }

    /** @returns {boolean} True when the appointment is still ahead. */
    isUpcoming() {
        return this.status === 'Scheduled' && new Date(this.scheduledAt) >= new Date();
    }

    /**
     * Checks every field and returns the i18n key of the error of each invalid one.
     * The date must be a real instant (a Date or an ISO string), not only "not null".
     * @returns {{specialty?: string, scheduledAt?: string}} Errors by field; empty when valid.
     */
    validate() {
        const errors = {};
        if (this.specialty.trim() === '') errors.specialty = 'iam.validation.required';
        if (this.scheduledAt === null || this.scheduledAt === '' || isNaN(new Date(this.scheduledAt).getTime())) {
            errors.scheduledAt = 'iam.validation.required';
        }
        return errors;
    }

    /** @returns {boolean} True when the appointment has the required data. */
    isValid() {
        return Object.keys(this.validate()).length === 0;
    }

    /**
     * Saves the result after the visit (US17).
     * @param {string} result - What the doctor said.
     * @param {string} observations - Indications to follow.
     */
    complete(result, observations) {
        this.result = result;
        this.observations = observations;
        this.status = 'Completed';
    }
}
