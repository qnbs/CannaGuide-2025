import { expect, test } from '@playwright/test'
import { bootFreshAppPastOnboarding, expectShellVisible } from './helpers'

// GH #1104: a view whose file could not be loaded stayed broken until the app was reloaded.

// The service worker would answer from its cache, past the route below.
test.use({ serviceWorkers: 'block' })

test('a view that could not be loaded works after "Try Again"', async ({ page }) => {
    let requests = 0
    const file = /\/StrainsView-[^/]+\.js/
    await page.route(file, (route) => {
        requests += 1
        return route.abort('connectionreset')
    })
    await bootFreshAppPastOnboarding(page)
    await expectShellVisible(page)

    await page.locator('[data-view-id="strains"]').first().click()
    await expect(
        page.getByRole('heading', { name: 'A part of the app could not be loaded.' }),
    ).toBeVisible({ timeout: 20_000 })
    expect(requests).toBeGreaterThan(1)

    await page.unroute(file)
    await page.getByRole('button', { name: 'Try Again' }).click()
    await expect(page.getByPlaceholder(/Search strains/i).first()).toBeVisible({ timeout: 20_000 })
})
