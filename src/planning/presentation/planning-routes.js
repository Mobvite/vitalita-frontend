import {featureFlags} from "../../shared/infrastructure/feature-flags.js";

// Lazy-loaded views
const careCalendar = () => import('./views/care-calendar.vue');

const planningRoutes = featureFlags.planning
    ? [{ path: 'calendar', name: 'planning-calendar', component: careCalendar, meta: { title: 'planning.calendar.title' } }]
    : [];

export default planningRoutes;
