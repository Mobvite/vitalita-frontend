import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {createPinia, setActivePinia} from 'pinia';
import {saveSession} from '../src/iam/application/session-storage.js';
import {fakeAccount, fakeToken, startFakeVitalitaApi, useMemoryLocalStorage} from './support/fake-vitalita-api.js';

/**
 * Monitoring and Planning endpoints of the fake API with the error codes of the Vitalita API:
 * 409 for a dose given twice or a final status, 403 for another user's notification and
 * 400 for a recipient without access.
 */
function fakeBackend() {
    const json = (status, body) => ({status, body});
    const problem = (status, title) => ({status, body: {title, status, message: title}, type: 'application/problem+json'});
    const handle = request => {
        if (!request.authorized) return problem(401, 'Unauthorized');
        const path = new URL(request.path, 'http://fake').pathname.replace('/api/v1', '');
        if (path === '/medication-administrations' && request.method === 'POST') return problem(409, 'Duplicate dose.');
        if (path === '/medical-appointments/8' && request.method === 'PUT') return problem(409, 'Status cannot change.');
        if (path === '/medical-exams/9' && request.method === 'PUT') return problem(403, 'Forbidden.');
        if (path === '/notifications/12' && request.method === 'PUT') return problem(403, 'Forbidden.');
        if (path === '/reminders/15' && request.method === 'PUT') return problem(409, 'Final status.');
        if (path === '/family-access' && request.method === 'GET') return json(200, [
            {id: 1, olderAdultId: 5, familyMemberId: 21, relationship: 'Son', status: 'Active'},
            {id: 2, olderAdultId: 5, familyMemberId: 22, relationship: 'Daughter', status: 'Active'}
        ]);
        if (path === '/family-member-profiles' && request.method === 'GET') return json(200, [
            {id: 21, userId: 41, firstName: 'Luis', lastName: 'Quispe', phoneNumber: '', photoUrl: ''},
            {id: 22, userId: 42, firstName: 'Rosa', lastName: 'Quispe', phoneNumber: '', photoUrl: ''}
        ]);
        if (path === '/notifications' && request.method === 'POST') {
            if (request.body.recipientUserId === 41) return problem(400, 'Recipient without access.');
            return json(201, {...request.body, id: 50, status: 'Sent', createdAt: new Date().toISOString(), readAt: null});
        }
        return undefined;
    };
    return {handle};
}

test('monitoring and planning translate the API errors', async t => {
    useMemoryLocalStorage();
    t.after(() => delete globalThis.localStorage);
    const api = await startFakeVitalitaApi({handle: fakeBackend().handle});
    t.after(() => api.close());
    process.env.VITE_VITALITA_API_URL = api.url;
    t.after(() => delete process.env.VITE_VITALITA_API_URL);
    const vite = await createServer({server: {middlewareMode: true}, appType: 'custom', logLevel: 'silent'});
    t.after(() => vite.close());
    const originalError = console.error;
    console.error = () => {};
    t.after(() => { console.error = originalError; });

    const token = fakeToken(Date.now() + 10 * 60 * 1000);
    api.validTokens.add(token);
    saveSession({id: fakeAccount.id, email: fakeAccount.email, role: 'Caregiver', status: 'Active'}, token);
    // The IAM store is loaded first, because the API client and the store import each other.
    await vite.ssrLoadModule('/src/iam/application/iam.store.js');
    const {default: useMonitoringStore} = await vite.ssrLoadModule('/src/monitoring/application/monitoring.store.js');
    const {default: usePlanningStore} = await vite.ssrLoadModule('/src/planning/application/planning.store.js');
    const {MedicationAdministration} = await vite.ssrLoadModule('/src/monitoring/domain/model/medication-administration.entity.js');
    const {MedicalAppointment} = await vite.ssrLoadModule('/src/monitoring/domain/model/medical-appointment.entity.js');
    const {MedicalExam} = await vite.ssrLoadModule('/src/monitoring/domain/model/medical-exam.entity.js');
    const {Notification} = await vite.ssrLoadModule('/src/planning/domain/model/notification.entity.js');
    const {Reminder} = await vite.ssrLoadModule('/src/planning/domain/model/reminder.entity.js');
    setActivePinia(createPinia());
    const monitoring = useMonitoringStore();
    const planning = usePlanningStore();
    const requestsTo = (method, path) => api.requests.filter(request =>
        request.method === method && request.path.startsWith(`/api/v1${path}`));

    await t.test('a dose the API already has (409) gets the conflict message', async () => {
        const saved = await monitoring.administerMedication(new MedicationAdministration({
            medicationId: 3, olderAdultId: 5, scheduledTime: '08:00', dosageGiven: '50 mg'
        }));
        assert.equal(saved, null);
        assert.deepEqual(monitoring.errors, ['monitoring.errors.conflict']);
    });

    await t.test('completing an appointment and registering an exam result use the status of the error', async () => {
        const appointment = new MedicalAppointment({id: 8, olderAdultId: 5, specialty: 'Cardiology',
            scheduledAt: '2026-11-20T14:30:00Z', status: 'Cancelled'});
        assert.equal(await monitoring.completeAppointment(appointment, 'Fine', ''), false);
        assert.deepEqual(monitoring.errors, ['monitoring.errors.conflict']);

        const exam = new MedicalExam({id: 9, olderAdultId: 5, examType: 'Hemogram', performedAt: '2026-11-20T14:30:00Z',
            status: 'PendingResult'});
        assert.equal(await monitoring.registerExamResult(exam, 'Normal values'), false);
        assert.deepEqual(monitoring.errors, ['monitoring.errors.forbidden']);
    });

    await t.test('the API returns recordedByUserId of a dose and the entity keeps it', () => {
        const dose = new MedicationAdministration({id: 1, medicationId: 3, olderAdultId: 5, recordedByUserId: 7,
            scheduledTime: '08:00', administeredAt: '2026-11-20T13:00:00Z', status: 'Administered'});
        assert.equal(dose.recordedByUserId, 7);
    });

    await t.test('a reminder in a final status (409) gets the conflict message', async () => {
        await planning.markReminderReviewed(new Reminder({id: 15, olderAdultId: 5, userId: 7, message: 'Call',
            scheduledAt: '2026-11-20T14:30:00Z', status: 'Pending'}));
        assert.deepEqual(planning.errors, ['planning.errors.conflict']);
    });

    await t.test('a notification that cannot be marked as read stays unread without an unhandled error', async () => {
        planning.errors.splice(0);
        planning.notifications.push(new Notification({id: 12, recipientUserId: 7, olderAdultId: 5, title: 'Report',
            message: 'New report', status: 'Sent'}));
        assert.equal(await planning.markNotificationRead(planning.notifications[0]), false);
        assert.equal(planning.notifications[0].isUnread(), true);
        assert.deepEqual(planning.errors, ['planning.errors.forbidden']);
    });

    await t.test('a recipient rejected with 400 does not stop the other family members', async () => {
        await planning.notifyFamilyMembers({olderAdultId: 5, type: 'HealthUpdate', title: 'Report', message: 'New report'});
        const sent = requestsTo('POST', '/notifications').map(request => request.body.recipientUserId);
        assert.deepEqual(sent, [41, 42]);
    });
});
