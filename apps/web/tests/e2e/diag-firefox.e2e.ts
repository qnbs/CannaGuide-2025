import { test, type Page } from '@playwright/test'
import { bootFreshAppPastOnboarding, expectShellVisible } from './helpers'

const HOST = 'broker.example.com:8081'
type Way = 'dispatch' | 'pointer' | 'keyboard'
interface Probe {
    name: string
    way: Way
    broker: boolean
    routeWs: boolean
    routeHttp: boolean
    settle: number
}
const base: Probe = {
    name: 'same as the failing test',
    way: 'dispatch',
    broker: true,
    routeWs: true,
    routeHttp: true,
    settle: 0,
}
const PROBES: Probe[] = [
    base,
    { ...base, name: 'pointer click', way: 'pointer' },
    { ...base, name: 'keyboard', way: 'keyboard' },
    { ...base, name: 'no broker set up', broker: false },
    { ...base, name: 'socket not routed', routeWs: false },
    { ...base, name: 'http not routed', routeHttp: false },
    { ...base, name: 'nothing routed, no broker', routeHttp: false, routeWs: false, broker: false },
    { ...base, name: 'app idle for 40 s before the click', settle: 40_000 },
]
const outside = (url: URL): boolean =>
    /^(https?|wss?):$/u.test(url.protocol) && url.hostname !== 'localhost'

const flip = async (page: Page, way: Way): Promise<void> => {
    const mode = page.getByRole('switch', { name: 'Local-Only Mode' })
    if (way === 'dispatch') return mode.dispatchEvent('click')
    if (way === 'pointer') return mode.click()
    await mode.focus()
    await page.keyboard.press('Space')
}

for (const probe of PROBES) {
    test(probe.name, async ({ page }) => {
        test.setTimeout(200_000)
        const start = Date.now()
        const say = (text: string): void =>
            console.log(`[diag] ${probe.name} | ${String(Date.now() - start)} ms | ${text}`)
        let crashed = false
        let log = false
        page.on('crash', () => {
            crashed = true
            say('PAGE CRASHED')
        })
        page.on('worker', (worker) => {
            say(`worker started ${worker.url().slice(-60)}`)
            worker.on('close', () => say(`worker closed ${worker.url().slice(-60)}`))
        })
        page.on('console', (m) => log && say(`console ${m.type()} ${m.text().slice(0, 200)}`))
        page.on('request', (r) => log && say(`request ${r.url().slice(0, 120)}`))
        page.on('requestfailed', (r) => log && say(`failed ${r.url().slice(0, 120)}`))
        page.on('websocket', (ws) => say(`websocket ${ws.url()}`))
        if (probe.routeHttp) await page.context().route(outside, (route) => route.abort())
        if (probe.routeWs)
            await page.context().routeWebSocket(outside, async (socket) => {
                say('socket routed and closed')
                await socket.close()
            })
        if (probe.broker)
            await page.addInitScript((broker) => {
                const state = {
                    brokerUrl: `wss://${broker}`,
                    username: '',
                    encryptedPassword: '',
                    topicPrefix: 'cannaguide/sensors',
                    isEnabled: true,
                }
                localStorage.setItem(
                    'cannaguide-iot-settings',
                    JSON.stringify({ state, version: 0 }),
                )
            }, HOST)
        await bootFreshAppPastOnboarding(page)
        await expectShellVisible(page)
        await page.waitForTimeout(probe.settle)
        await page.locator('[data-view-id="settings"]').first().click()
        await page.locator('[data-tab-id="privacy"]').click({ timeout: 15_000 })
        log = true
        say('switching on')
        await flip(page, probe.way)
        await page.waitForTimeout(8_000).catch(() => undefined)
        say(crashed ? 'RESULT crashed' : 'RESULT alive')
    })
}
