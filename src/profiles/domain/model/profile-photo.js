/** Image types accepted for a profile photo. */
export const PHOTO_CONTENT_TYPES = Object.freeze(['image/jpeg', 'image/png', 'image/webp']);
/** Max size of a profile photo: 2 MB. */
export const PHOTO_MAX_SIZE = 2 * 1024 * 1024;
/** Max length of photoUrl in the Vitalita API. */
export const PHOTO_URL_MAX_LENGTH = 500;

/**
 * Rules of the caregiver profile photo.
 */
export class ProfilePhoto {
    /**
     * @param {{type: string, size: number}} file - Chosen file.
     * @returns {?string} i18n key of the error, or null when the file is valid.
     */
    static validateFile(file) {
        if (!file) return 'iam.validation.required';
        if (!PHOTO_CONTENT_TYPES.includes(file.type)) return 'profiles.photo.invalid-type';
        if (file.size > PHOTO_MAX_SIZE) return 'profiles.photo.too-big';
        return null;
    }

    /**
     * @param {string} url - URL returned by the storage.
     * @returns {boolean} True when the API accepts it (https and at most 500 characters).
     */
    static isValidUrl(url) {
        return typeof url === 'string' && /^https:\/\/\S+$/.test(url) && url.length <= PHOTO_URL_MAX_LENGTH;
    }
}
