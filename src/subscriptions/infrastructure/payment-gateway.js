import {PaymentMethod} from "../domain/model/payment-method.js";

const culqiPublicKey = import.meta.env.VITE_CULQI_PUBLIC_KEY;
const CULQI_SCRIPT_URL = 'https://js.culqi.com/checkout-js';
/** Test card that the simulated gateway of the API always rejects. */
const SIMULATED_REJECTED_CARD = '4000000000000002';

/**
 * Result returned by any gateway, so the store does not know which one was used.
 * The gateway only creates a token; the Vitalita API makes the charge.
 * @typedef {Object} GatewayResult
 * @property {string} token - "tkn_..." for cards or "ype_..." for Yape. Empty when it failed.
 * @property {string} paymentMethod - CreditCard or Yape.
 * @property {string} [message] - Message of the gateway when the token could not be created.
 */

/**
 * Payment gateway adapter (IPaymentGateway in the class diagram).
 * It works as an anti-corruption layer: Culqi objects never leave this file.
 *
 * @class PaymentGateway
 */
export class PaymentGateway {
    /** @returns {boolean} True when the Culqi public key is configured. */
    static isCulqiConfigured() {
        return Boolean(culqiPublicKey);
    }

    /** Loads the Culqi script only once and only when it is needed. */
    static #loadCulqiScript() {
        if (window.CulqiCheckout) return Promise.resolve();
        return new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = CULQI_SCRIPT_URL;
            script.onload = () => resolve();
            script.onerror = () => reject(new Error('Culqi script could not be loaded'));
            document.body.appendChild(script);
        });
    }

    /**
     * Opens the Culqi Custom Checkout and waits for the token.
     * Without an order created by the backend, Culqi only offers card and Yape.
     * @param {Object} params - Checkout data.
     * @param {number} params.amountInCents - Amount in cents.
     * @param {string} params.title - Title shown in the checkout.
     * @param {string} params.email - Email of the customer.
     * @param {string} params.lang - 'es' or 'en'.
     * @returns {Promise<GatewayResult>} Result of the checkout.
     */
    static async payWithCulqi({amountInCents, title, email, lang}) {
        await this.#loadCulqiScript();
        return new Promise((resolve) => {
            const culqi = new window.CulqiCheckout(culqiPublicKey, {
                settings: {title, currency: 'PEN', amount: amountInCents},
                client: {email},
                options: {lang, installments: false, modal: true, paymentMethods: {tarjeta: true, yape: true}},
                appearance: {menuType: 'sidebar', defaultStyle: {bannerColor: '#0B6B63', buttonBackground: '#0B6B63', priceColor: '#0B6B63'}}
            });
            culqi.culqi = () => {
                if (culqi.token) {
                    culqi.close();
                    const isYape = culqi.token.id?.startsWith('ype');
                    resolve({token: culqi.token.id, paymentMethod: isYape ? PaymentMethod.YAPE : PaymentMethod.CREDIT_CARD});
                } else {
                    console.error(culqi.error);
                    resolve({token: '', paymentMethod: PaymentMethod.CREDIT_CARD, message: culqi.error?.user_message});
                }
            };
            culqi.open();
        });
    }

    /**
     * Simulated tokens for demos without a Culqi public key. The API decides the result:
     * its simulated gateway rejects tokens that contain 4000 0000 0000 0002,
     * so that card and the Yape code 000000 show the rejected scenario (US29).
     * @param {Object} params - Payment data.
     * @param {string} params.paymentMethod - CreditCard or Yape.
     * @param {string} [params.cardNumber=''] - Card number. It never leaves the browser.
     * @param {string} [params.yapeCode=''] - Six digit approval code.
     * @returns {Promise<GatewayResult>} Simulated token.
     */
    static async payWithSimulator({paymentMethod, cardNumber = '', yapeCode = ''}) {
        const isYape = paymentMethod === PaymentMethod.YAPE;
        const rejected = isYape ? yapeCode === '000000' : cardNumber.replace(/\s/g, '') === SIMULATED_REJECTED_CARD;
        const suffix = rejected ? SIMULATED_REJECTED_CARD : crypto.randomUUID().slice(0, 12);
        return {token: `${isYape ? 'ype' : 'tkn'}_sim_${suffix}`, paymentMethod};
    }

    /**
     * Checks a card number with the Luhn algorithm, the same check used by real gateways.
     * @param {string} cardNumber - Card number with or without spaces.
     * @returns {boolean} True when the number is well formed.
     */
    static isValidCardNumber(cardNumber) {
        const digits = cardNumber.replace(/\s/g, '');
        if (!/^\d{16}$/.test(digits)) return false;
        let sum = 0;
        for (let index = 0; index < digits.length; index++) {
            let digit = Number(digits[digits.length - 1 - index]);
            if (index % 2 === 1) {
                digit *= 2;
                if (digit > 9) digit -= 9;
            }
            sum += digit;
        }
        return sum % 10 === 0;
    }
}
