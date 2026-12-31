import { expect, test } from '@playwright/test'
import { bootFreshAppPastOnboarding, expectShellVisible, waitForAppShell } from './helpers'

// The browser does not finish a save that starts while the page closes. A plant that was started
// one second before was therefore gone: the app waited 1.5 seconds before it saved.
test('a plant started one second before the app closes is still there', async ({ page }) => {
    await bootFreshAppPastOnboarding(page)
    await expectShellVisible(page)
    // The saves of the start itself have to be over, or one of them could save the plant.
    await page.waitForTimeout(5_000)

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
    await page.waitForTimeout(1_000)

    await page.reload()
    await waitForAppShell(page)
    await expect(page.getByTestId('plant-card')).toHaveCount(1)
})
