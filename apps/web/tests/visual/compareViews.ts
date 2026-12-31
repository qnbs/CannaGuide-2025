import { existsSync } from 'node:fs'
import { expect, test, type Locator, type Page } from '@playwright/test'
import {
    bootFreshAppPastOnboarding,
    expectShellVisible,
    readStoredValue,
    waitForAppShell,
} from '../e2e/helpers'
import { pictureOf, THEME_NAMES, viewsOf, type Theme, type View } from './cases'

// Compares the main views with checked reference pictures, on the built app and with its real
// Content Security Policy. A theme is chosen the way a person does it, in the settings, and has
// to survive a restart before the first picture. Each view has to show its own content first, so
// that a dialog, a loading state or the wrong tab can never become a reference.

const NOW = new Date('2026-06-15T10:00:00Z')
const PLANT = 'Northern Lights #1'

const visibleNav = (page: Page, view: string) =>
    page.locator(`[data-view-id="${view}"]`).filter({ visible: true }).first()

const openView = async (page: Page, view: string, title: string) => {
    await visibleNav(page, view).click()
    await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible()
}

const openCalculator = async (page: Page, name: string) => {
    await openView(page, 'knowledge', 'Knowledge')
    await page.locator('main').getByRole('button', { name: 'Calculator', exact: true }).click()
    const tab = page.getByRole('tab', { name, exact: true })
    await tab.click()
    await expect(tab).toHaveAttribute('aria-selected', 'true')
}

/** Opens a view and returns something that only this view shows. */
const VIEWS: Record<View, (page: Page) => Promise<Locator>> = {
    plants: async (page) => {
        await openView(page, 'plants', 'Plants')
        return page.getByTestId('plant-card').first()
    },
    plant: async (page) => {
        await openView(page, 'plants', 'Plants')
        await page.getByTestId('plant-card').first().click()
        return page.getByRole('tab', { name: 'Journal' })
    },
    strains: async (page) => {
        await openView(page, 'strains', 'Strains')
        return page.getByPlaceholder(/Search/i).first()
    },
    knowledge: async (page) => {
        await openView(page, 'knowledge', 'Knowledge')
        return page.getByText(PLANT).filter({ visible: true }).first()
    },
    vpd: async (page) => {
        await openCalculator(page, 'VPD')
        return page.getByText('Leaf Temp. Offset').first()
    },
    transpiration: async (page) => {
        await openCalculator(page, 'Transpiration')
        return page.getByText('Stomatal Conductance').first()
    },
    equipment: async (page) => {
        await openView(page, 'equipment', 'Equipment')
        return page.getByRole('button', { name: '1 Plant', exact: true })
    },
    settings: async (page) => {
        await openView(page, 'settings', 'Settings')
        await page.getByRole('tab', { name: 'General & UI' }).click()
        return page.getByRole('button', { name: 'Purple Haze' })
    },
    help: async (page) => {
        await openView(page, 'help', 'Help')
        return page.locator('main h2').first()
    },
}

const startGrow = async (page: Page) => {
    await openView(page, 'plants', 'Plants')
    await page
        .getByRole('button', { name: /Start New Grow/ })
        .first()
        .click()
    await page.getByPlaceholder(/Search strains/i).fill('northern lights')
    await page
        .getByRole('button', { name: /^Northern Lights/ })
        .first()
        .click()
    await page.getByRole('button', { name: 'Start Growing' }).click()
    await page.getByRole('button', { name: 'Confirm & Start' }).click()
    await expect(page.getByTestId('plant-card')).toHaveCount(1)
    await expect
        .poll(() => readStoredValue(page, 'cannaguide-redux-storage'))
        .toContain(`"${PLANT}"`)
}

const chooseTheme = async (page: Page, theme: Theme) => {
    await openView(page, 'settings', 'Settings')
    // The settings open at the tab that fits the view one comes from.
    await page.getByRole('tab', { name: 'General & UI' }).click()
    const button = page.getByRole('button', { name: THEME_NAMES[theme], exact: true })
    await button.click()
    await expect(button).toHaveAttribute('aria-pressed', 'true')
    await expect
        .poll(() => readStoredValue(page, 'cannaguide-redux-storage'))
        .toContain(`"theme":"${theme}"`)
}

const expectOnlyTheView = async (page: Page, theme: Theme) => {
    await expect(page.locator('html')).toHaveClass(new RegExp(`(^| )theme-${theme}( |$)`))
    await expect(page.getByRole('dialog')).toHaveCount(0)
    // The turning fans of a plant are icons (svg), loading indicators are not.
    await expect(page.locator('main [aria-busy="true"], main .animate-spin:not(svg)')).toHaveCount(
        0,
    )
    await page.evaluate(() => document.fonts.ready.then(() => undefined))
}

/**
 * Without a reference the comparison fails and keeps nothing. This puts the picture next to the
 * failure, so that somebody can check it and make it the reference.
 */
const comparePicture = async (page: Page, picture: string) => {
    if (!existsSync(test.info().snapshotPath(picture, { kind: 'screenshot' }))) {
        await page.screenshot({
            path: test.info().outputPath(`new-${picture}`),
            animations: 'disabled',
        })
    }
    await expect.soft(page).toHaveScreenshot(picture)
}

const prepare = async (page: Page) => {
    // Timers keep running, only the date stands still.
    await page.clock.setFixedTime(NOW)
    await page.addInitScript(() => {
        let seed = 42
        Math.random = () => {
            seed = (seed * 16_807) % 2_147_483_647
            return seed / 2_147_483_647
        }
        document.addEventListener('securitypolicyviolation', (event) => {
            console.error(`CSP blocked ${event.violatedDirective}: ${event.blockedURI}`)
        })
    })
}

export const compareViews = (theme: Theme): void => {
    test(`${theme} shows every view as checked`, async ({ page }) => {
        test.slow()
        const blocked: string[] = []
        page.on('console', (message) => {
            if (message.text().startsWith('CSP blocked')) blocked.push(message.text())
        })
        await prepare(page)
        await bootFreshAppPastOnboarding(page)
        await expectShellVisible(page)
        await startGrow(page)
        await chooseTheme(page, theme)
        await page.reload()
        await waitForAppShell(page)

        for (const view of viewsOf(theme)) {
            await test.step(view, async () => {
                await expect(await VIEWS[view](page)).toBeVisible()
                await expectOnlyTheView(page, theme)
                await comparePicture(page, pictureOf(theme, view))
            })
        }
        expect(blocked).toEqual([])
    })
}
