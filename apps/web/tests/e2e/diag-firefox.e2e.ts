import { expect, test, type Page } from '@playwright/test'
import { bootFreshAppPastOnboarding, expectShellVisible } from './helpers'

// Diagnosis only: the original test up to the crash, with one thing switched off at a time.
const HOST = 'broker.example.com:8081'
interface Probe {
    name: string
    after: 'expect' | 'wait then expect' | 'evaluate only' | 'wait only'
    route?: boolean
    listen?: boolean
    neutral?: 'worker' | 'abort' | 'socket' | 'beacon'
}
const PROBES: Probe[] = [
    { name: 'original', after: 'expect' },
    { name: 'wait 3 s before expect', after: 'wait then expect' },
    { name: 'evaluate instead of expect', after: 'evaluate only' },
    { name: 'wait only', after: 'wait only' },
    { name: 'wait only with listeners', after: 'wait only', listen: true },
    { name: 'original with listeners', after: 'expect', listen: true },
    { name: 'original, nothing routed', after: 'expect', route: false },
    { name: 'original, worker.terminate off', after: 'expect', neutral: 'worker' },
    { name: 'original, abort off', after: 'expect', neutral: 'abort' },
    { name: 'original, socket.close off', after: 'expect', neutral: 'socket' },
]
const isOutside = (url: URL): boolean =>
    /^(https?|wss?):$/u.test(url.protocol) && url.hostname !== 'localhost'

const switchOff = (what: string): void => {
    if (what === 'worker') Worker.prototype.terminate = () => undefined
    if (what === 'abort') AbortController.prototype.abort = () => undefined
    if (what === 'socket') WebSocket.prototype.close = () => undefined
}

const watch = (page: Page, say: (text: string) => void): void => {
    page.on('worker', (w) => {
        say(`worker started ${w.url().slice(-50)}`)
        w.on('close', () => say(`worker closed ${w.url().slice(-50)}`))
    })
    page.on('console', () => undefined)
    page.on('request', () => undefined)
    page.on('requestfailed', () => undefined)
    page.on('websocket', () => undefined)
}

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
        if (probe.listen) watch(page, say)
        if (probe.route !== false) {
            await page.context().route(isOutside, async (route) => route.abort())
            await page.context().routeWebSocket(isOutside, async (socket) => socket.close())
        }
        if (probe.neutral) await page.addInitScript(switchOff, probe.neutral)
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
            await mode.dispatchEvent('click')
            if (probe.after === 'wait then expect') await page.waitForTimeout(3_000)
            if (probe.after === 'evaluate only')
                say(
                    `checked ${String(await page.evaluate(() => document.querySelector('[role=switch][aria-checked=true]')?.id))}`,
                )
            else if (probe.after !== 'wait only')
                await expect(mode).toHaveAttribute('aria-checked', 'true')
            await page.waitForTimeout(8_000)
        } catch (error) {
            say(`error ${String(error).split('\n').slice(0, 5).join(' ').slice(0, 200)}`)
        }
        say(crashed ? 'RESULT crashed' : 'RESULT alive')
    })
}
