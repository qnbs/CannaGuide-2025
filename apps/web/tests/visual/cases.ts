// What the visual tests take pictures of. Plain data: the contract test in
// scripts/security/visual-references.test.mjs reads it as well.

export const THEMES = [
    'midnight',
    'forest',
    'purpleHaze',
    'desertSky',
    'roseQuartz',
    'rainbowKush',
    'ogKushGreen',
    'runtzRainbow',
    'lemonSkunk',
] as const

export type Theme = (typeof THEMES)[number]

/** The name on the button in the settings. */
export const THEME_NAMES: Record<Theme, string> = {
    midnight: 'Midnight',
    forest: 'Forest',
    purpleHaze: 'Purple Haze',
    desertSky: 'Desert Sky',
    roseQuartz: 'Rose Quartz',
    rainbowKush: 'Rainbow Kush',
    ogKushGreen: 'OG Kush Green',
    runtzRainbow: 'Runtz Rainbow',
    lemonSkunk: 'Lemon Skunk',
}

/** The views that every color theme is compared in. */
export const CORE_VIEWS = ['plants', 'strains', 'knowledge', 'vpd', 'transpiration'] as const
/** The other main views, in the standard theme. */
export const MORE_VIEWS = ['plant', 'equipment', 'settings', 'help'] as const

export type View = (typeof CORE_VIEWS)[number] | (typeof MORE_VIEWS)[number]

export const DEVICES = {
    'visual-desktop': { width: 1280, height: 800 },
    'visual-phone': { width: 390, height: 844 },
} as const

export type Device = keyof typeof DEVICES

/** The phone shows the standard theme: colors do not depend on the width. */
export const themesOf = (device: Device): Theme[] =>
    device === 'visual-phone' ? ['midnight'] : [...THEMES]

export const viewsOf = (theme: Theme): View[] =>
    theme === 'midnight' ? [...CORE_VIEWS, ...MORE_VIEWS] : [...CORE_VIEWS]

export const pictureOf = (theme: Theme, view: View): string => `${theme}-${view}.png`
