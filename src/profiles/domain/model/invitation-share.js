/**
 * Builds what a caregiver shares with a family member: the sign-up link with the
 * invitation code and the WhatsApp URL with the message already written.
 *
 * @class InvitationShare
 */
export class InvitationShare {
    /**
     * @param {string} origin - Origin of the application, for example https://vitalita.example.
     * @param {string} invitationCode - Code of the invitation, for example VITA-AB12CD34.
     * @returns {string} Link to the family sign-up page with the code.
     */
    static signUpLink(origin, invitationCode) {
        return `${origin}/iam/family-sign-up?code=${encodeURIComponent(invitationCode)}`;
    }

    /**
     * WhatsApp opens its own contact picker when the URL has no phone number.
     * @param {string} message - Text to send.
     * @returns {string} https://wa.me/?text=... with the message encoded.
     */
    static whatsAppUrl(message) {
        return `https://wa.me/?text=${encodeURIComponent(message)}`;
    }
}
