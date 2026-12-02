import { createApp } from 'vue'
import './style.css'
import App from './app.vue'
import i18n from "./i18n.js";
import PrimeVue from 'primevue/config';
import VitalitaPreset from "./shared/infrastructure/theme/vitalita-preset.js";
import {stackTable} from "./shared/presentation/directives/stack-table.js";
import 'primeflex/primeflex.css';
import 'primeicons/primeicons.css';
import Tooltip from 'primevue/tooltip';
import {
    AutoComplete,
    Avatar,
    Badge,
    Button,
    Card,
    Checkbox,
    Chip,
    Column,
    ConfirmationService,
    ConfirmDialog,
    DataTable,
    DatePicker,
    Dialog,
    Divider,
    Drawer,
    FileUpload,
    FloatLabel,
    IconField,
    InputGroup,
    InputGroupAddon,
    InputIcon,
    InputNumber,
    InputText,
    Menu,
    Message,
    Paginator,
    Panel,
    Password,
    ProgressBar,
    ProgressSpinner,
    Select,
    SelectButton,
    Skeleton,
    Tag,
    Textarea,
    Toast,
    ToastService,
    Toolbar
} from "primevue";
import router from "./router.js";
import pinia from "./pinia.js";

const primeUiLicenseKey = import.meta.env.VITE_PRIME_UI_LICENSE_KEY;

// Pinia is installed before the router, because the navigation guard reads the IAM store.
// noinspection JSCheckFunctionSignatures
createApp(App)
    .use(i18n)
    .use(PrimeVue, {theme: {preset: VitalitaPreset, options: {darkModeSelector: false}}, ripple: true, license: primeUiLicenseKey})
    .use(ConfirmationService)
    .use(ToastService)
    .component('pv-auto-complete',    AutoComplete)
    .component('pv-avatar',           Avatar)
    .component('pv-badge',            Badge)
    .component('pv-button',           Button)
    .component('pv-card',             Card)
    .component('pv-checkbox',         Checkbox)
    .component('pv-chip',             Chip)
    .component('pv-column',           Column)
    .component('pv-confirm-dialog',   ConfirmDialog)
    .component('pv-data-table',       DataTable)
    .component('pv-date-picker',      DatePicker)
    .component('pv-dialog',           Dialog)
    .component('pv-divider',          Divider)
    .component('pv-drawer',           Drawer)
    .component('pv-file-upload',      FileUpload)
    .component('pv-float-label',      FloatLabel)
    .component('pv-icon-field',       IconField)
    .component('pv-input-group',      InputGroup)
    .component('pv-input-group-addon', InputGroupAddon)
    .component('pv-input-icon',       InputIcon)
    .component('pv-input-number',     InputNumber)
    .component('pv-input-text',       InputText)
    .component('pv-menu',             Menu)
    .component('pv-message',          Message)
    .component('pv-paginator',        Paginator)
    .component('pv-panel',            Panel)
    .component('pv-password',         Password)
    .component('pv-progress-bar',     ProgressBar)
    .component('pv-progress-spinner', ProgressSpinner)
    .component('pv-select',           Select)
    .component('pv-select-button',    SelectButton)
    .component('pv-skeleton',         Skeleton)
    .component('pv-tag',              Tag)
    .component('pv-textarea',         Textarea)
    .component('pv-toast',            Toast)
    .component('pv-toolbar',          Toolbar)
    .directive('tooltip',             Tooltip)
    .directive('stack-table',         stackTable)
    .use(pinia)
    .use(router)
    .mount('#app')
