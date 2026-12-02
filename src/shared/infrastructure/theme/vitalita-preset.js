import {definePreset} from "@primeuix/themes";
import Material from "@primeuix/themes/material";

/**
 * Vitalita theme: PrimeVue Material with the brand colors.
 * - primary: teal from the logo green (#0B6B63), with mint for soft backgrounds.
 * - surface: neutral scale with a green tint instead of slate gray.
 * - States only use red (danger), amber (warn) and teal/green (success). Info has no
 *   blue: it maps to the teal scale, so no component shows sky or blue tones.
 * - Tags and messages use a soft background with dark text, to keep AA contrast.
 */
const teal = {
    50: '#E8F6F2', 100: '#D3EFE7', 200: '#A8DED0', 300: '#74C7B4', 400: '#3FA996',
    500: '#17887A', 600: '#0E7A70', 700: '#0B6B63', 800: '#0B5F59', 900: '#0A4D48', 950: '#06302D'
};
const amber = {
    50: '#FFFBEB', 100: '#FEF3C7', 200: '#FDE68A', 300: '#FCD34D', 400: '#FBBF24',
    500: '#F59E0B', 600: '#D97706', 700: '#B45309', 800: '#92400E', 900: '#78350F', 950: '#451A03'
};

/** Soft colors of a state: background, border, text and icon. */
const soft = (scale) => ({background: `{${scale}.50}`, borderColor: `{${scale}.200}`, color: `{${scale}.800}`});

/** Message (and inline message) colors of a state, readable on its soft background. */
const message = (scale) => ({
    ...soft(scale),
    shadow: 'none',
    closeButton: {hoverBackground: `{${scale}.100}`, focusRing: {color: `{${scale}.700}`, shadow: 'none'}},
    outlined: {color: `{${scale}.800}`, borderColor: `{${scale}.700}`},
    simple: {color: `{${scale}.800}`}
});

/** Toast colors of a state. */
const toast = (scale) => ({
    ...soft(scale),
    detailColor: '{surface.700}',
    closeButton: {hoverBackground: `{${scale}.100}`, focusRing: {color: `{${scale}.700}`, shadow: 'none'}}
});

const VitalitaPreset = definePreset(Material, {
    primitive: {
        // No blue outside the palette: anything that asks for sky or blue gets teal
        sky: teal,
        blue: teal,
        teal,
        // Success is the brand teal/green
        green: teal,
        emerald: teal,
        // Warnings use amber
        orange: amber,
        amber
    },
    semantic: {
        primary: teal,
        surface: {
            0: '#FFFFFF', 50: '#F4FAF8', 100: '#E8F3F0', 200: '#DCEFE9', 300: '#C2DDD6', 400: '#93B3AC',
            500: '#6B8A85', 600: '#5B7470', 700: '#2F4A46', 800: '#1A332F', 900: '#0B1F1C', 950: '#061412'
        },
        colorScheme: {
            light: {
                primary: {
                    color: '{primary.700}',
                    contrastColor: '#ffffff',
                    hoverColor: '{primary.800}',
                    activeColor: '{primary.900}'
                },
                highlight: {
                    background: '{primary.50}',
                    focusBackground: '{primary.100}',
                    color: '{primary.800}',
                    focusColor: '{primary.900}'
                },
                text: {
                    color: '{surface.700}',
                    hoverColor: '{surface.900}',
                    mutedColor: '{surface.600}',
                    hoverMutedColor: '{surface.700}'
                },
                content: {
                    borderColor: '{surface.200}'
                },
                formField: {
                    borderColor: '{surface.300}',
                    hoverBorderColor: '{surface.500}',
                    color: '{surface.900}',
                    placeholderColor: '{surface.500}'
                }
            }
        }
    },
    components: {
        tag: {
            primary: {background: '{primary.50}', color: '{primary.800}'},
            secondary: {background: '{surface.100}', color: '{surface.700}'},
            success: {background: '{teal.50}', color: '{teal.800}'},
            info: {background: '{teal.50}', color: '{teal.800}'},
            warn: {background: '{amber.100}', color: '{amber.800}'},
            danger: {background: '{red.100}', color: '{red.800}'},
            contrast: {background: '{surface.900}', color: '{surface.0}'}
        },
        message: {
            success: message('teal'),
            info: message('teal'),
            warn: message('amber'),
            error: message('red')
        },
        toast: {
            success: toast('teal'),
            info: toast('teal'),
            warn: toast('amber'),
            error: toast('red')
        }
    }
});

export default VitalitaPreset;
