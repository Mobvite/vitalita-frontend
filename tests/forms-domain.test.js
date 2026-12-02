import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Medication} from '../src/monitoring/domain/model/medication.entity.js';
import {MedicalAppointment} from '../src/monitoring/domain/model/medical-appointment.entity.js';
import {MedicalExam} from '../src/monitoring/domain/model/medical-exam.entity.js';
import {CareActivity} from '../src/monitoring/domain/model/care-activity.entity.js';
import {VitalSign} from '../src/monitoring/domain/model/vital-sign.entity.js';
import {buildSchedule, MedicationFrequency} from '../src/monitoring/domain/model/medication-frequency.js';
import {assessValue, assessVitalSign, levelOf, statusKeyOf} from '../src/monitoring/domain/model/vital-sign-reference.js';
import {Reminder} from '../src/planning/domain/model/reminder.entity.js';
import {InvitationShare} from '../src/profiles/domain/model/invitation-share.js';
import {filterSuggestions, findCommonMedication, findExamType} from '../src/monitoring/presentation/constants/form-suggestions.js';
import {quickReminderDate} from '../src/planning/presentation/constants/reminder-templates.js';

test('medication hours accept H:mm and are kept as HH:mm without repeats', () => {
    const medication = new Medication({name: 'Losartán', dosage: '50 mg', scheduleTimes: ['8:00', ' 20:30 ', '08:00']});
    assert.deepEqual(medication.scheduleTimes, ['08:00', '20:30']);
    assert.equal(Medication.normalizeTime('7:05'), '07:05');
    assert.deepEqual(medication.validate(), {});
});

test('medication errors are given for each field', () => {
    assert.deepEqual(new Medication({}).validate(), {
        name: 'iam.validation.required', dosage: 'iam.validation.required', scheduleTimes: 'monitoring.validation.times-required'
    });
    assert.equal(new Medication({name: 'A', dosage: '1', scheduleTimes: ['25:00']}).validate().scheduleTimes,
        'monitoring.validation.time-format');
});

test('a frequency builds the schedule from the first dose', () => {
    assert.deepEqual(buildSchedule(MedicationFrequency.EVERY_24H), ['08:00']);
    assert.deepEqual(buildSchedule(MedicationFrequency.EVERY_12H), ['08:00', '20:00']);
    assert.deepEqual(buildSchedule(MedicationFrequency.EVERY_8H), ['06:00', '14:00', '22:00']);
    assert.deepEqual(buildSchedule(MedicationFrequency.EVERY_6H), ['00:00', '06:00', '12:00', '18:00']);
    assert.deepEqual(buildSchedule(MedicationFrequency.BEDTIME), ['21:00']);
    assert.deepEqual(buildSchedule(MedicationFrequency.EVERY_12H, '07:30'), ['07:30', '19:30']);
    assert.deepEqual(buildSchedule(MedicationFrequency.CUSTOM), []);
});

test('an appointment with specialty and a real date is valid', () => {
    const valid = new MedicalAppointment({specialty: 'Cardiología', scheduledAt: '2026-12-03T14:00:00.000Z'});
    assert.deepEqual(valid.validate(), {});
    assert.equal(valid.isValid(), true);
    assert.deepEqual(new MedicalAppointment({specialty: ' ', scheduledAt: 'not a date'}).validate(),
        {specialty: 'iam.validation.required', scheduledAt: 'iam.validation.required'});
});

test('exam, note and vital sign errors point to their field', () => {
    assert.deepEqual(new MedicalExam({examType: 'Hemograma', status: 'Completed'}).validate(),
        {resultSummary: 'iam.validation.required'});
    assert.deepEqual(new CareActivity({description: 'ok'}).validate(), {description: 'monitoring.validation.description-min'});
    const pressure = new VitalSign({type: 'BloodPressure', value: 80, secondaryValue: 90});
    assert.deepEqual(pressure.validate(), {value: {key: 'monitoring.validation.systolic-greater'}});
    const heartRate = new VitalSign({type: 'HeartRate', value: 300});
    assert.equal(heartRate.validate().value.key, 'monitoring.validation.out-of-range');
});

test('reference ranges classify a value as normal, attention or alert', () => {
    assert.equal(levelOf('HeartRate', 72), 'normal');
    assert.equal(levelOf('HeartRate', 110), 'attention');
    assert.equal(levelOf('HeartRate', 140), 'alert');
    assert.equal(levelOf('OxygenSaturation', 92), 'attention');
    assert.equal(levelOf('BloodPressureDiastolic', 105), 'alert');
    assert.equal(levelOf('Glucose', null), null);
});

test('a personal reminder needs a message and a future date', () => {
    assert.deepEqual(Reminder.validatePersonal({message: '', scheduledAt: null}),
        {message: 'planning.errors.empty-message', scheduledAt: 'iam.validation.required'});
    assert.deepEqual(Reminder.validatePersonal({message: 'Agua', scheduledAt: new Date(Date.now() - 1000)}),
        {scheduledAt: 'planning.errors.past-date'});
    const now = new Date(2026, 11, 2, 10, 7, 30);
    assert.equal(quickReminderDate({minutes: 15}, now).getMinutes(), 22);
    const tomorrow = quickReminderDate({tomorrowAt: 8}, now);
    assert.deepEqual([tomorrow.getDate(), tomorrow.getHours(), tomorrow.getMinutes()], [3, 8, 0]);
});

test('the invitation link and the WhatsApp URL carry the code and the encoded message', () => {
    const link = InvitationShare.signUpLink('https://app.example', 'VITA-AB12CD34');
    assert.equal(link, 'https://app.example/iam/family-sign-up?code=VITA-AB12CD34');
    const url = InvitationShare.whatsAppUrl(`Hola · ${link}`);
    assert.ok(url.startsWith('https://wa.me/?text='));
    assert.equal(decodeURIComponent(url.split('text=')[1]), `Hola · ${link}`);
});

test('suggestions ignore case and accents and find their extra data', () => {
    assert.deepEqual(filterSuggestions(['Losartán', 'Metformina'], 'losartan'), ['Losartán']);
    assert.deepEqual(findCommonMedication('metformin').doses, ['500 mg', '850 mg', '1000 mg']);
    assert.equal(findExamType('Radiografía de tórax').category, 'MedicalImaging');
});

test('a vital value says if it is low, high or normal', () => {
    assert.deepEqual(assessValue('HeartRate', 72), {level: 'normal', direction: null});
    assert.deepEqual(assessValue('HeartRate', 55), {level: 'attention', direction: 'low'});
    assert.deepEqual(assessValue('Temperature', 39), {level: 'alert', direction: 'high'});
    assert.equal(assessValue('HeartRate', null), null);
    assert.equal(statusKeyOf(assessValue('HeartRate', 72)), 'normal');
    assert.equal(statusKeyOf(assessValue('HeartRate', 110)), 'high');
    assert.equal(statusKeyOf(assessValue('HeartRate', 110), true), 'slightly-high');
    assert.equal(statusKeyOf(assessValue('HeartRate', 130), true), 'high');
});

test('blood pressure takes the worse of systolic and diastolic', () => {
    assert.deepEqual(assessVitalSign({type: 'BloodPressure', value: 120, secondaryValue: 80}), {level: 'normal', direction: null});
    assert.deepEqual(assessVitalSign({type: 'BloodPressure', value: 120, secondaryValue: 105}), {level: 'alert', direction: 'high'});
    assert.deepEqual(assessVitalSign({type: 'BloodPressure', value: 138, secondaryValue: 88}), {level: 'attention', direction: 'high'});
    assert.equal(assessVitalSign(null), null);
});
