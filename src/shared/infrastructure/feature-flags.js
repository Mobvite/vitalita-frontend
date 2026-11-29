/**
 * Feature flags for the parts of the application whose resources the Vitalita API
 * does not have yet. A flag is on only when its variable is exactly "true", so a
 * missing variable never calls an endpoint that does not exist.
 *
 * - monitoringExtended: medication-administrations, medical-appointments, medical-exams, care-activities.
 * - planning: reminders, notifications.
 * - assetManagement: clinical-assets, exam-evidences, emergency-reports.
 *
 * @param {Object<string, string>} env - Environment variables.
 * @returns {Readonly<{monitoringExtended: boolean, planning: boolean, assetManagement: boolean}>} Flags.
 */
export function readFeatureFlags(env) {
    return Object.freeze({
        monitoringExtended: env.VITE_FEATURE_MONITORING_EXTENDED === 'true',
        planning: env.VITE_FEATURE_PLANNING === 'true',
        assetManagement: env.VITE_FEATURE_ASSET_MANAGEMENT === 'true'
    });
}

/** Flags of this build. */
export const featureFlags = readFeatureFlags(import.meta.env ?? {});
