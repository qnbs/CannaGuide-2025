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
    await page
        .getByRole('button', { name: /Northern Lights #1/ })
        .first()
        .click()

    // GH #1114: wait past the 2s proactive coach debounce + local advice settlement and verify
    // that a newly created default Seed plant emits no critical coach alert on its own.
    await page.waitForTimeout(3_000)
    await expect(page.getByRole('alert').filter({ hasText: /critical/i })).toHaveCount(0)

    // Now push the Seed plant out of its climate range via the Environment controls so the
    // proactive coach triggers on its own without user-initiated AI action.
    await page.getByRole('tab', { name: 'Environment' }).click()
    await page.getByRole('button', { name: 'Flowering', exact: true }).click()
    await page.getByRole('button', { name: 'Log Readings', exact: true }).click()

    // The coach has answered on its own, and without consent the answer came from the device.
    const advice = page.getByRole('alert').filter({ hasText: /Humidity.*VPD/ })
    await expect(advice).toContainText('Status: Northern Lights #1', { timeout: 20_000 })
    await expect(page.getByTestId('provider-consent-use-local-ai')).toHaveCount(0)
})
