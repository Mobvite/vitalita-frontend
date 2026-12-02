/**
 * Quick texts of a personal reminder, by category, in Spanish and English. The Medication
 * category is built from the active medications instead (see planning.templates.give).
 */
export const REMINDER_TEMPLATES = Object.freeze({
    Therapy: {
        es: ['Ejercicios de movilidad', 'Caminar 15 minutos', 'Ejercicios de respiración', 'Terapia física'],
        en: ['Mobility exercises', 'Walk for 15 minutes', 'Breathing exercises', 'Physical therapy']
    },
    Other: {
        es: ['Preparar documentos para la cita', 'Ofrecer agua (hidratación)', 'Cambiar de posición (movilidad)',
            'Medir la presión arterial', 'Revisar la glucosa'],
        en: ['Prepare the documents for the appointment', 'Offer water (hydration)', 'Change position (mobility)',
            'Check the blood pressure', 'Check the glucose']
    }
});

/** Quick dates, in minutes from now, plus tomorrow at 08:00. */
export const QUICK_REMINDER_TIMES = Object.freeze([
    {key: 'in-15-min', minutes: 15},
    {key: 'in-30-min', minutes: 30},
    {key: 'in-1-hour', minutes: 60},
    {key: 'in-3-hours', minutes: 180},
    {key: 'tomorrow-eight', tomorrowAt: 8}
]);

/**
 * @param {{minutes?: number, tomorrowAt?: number}} option - Quick date.
 * @param {Date} [now=new Date()] - Current instant.
 * @returns {Date} The date of the option.
 */
export function quickReminderDate(option, now = new Date()) {
    const date = new Date(now.getTime());
    if (option.tomorrowAt !== undefined) {
        date.setDate(date.getDate() + 1);
        date.setHours(option.tomorrowAt, 0, 0, 0);
        return date;
    }
    date.setSeconds(0, 0);
    date.setMinutes(date.getMinutes() + option.minutes);
    return date;
}
