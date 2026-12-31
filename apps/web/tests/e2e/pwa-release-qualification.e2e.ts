import { expect, test } from '@playwright/test'
import { bootFreshAppPastOnboarding, expectShellVisible } from './helpers'

test.use({ bypassCSP: false, serviceWorkers: 'allow' })

test('loads the release app from the offline cache and serves the uncached fallback', async ({
    page,
    context,
    baseURL,
}) => {
    test.setTimeout(180_000)
    await bootFreshAppPastOnboarding(page, baseURL)
    await page.evaluate(async () => {
        await navigator.serviceWorker.ready
    })
    await page.reload()
    await expectShellVisible(page)
    const cachedUrl = page.url()
    await expect
        .poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller)))
        .toBe(true)
    await expect
        .poll(() => page.evaluate(async (url) => Boolean(await caches.match(url)), cachedUrl))
        .toBe(true)

    await context.setOffline(true)
    try {
        const cached = await page.reload()
        expect(cached?.fromServiceWorker()).toBe(true)
        await expectShellVisible(page)
        await expect(page.locator('meta[name="app-version"]')).toHaveAttribute('content', '1.12.7')

        const uncachedUrl = new URL('?release-qualification=uncached', cachedUrl).href
        const fallback = await page.goto(uncachedUrl)
        expect(fallback?.fromServiceWorker()).toBe(true)
        await expect(page.getByRole('heading', { name: 'You are offline' })).toBeVisible()
    } finally {
        await context.setOffline(false)
    }
})
