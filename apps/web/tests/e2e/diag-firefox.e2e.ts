import { expect, test, type Locator, type Page } from '@playwright/test'
import { bootFreshAppPastOnboarding, expectShellVisible } from './helpers'

// Diagnosis only: the original test up to the crash, with one thing switched off at a time.
const HOST = 'broker.example.com:8081'
type Check = (page: Page, mode: Locator) => Promise<void>
const PROBES: { name: string; before?: Check; after?: Check }[] = [
    {
        name: 'toHaveAttribute after',
        after: (_, m) => expect(m).toHaveAttribute('aria-checked', 'true'),
    },
    {
        name: 'toHaveAttribute before',
        before: (_, m) => expect(m).toHaveAttribute('aria-checked', 'false'),
    },
    { name: 'toBeChecked after', after: (_, m) => expect(m).toBeChecked() },
    { name: 'toBeVisible after', after: (_, m) => expect(m).toBeVisible() },
    {
        name: 'getAttribute after',
        after: async (_, m) => void (await m.getAttribute('aria-checked')),
    },
    {
        name: 'toHaveAttribute on another element',
        after: (p) =>
            expect(p.locator('[data-tab-id="privacy"]')).toHaveAttribute('data-tab-id', 'privacy'),
    },
    {
        name: 'toHaveAttribute by css',
        after: (p) =>
            expect(p.locator('[role=switch][aria-checked=true]').first()).toHaveAttribute(
                'aria-checked',
                'true',
            ),
    },
    {
        name: 'toBeVisible by role on another',
        after: (p) => expect(p.getByRole('switch').last()).toBeVisible(),
    },
]
const isOutside = (url: URL): boolean =>
    /^(https?|wss?):$/u.test(url.protocol) && url.hostname !== 'localhost'

for (const probe of PROBES) {
    test(probe.name, async ({ page }) => {
        const start = Date.now()
        const say = (text: string): void =>
            console.log(`[diag] ${probe.name} | ${String(Date.now() - start)} ms | ${text}`)
        let crashed = false
        page.on('crash', () => {
            crashed = true
            say('PAGE CRASHED')
        })
        await page.context().route(isOutside, async (route) => route.abort())
        await page.context().routeWebSocket(isOutside, async (socket) => socket.close())
        await page.addInitScript((broker) => {
            if (localStorage.getItem('cannaguide-iot-settings')) return
            const state = {
                brokerUrl: `wss://${broker}`,
                username: '',
                encryptedPassword: '',
                topicPrefix: 'cannaguide/sensors',
                isEnabled: true,
            }
            localStorage.setItem('cannaguide-iot-settings', JSON.stringify({ state, version: 0 }))
        }, HOST)
        await bootFreshAppPastOnboarding(page)
        await expectShellVisible(page)
        await page.locator('[data-view-id="settings"]').first().click()
        await page.locator('[data-tab-id="privacy"]').click({ timeout: 15_000 })
        const mode = page.getByRole('switch', { name: 'Local-Only Mode' })
        say('switching on')
        try {
            await probe.before?.(page, mode)
            await mode.dispatchEvent('click')
            await probe.after?.(page, mode)
            await page.waitForTimeout(3_000)
        } catch (error) {
            say(`error ${String(error).split('\n').slice(0, 5).join(' ').slice(0, 200)}`)
        }
        say(crashed ? 'RESULT crashed' : 'RESULT alive')
    })
}
