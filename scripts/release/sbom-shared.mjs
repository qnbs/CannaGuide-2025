import { readFileSync } from 'node:fs'

export const WEB_PURL_PREFIX = 'pkg:npm/%40cannaguide/web@'
export const DESKTOP_CRATE = 'cannaguide-desktop'
export const desktopRootPurl = (version) => `pkg:cargo/${DESKTOP_CRATE}@${version}`
export const SUPPLIER = { name: 'qnbs', url: ['https://github.com/qnbs/CannaGuide-2025'] }

const webPackage = JSON.parse(
    readFileSync(new URL('../../apps/web/package.json', import.meta.url), 'utf8'),
)
const webProductionDependencies = webPackage.dependencies ?? {}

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
    ...Object.keys(webPackage.devDependencies ?? {}).filter(
        (name) => !Object.hasOwn(webProductionDependencies, name),
    ),
])

const DEV_TOOL_PREFIXES = [
    '@playwright/',
    '@stryker-mutator/',
    '@testing-library/',
    '@types/',
    '@vitejs/',
    '@vitest/',
    '@typescript-eslint/',
    'eslint-plugin-',
]

export const isDevTool = (name) =>
    DEV_TOOLS.has(name) || DEV_TOOL_PREFIXES.some((prefix) => name.startsWith(prefix))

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

export const purlIdentity = (purl) => (typeof purl === 'string' ? purl.split('?', 1)[0] : '')

export const hasLicense = (component) =>
    Array.isArray(component.licenses) &&
    component.licenses.some(
        (entry) =>
            entry?.expression || entry?.license?.id || entry?.license?.name || entry?.license?.url,
    )

export const share = (part, whole) => (whole === 0 ? 0 : part / whole)
