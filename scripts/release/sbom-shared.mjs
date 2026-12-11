export const WEB_PURL_PREFIX = 'pkg:npm/%40cannaguide/web@'
export const DESKTOP_CRATE = 'cannaguide-desktop'
export const SUPPLIER = { name: 'qnbs', url: ['https://github.com/qnbs/CannaGuide-2025'] }

/** Build, lint and test tools: never part of a shipped product. */
export const DEV_TOOLS = new Set([
    'vitest',
    'eslint',
    'prettier',
    'vite',
    'turbo',
    'husky',
    'playwright',
    '@playwright/test',
    'typescript-eslint',
    '@stryker-mutator/core',
    'lint-staged',
])

/** The thresholds a release SBOM must meet, per product. */
export const LIMITS = {
    web: { minComponents: 100, minLicenseShare: 0.8, purlTypes: ['npm'] },
    desktop: {
        minNpmComponents: 100,
        minCargoShareOfLock: 0.8,
        minCargoLicenseShare: 0.95,
        purlTypes: ['cargo', 'npm'],
    },
}

export const purlType = (purl) => /^pkg:([a-z0-9.+-]+)\//i.exec(purl ?? '')?.[1]?.toLowerCase()

export const hasLicense = (component) =>
    Array.isArray(component.licenses) &&
    component.licenses.some(
        (entry) => entry?.expression || entry?.license?.id || entry?.license?.name,
    )

export const share = (part, whole) => (whole === 0 ? 0 : part / whole)
