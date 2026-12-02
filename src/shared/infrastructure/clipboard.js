/**
 * Copies a text to the clipboard. navigator.clipboard needs a secure context (https or
 * localhost) and the permission of the browser; when it is not available, a hidden
 * textarea and execCommand('copy') are used instead.
 *
 * @param {string} text - Text to copy.
 * @returns {Promise<boolean>} True when the text was copied.
 */
export async function copyToClipboard(text) {
    try {
        if (navigator.clipboard?.writeText) {
            await navigator.clipboard.writeText(text);
            return true;
        }
    } catch (error) {
        console.error(error);
    }
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    try {
        return document.execCommand('copy');
    } catch (error) {
        console.error(error);
        return false;
    } finally {
        textarea.remove();
    }
}
