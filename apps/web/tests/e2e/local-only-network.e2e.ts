import { expect, test, type Page } from '@playwright/test'
import { bootFreshAppPastOnboarding, expectShellVisible, waitForAppReady } from './helpers'

// GH #1079, #1081: Local-Only Mode promises that nothing leaves the device. This test records
// every request and every WebSocket the browser starts, with an internet broker set up for IoT.

const BROKER_HOST = 'broker.example.com:8081'
const VIEWS = ['plants', 'strains', 'equipment', 'knowledge', 'help', 'settings']

/** Hosts other than the app's own that the browser tried to reach. Nothing is really sent. */
const recordOutsideHosts = async (page: Page): Promise<{ hosts: string[] }> => {
    const record: { hosts: string[] } = { hosts: [] }
    const isOutside = (url: URL): boolean =>
        /^(https?|wss?):$/u.test(url.protocol) && url.hostname !== 'localhost'

    await page.context().route(isOutside, async (route) => {
        record.hosts.push(new URL(route.request().url()).host)
        await route.abort()
    })
    await page.context().routeWebSocket(isOutside, async (socket) => {
        record.hosts.push(new URL(socket.url()).host)
        await socket.close()
    })
    return record
}

const openSettingsTab = async (page: Page, tab: string): Promise<void> => {
    await page.locator('[data-view-id="settings"]').first().click()
    await page.locator(`[data-tab-id="${tab}"]`).click({ timeout: 15_000 })
}

test.describe('Local-Only Mode', () => {
    test('sends nothing to the internet on start, on retry or on click', async ({ page }) => {
        const outside = await recordOutsideHosts(page)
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
        }, BROKER_HOST)
        await bootFreshAppPastOnboarding(page)
        await expectShellVisible(page)

        // Without the mode the app does call the broker. If this fails, the record is blind.
        await expect.poll(() => outside.hosts, { timeout: 30_000 }).toContain(BROKER_HOST)

        // The test of the connection makes a real attempt, and this broker cannot be reached.
        await openSettingsTab(page, 'iot')
        const testResult = page.getByRole('status').filter({ hasText: 'The test failed' })
        await page.getByRole('button', { name: 'Test Connection' }).click()
        await expect(testResult).toBeVisible({ timeout: 15_000 })
        await expect(testResult).not.toContainText('Local-Only')

        await openSettingsTab(page, 'privacy')
        const mode = page.getByRole('switch', { name: 'Local-Only Mode' })
        // Emptied right before the click, so that nothing sent after it is lost.
        outside.hosts.length = 0
        await mode.dispatchEvent('click')
        await expect(mode).toHaveAttribute('aria-checked', 'true')
        // Longer than the first retries of the broker connection (1, 2 and 4 seconds).
        await page.waitForTimeout(8_000)
        expect(outside.hosts, 'after switching the mode on').toEqual([])

        await page.reload()
        await waitForAppReady(page)
        await openSettingsTab(page, 'privacy')
        await expect(mode).toHaveAttribute('aria-checked', 'true')
        await openSettingsTab(page, 'iot')
        await expect(page.locator('#iot-broker-url')).toHaveValue(`wss://${BROKER_HOST}`)
        await page.getByRole('button', { name: 'Test Connection' }).click()
        await expect(testResult).toContainText('Local-Only')
        for (const view of VIEWS) {
            await page.locator(`[data-view-id="${view}"]`).first().click()
            await page.waitForTimeout(1_500)
        }
        expect(outside.hosts, 'after a restart and a visit to every view').toEqual([])
    })
})
