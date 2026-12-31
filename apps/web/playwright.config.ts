import { defineConfig, devices } from '@playwright/test'
import { DEVICES, type Device } from './tests/visual/cases'

/** Compares pictures, on the built app and with its real Content Security Policy. */
const visualProject = (name: Device, base: (typeof devices)[string]) => ({
    name,
    testDir: './tests/visual',
    testMatch: [`${name.replace('visual-', '')}.visual.ts`],
    snapshotPathTemplate: `{testDir}/references/${name}/{arg}{ext}`,
    // About one changed icon or two words. A ratio of 1 % hides a whole button.
    expect: { toHaveScreenshot: { maxDiffPixels: 60, animations: 'disabled' as const } },
    use: {
        ...base,
        viewport: DEVICES[name],
        deviceScaleFactor: 1,
        locale: 'en-US',
        timezoneId: 'Europe/Berlin',
        bypassCSP: false,
        trace: 'retain-on-failure' as const,
        contextOptions: { reducedMotion: 'reduce' as const },
    },
})

export default defineConfig({
    testDir: './tests/e2e',
    testMatch: ['*.e2e.ts'],
    testIgnore: ['*.deploy.e2e.ts'],
    timeout: process.env.CI ? 90_000 : 60_000,
    globalTimeout: process.env.CI ? 45 * 60_000 : 0,
    expect: {
        timeout: 10_000,
        toHaveScreenshot: {
            maxDiffPixelRatio: 0.01,
            animations: 'disabled',
        },
    },
    snapshotPathTemplate: '{testDir}/__screenshots__/{testFilePath}/{arg}{ext}',
    fullyParallel: true,
    forbidOnly: !!process.env.CI,
    // A missing reference is a failure, not a new reference.
    updateSnapshots: 'none',
    retries: process.env.CI ? 1 : 0,
    workers: process.env.CI ? 2 : '50%',
    // scripts/check-e2e-evidence.mjs reads the JSON report and these two values.
    metadata: { commit: process.env.GITHUB_SHA, group: process.env.E2E_GROUP },
    reporter: process.env.CI
        ? [['list'], ['github'], ['json', { outputFile: 'e2e-report/report.json' }]]
        : [['list']],
    use: {
        baseURL: 'http://localhost:4173/CannaGuide-2025/',
        trace: 'on-first-retry',
        screenshot: 'only-on-failure',
        bypassCSP: true,
    },
    projects: [
        {
            name: 'chromium',
            use: { ...devices['Desktop Chrome'] },
        },
        {
            name: 'mobile-chrome',
            use: { ...devices['Pixel 5'] },
            testMatch: ['mobile-*.e2e.ts', 'screenshots.e2e.ts', 'onboarding.e2e.ts'],
        },
        {
            name: 'firefox',
            use: {
                ...devices['Desktop Firefox'],
                actionTimeout: 30_000,
                navigationTimeout: 90_000,
            },
            timeout: 120_000,
        },
        {
            name: 'webkit',
            use: {
                ...devices['Desktop Safari'],
                actionTimeout: 30_000,
                navigationTimeout: 90_000,
            },
            timeout: 120_000,
            grepInvert: /WebGPU|Bluetooth/,
        },
        visualProject('visual-desktop', devices['Desktop Chrome']),
        visualProject('visual-phone', devices['Pixel 5']),
    ],
    webServer: {
        command: 'pnpm run preview',
        port: 4173,
        reuseExistingServer: !process.env.CI,
        timeout: 120_000,
    },
})
