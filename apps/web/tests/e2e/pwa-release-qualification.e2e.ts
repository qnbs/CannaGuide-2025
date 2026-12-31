import { execFileSync } from 'node:child_process'
import { expect, test } from '@playwright/test'
import { bootFreshAppPastOnboarding, expectShellVisible } from './helpers'

test.use({ bypassCSP: false, serviceWorkers: 'allow' })

const originRule = ['OUTPUT', '-o', 'lo', '-p', 'tcp', '--dport', '4173', '-j', 'REJECT']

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

    expect(process.env.RUNNER_ENVIRONMENT).toBe('github-hosted')
    const blocked: string[] = []
    try {
        // Firefox's offline emulation alone can leave a service worker's fetch online.
        for (const firewall of ['iptables', 'ip6tables']) {
            execFileSync('sudo', [firewall, '-I', ...originRule])
            blocked.push(firewall)
        }
        await context.setOffline(true)
        const cached = await page.reload()
        expect(cached?.fromServiceWorker()).toBe(true)
        await expectShellVisible(page)
        await expect(page.locator('meta[name="app-version"]')).toHaveAttribute('content', '1.12.7')

        const uncachedUrl = new URL('?release-qualification=uncached', cachedUrl).href
        const fallback = await page.goto(uncachedUrl)
        expect(fallback?.fromServiceWorker()).toBe(true)
        await expect(page.getByRole('heading', { name: 'You are offline' })).toBeVisible()
    } finally {
        for (const firewall of blocked.toReversed()) {
            execFileSync('sudo', [firewall, '-D', ...originRule])
        }
        await context.setOffline(false)
    }
})
