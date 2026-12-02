/**
 * Suggestions of the Monitoring forms, in Spanish and English. They only help to type:
 * every field also accepts its own text.
 */

/** Medications common in older adults, with their usual doses. */
export const COMMON_MEDICATIONS = Object.freeze([
    {es: 'Losartán', en: 'Losartan', doses: ['50 mg', '100 mg']},
    {es: 'Enalapril', en: 'Enalapril', doses: ['5 mg', '10 mg', '20 mg']},
    {es: 'Amlodipino', en: 'Amlodipine', doses: ['5 mg', '10 mg']},
    {es: 'Metformina', en: 'Metformin', doses: ['500 mg', '850 mg', '1000 mg']},
    {es: 'Atorvastatina', en: 'Atorvastatin', doses: ['10 mg', '20 mg', '40 mg']},
    {es: 'Simvastatina', en: 'Simvastatin', doses: ['10 mg', '20 mg', '40 mg']},
    {es: 'Omeprazol', en: 'Omeprazole', doses: ['20 mg', '40 mg']},
    {es: 'Paracetamol', en: 'Paracetamol', doses: ['500 mg', '1 g']},
    {es: 'Ibuprofeno', en: 'Ibuprofen', doses: ['200 mg', '400 mg']},
    {es: 'Ácido acetilsalicílico 100 mg', en: 'Aspirin 100 mg', doses: ['100 mg']},
    {es: 'Levotiroxina', en: 'Levothyroxine', doses: ['25 mcg', '50 mcg', '100 mcg']},
    {es: 'Furosemida', en: 'Furosemide', doses: ['20 mg', '40 mg']},
    {es: 'Hidroclorotiazida', en: 'Hydrochlorothiazide', doses: ['12.5 mg', '25 mg']},
    {es: 'Metoprolol', en: 'Metoprolol', doses: ['25 mg', '50 mg', '100 mg']},
    {es: 'Clopidogrel', en: 'Clopidogrel', doses: ['75 mg']},
    {es: 'Insulina', en: 'Insulin', doses: ['10 UI', '20 UI']},
    {es: 'Donepezilo', en: 'Donepezil', doses: ['5 mg', '10 mg']},
    {es: 'Sertralina', en: 'Sertraline', doses: ['50 mg', '100 mg']},
    {es: 'Calcio + vitamina D', en: 'Calcium + vitamin D', doses: ['1 tableta', '600 mg']},
    {es: 'Vitamina B12', en: 'Vitamin B12', doses: ['1000 mcg']},
    {es: 'Warfarina', en: 'Warfarin', doses: ['2.5 mg', '5 mg']},
    {es: 'Tamsulosina', en: 'Tamsulosin', doses: ['0.4 mg']}
]);

/** Doses suggested when the medication has no usual doses of its own. */
export const DOSAGE_SUGGESTIONS = Object.freeze({
    es: ['50 mg', '100 mg', '500 mg', '850 mg', '1 tableta', '1/2 tableta', '5 ml', '10 gotas'],
    en: ['50 mg', '100 mg', '500 mg', '850 mg', '1 tablet', '1/2 tablet', '5 ml', '10 drops']
});

/** Units added to a number typed alone in the dose ("50" → "50 mg"). */
export const DOSAGE_UNITS = Object.freeze({
    es: ['mg', 'g', 'mcg', 'ml', 'UI', 'tableta', 'gotas'],
    en: ['mg', 'g', 'mcg', 'ml', 'IU', 'tablet', 'drops']
});

/** Quick instructions added to the medication instructions. */
export const INSTRUCTION_SUGGESTIONS = Object.freeze({
    es: ['Con alimentos', 'En ayunas', 'Antes de dormir', 'No partir la pastilla', 'Con abundante agua'],
    en: ['With food', 'On an empty stomach', 'At bedtime', 'Do not split the pill', 'With plenty of water']
});

/** Medical specialties for appointments. */
export const SPECIALTIES = Object.freeze({
    es: ['Medicina general', 'Geriatría', 'Cardiología', 'Neurología', 'Endocrinología', 'Traumatología',
        'Oftalmología', 'Otorrinolaringología', 'Dermatología', 'Urología', 'Ginecología', 'Neumología',
        'Nefrología', 'Gastroenterología', 'Psiquiatría', 'Medicina física y rehabilitación', 'Odontología', 'Nutrición'],
    en: ['General medicine', 'Geriatrics', 'Cardiology', 'Neurology', 'Endocrinology', 'Traumatology',
        'Ophthalmology', 'Otorhinolaryngology', 'Dermatology', 'Urology', 'Gynecology', 'Pulmonology',
        'Nephrology', 'Gastroenterology', 'Psychiatry', 'Physical medicine and rehabilitation', 'Dentistry', 'Nutrition']
});

/** Common exams with the category they usually belong to. */
export const EXAM_TYPES = Object.freeze([
    {es: 'Hemograma completo', en: 'Complete blood count', category: 'Laboratory'},
    {es: 'Glucosa en ayunas', en: 'Fasting glucose', category: 'Laboratory'},
    {es: 'Hemoglobina glicosilada', en: 'Glycated hemoglobin (HbA1c)', category: 'Laboratory'},
    {es: 'Perfil lipídico', en: 'Lipid panel', category: 'Laboratory'},
    {es: 'Creatinina', en: 'Creatinine', category: 'Laboratory'},
    {es: 'Urea', en: 'Urea', category: 'Laboratory'},
    {es: 'Examen de orina', en: 'Urinalysis', category: 'Laboratory'},
    {es: 'Perfil tiroideo', en: 'Thyroid panel', category: 'Laboratory'},
    {es: 'Electrolitos', en: 'Electrolytes', category: 'Laboratory'},
    {es: 'Radiografía de tórax', en: 'Chest X-ray', category: 'MedicalImaging'},
    {es: 'Ecografía abdominal', en: 'Abdominal ultrasound', category: 'MedicalImaging'},
    {es: 'Electrocardiograma', en: 'Electrocardiogram', category: 'Report'},
    {es: 'Densitometría ósea', en: 'Bone densitometry', category: 'MedicalImaging'},
    {es: 'Tomografía', en: 'CT scan', category: 'MedicalImaging'},
    {es: 'Resonancia magnética', en: 'Magnetic resonance imaging', category: 'MedicalImaging'}
]);

/** Quick texts of a patient note, by activity type. */
export const NOTE_TEMPLATES = Object.freeze({
    Observation: {
        es: ['Durmió bien toda la noche.', 'Estuvo tranquilo y de buen ánimo.', 'Se mostró desorientado por momentos.'],
        en: ['Slept well all night.', 'Was calm and in good spirits.', 'Was disoriented at times.']
    },
    Medication: {
        es: ['Tomó toda su medicación a tiempo.', 'Rechazó la dosis de la mañana.', 'Tomó la medicación con alimentos.'],
        en: ['Took all the medication on time.', 'Refused the morning dose.', 'Took the medication with food.']
    },
    Feeding: {
        es: ['Comió todo el almuerzo.', 'Comió poco y bebió suficiente agua.', 'Tuvo dificultad para tragar.'],
        en: ['Ate the whole lunch.', 'Ate little and drank enough water.', 'Had trouble swallowing.']
    },
    Symptom: {
        es: ['Refirió dolor de cabeza leve.', 'Presentó mareo al levantarse.', 'Tuvo tos durante la tarde.'],
        en: ['Reported a mild headache.', 'Felt dizzy when standing up.', 'Coughed during the afternoon.']
    },
    Therapy: {
        es: ['Realizó 20 minutos de caminata.', 'Hizo los ejercicios de movilidad indicados.', 'Asistió a terapia física.'],
        en: ['Walked for 20 minutes.', 'Did the prescribed mobility exercises.', 'Went to physical therapy.']
    }
});

/**
 * @param {Readonly<{es: string[], en: string[]}>} list - List in both languages.
 * @param {string} locale - Current language.
 * @returns {string[]} The list in that language (English when it is not Spanish).
 */
export const inLocale = (list, locale) => list[locale === 'es' ? 'es' : 'en'];

/**
 * @param {string} name - Medication name as typed.
 * @returns {?{es: string, en: string, doses: string[]}} The common medication with that name in any language.
 */
export function findCommonMedication(name) {
    const text = String(name ?? '').trim().toLowerCase();
    return COMMON_MEDICATIONS.find(item => item.es.toLowerCase() === text || item.en.toLowerCase() === text) ?? null;
}

/**
 * @param {string} name - Exam name as typed.
 * @returns {?{es: string, en: string, category: string}} The common exam with that name in any language.
 */
export function findExamType(name) {
    const text = String(name ?? '').trim().toLowerCase();
    return EXAM_TYPES.find(item => item.es.toLowerCase() === text || item.en.toLowerCase() === text) ?? null;
}

/**
 * Keeps the suggestions that contain the typed text, ignoring case and accents.
 * @param {string[]} options - Suggestions.
 * @param {string} query - Typed text.
 * @returns {string[]} Matching suggestions (all of them when the query is empty).
 */
export function filterSuggestions(options, query) {
    const normalize = value => String(value ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
    const text = normalize(query);
    return text ? options.filter(option => normalize(option).includes(text)) : [...options];
}
