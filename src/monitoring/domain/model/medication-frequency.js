/**
 * Frequencies offered when a medication is added. Each one builds its schedule from the
 * hour of the first dose; "custom" leaves the hours to the caregiver. The API only
 * receives the readable text of the frequency and the list of hours.
 * @readonly
 */
export const MedicationFrequency = Object.freeze({
    EVERY_24H: 'every-24h',
    EVERY_12H: 'every-12h',
    EVERY_8H: 'every-8h',
    EVERY_6H: 'every-6h',
    BEDTIME: 'bedtime',
    CUSTOM: 'custom'
});

/** Hours between doses and default first dose of each frequency. */
const RULES = Object.freeze({
    [MedicationFrequency.EVERY_24H]: {intervalHours: 24, firstDose: '08:00'},
    [MedicationFrequency.EVERY_12H]: {intervalHours: 12, firstDose: '08:00'},
    [MedicationFrequency.EVERY_8H]: {intervalHours: 8, firstDose: '06:00'},
    [MedicationFrequency.EVERY_6H]: {intervalHours: 6, firstDose: '06:00'},
    [MedicationFrequency.BEDTIME]: {intervalHours: 24, firstDose: '21:00'}
});

/**
 * @param {string} frequency - One of the MedicationFrequency values.
 * @returns {?string} Default hour of the first dose (HH:mm), or null for a custom frequency.
 */
export function defaultFirstDose(frequency) {
    return RULES[frequency]?.firstDose ?? null;
}

/**
 * Builds the hours of a day from the first dose: every 8 h from 06:00 gives 06:00, 14:00 and 22:00,
 * and every 6 h from 06:00 gives 06:00, 12:00, 18:00 and 00:00 (24:00 is written 00:00).
 * @param {string} frequency - One of the MedicationFrequency values.
 * @param {string} [firstDose] - Hour of the first dose in HH:mm; the default of the frequency when missing.
 * @returns {string[]} Sorted hours in HH:mm, or [] for a custom frequency or an invalid hour.
 */
export function buildSchedule(frequency, firstDose = defaultFirstDose(frequency)) {
    const rule = RULES[frequency];
    const match = /^(\d{1,2}):(\d{2})$/.exec(String(firstDose ?? ''));
    if (!rule || !match) return [];
    const start = Number(match[1]) * 60 + Number(match[2]);
    if (Number(match[1]) > 23 || Number(match[2]) > 59) return [];
    const doses = 24 / rule.intervalHours;
    const pad = value => String(value).padStart(2, '0');
    return Array.from({length: doses}, (_, index) => {
        const minutes = (start + index * rule.intervalHours * 60) % (24 * 60);
        return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
    }).sort();
}
