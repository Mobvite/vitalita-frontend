/** Country code of Peru, added to the 9-digit mobile numbers. */
const PERU_CODE = '51';

/**
 * Links to call or message a phone number.
 */
export class PhoneLinks {
    /**
     * Keeps the digits of a number and adds 51 to the 9-digit Peruvian numbers.
     * @param {string} phoneNumber - Number as typed (with spaces, dashes or +).
     * @returns {string} Digits with the country code, or '' when there are none.
     */
    static international(phoneNumber) {
        const digits = String(phoneNumber ?? '').replace(/\D/g, '');
        if (!digits) return '';
        return digits.length === 9 ? `${PERU_CODE}${digits}` : digits;
    }

    /**
     * @param {string} phoneNumber - Number as typed.
     * @returns {string|null} tel:+51XXXXXXXXX, or null without a number.
     */
    static call(phoneNumber) {
        const number = PhoneLinks.international(phoneNumber);
        return number ? `tel:+${number}` : null;
    }

    /**
     * @param {string} phoneNumber - Number as typed.
     * @returns {string|null} https://wa.me/51XXXXXXXXX, or null without a number.
     */
    static whatsApp(phoneNumber) {
        const number = PhoneLinks.international(phoneNumber);
        return number ? `https://wa.me/${number}` : null;
    }
}
