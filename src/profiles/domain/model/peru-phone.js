/** Prefix of Peru shown next to the phone field. */
export const PERU_PREFIX = '+51';

/**
 * Peruvian mobile number of a profile: 9 digits, saved as "+51 XXXXXXXXX".
 */
export class PeruPhone {
    /**
     * Local part of a saved number, without +51, spaces or dashes.
     * @param {string} phoneNumber - Number as saved.
     * @returns {string} Digits typed by the user.
     */
    static localPart(phoneNumber) {
        const digits = String(phoneNumber ?? '').replace(/\D/g, '');
        return digits.length === 11 && digits.startsWith('51') ? digits.slice(2) : digits;
    }

    /**
     * @param {string} localNumber - Digits typed after +51.
     * @returns {?string} i18n key of the error, or null (an empty number is allowed).
     */
    static validate(localNumber) {
        const digits = String(localNumber ?? '').replace(/[\s-]/g, '');
        if (digits === '') return null;
        return /^\d{9}$/.test(digits) ? null : 'profiles.validation.phone';
    }

    /**
     * @param {string} localNumber - Digits typed after +51.
     * @returns {string} "+51 XXXXXXXXX", or '' without a number.
     */
    static toSaved(localNumber) {
        const digits = String(localNumber ?? '').replace(/\D/g, '');
        return digits ? `${PERU_PREFIX} ${digits}` : '';
    }
}
