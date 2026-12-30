import { expect, test } from '@playwright/test'
import { bootFreshAppPastOnboarding, expectShellVisible } from './helpers'

// GH #1105: the coach watches the plants by itself. It must never open the window that asks
// for consent to send data to a cloud provider; only something the user started may.

test('starting a grow does not open the cloud consent window', async ({ page }) => {
    await bootFreshAppPastOnboarding(page)
    await expectShellVisible(page)
    await page.locator('[data-view-id="plants"]').first().click()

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
    await expect(page.getByRole('button', { name: /Northern Lights #1/ }).first()).toBeVisible()

    // The coach looks at the plants about two seconds after a change.
    await page.waitForTimeout(8_000)
    await expect(page.getByTestId('provider-consent-use-local-ai')).toHaveCount(0)
})
