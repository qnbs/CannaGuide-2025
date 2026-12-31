import { expect, test, type Page } from '@playwright/test'
import {
    attachRuntimeErrorTracking,
    bootFreshAppPastOnboarding,
    expectNoCrashPatterns,
    expectShellVisible,
} from './helpers'

// Voice input and its settings. Playwright has no microphone, so a stand-in for the browser's
// SpeechRecognition delivers what the test "says". Everything after it is the real app. Whether a
// real microphone is understood can only be checked on a device (#1071).

interface Speech {
    starts: number
    say: (transcript: string) => void
    fail: (error: string) => void
}

declare global {
    interface Window {
        /** The stand-in's remote control. */
        speech: Speech
    }
}

const installStandIn = (page: Page) =>
    page.addInitScript(() => {
        const running = new Set<EventTarget>()
        const send = (type: string, detail: object) => {
            for (const recognizer of running) {
                recognizer.dispatchEvent(Object.assign(new Event(type), detail))
            }
        }
        class StandIn extends EventTarget {
            start() {
                window.speech.starts += 1
                running.add(this)
            }
            stop() {
                if (running.delete(this)) this.dispatchEvent(new Event('end'))
            }
            abort() {
                this.stop()
            }
        }
        window.speech = {
            starts: 0,
            say: (transcript) => {
                const result = Object.assign([{ transcript, confidence: 1 }], { isFinal: true })
                send('result', { results: [result] })
            },
            // Like a browser: an error ends the session.
            fail: (error) => {
                send('error', { error })
                for (const recognizer of Array.from(running)) {
                    running.delete(recognizer)
                    recognizer.dispatchEvent(new Event('end'))
                }
            },
        }
        Object.assign(window, { SpeechRecognition: StandIn, webkitSpeechRecognition: StandIn })
    })

const removeRecognition = (page: Page) =>
    page.addInitScript(() => {
        for (const name of ['SpeechRecognition', 'webkitSpeechRecognition']) {
            Object.defineProperty(window, name, { value: undefined })
        }
    })

const boot = async (page: Page) => {
    await bootFreshAppPastOnboarding(page)
    await expectShellVisible(page)
}

const openSettingsTab = async (page: Page, tab: string) => {
    await page.locator('[data-view-id="settings"]').first().click()
    await page.locator(`[data-tab-id="${tab}"]`).click({ timeout: 15_000 })
}

const startsOf = (page: Page) => page.evaluate(() => window.speech.starts)
const microphoneOf = (page: Page) => page.getByRole('button', { name: 'Toggle Voice Control' })
const consentOf = (page: Page) =>
    page.getByRole('dialog', { name: 'Allow browser speech recognition?' })

let tracker: ReturnType<typeof attachRuntimeErrorTracking>

test.beforeEach(({ page }) => {
    tracker = attachRuntimeErrorTracking(page)
})

test.afterEach(async ({ page }) => {
    await expectNoCrashPatterns(page)
    tracker.detach()
    expect(tracker.messages).toEqual([])
})

test('the settings have a tab for speech output and voice input', async ({ page }) => {
    await boot(page)
    await openSettingsTab(page, 'tts')

    const panel = page.getByRole('tabpanel', { name: 'Voice & Speech' })
    for (const section of ['Speech Output (Text-to-Speech)', 'Voice Control (Input)']) {
        await expect(panel.locator('summary').filter({ hasText: section })).toBeVisible()
    }
    await expect(panel.getByRole('switch', { name: 'Enable Text-to-Speech' })).toBeVisible()
})

test('asks before the first use, and "Not now" starts nothing', async ({ page }) => {
    await installStandIn(page)
    await boot(page)

    await microphoneOf(page).click()
    await consentOf(page).getByRole('button', { name: 'Not now' }).click()

    await expect(consentOf(page)).toBeHidden()
    await expect(microphoneOf(page)).toHaveAttribute('aria-pressed', 'false')
    expect(await startsOf(page)).toBe(0)
})

test('runs a spoken command, and stops on a second click', async ({ page }) => {
    await installStandIn(page)
    await boot(page)
    const microphone = microphoneOf(page)

    await microphone.click()
    await consentOf(page).getByRole('button', { name: 'Allow and continue' }).click()
    await expect(microphone).toHaveAttribute('aria-pressed', 'true')
    await page.evaluate(() => window.speech.say('go to strains'))
    await expect(page.locator('[data-view-id="strains"]').first()).toHaveAttribute(
        'aria-current',
        'page',
    )
    await expect(microphone).toHaveAttribute('aria-pressed', 'false')

    await microphone.click()
    await expect(microphone).toHaveAttribute('aria-pressed', 'true')
    await microphone.click()
    await expect(microphone).toHaveAttribute('aria-pressed', 'false')
    expect(await startsOf(page)).toBe(2)
})

test('says so when the microphone is refused', async ({ page }) => {
    await installStandIn(page)
    await boot(page)

    await microphoneOf(page).click()
    await consentOf(page).getByRole('button', { name: 'Allow and continue' }).click()
    await expect(microphoneOf(page)).toHaveAttribute('aria-pressed', 'true')
    await page.evaluate(() => window.speech.fail('not-allowed'))

    await expect(page.getByText(/^Microphone access denied\.$/u).last()).toBeVisible()
    await expect(microphoneOf(page)).toHaveAttribute('aria-pressed', 'false')
})

test('stays off in Local-Only Mode and names the reason', async ({ page }) => {
    await installStandIn(page)
    await boot(page)
    await openSettingsTab(page, 'privacy')
    const mode = page.getByRole('switch', { name: 'Local-Only Mode' })
    await mode.dispatchEvent('click')
    await expect(mode).toHaveAttribute('aria-checked', 'true')

    await microphoneOf(page).click()

    await expect(page.getByText(/Voice input is off in Local-Only Mode/u).first()).toBeAttached()
    await expect(consentOf(page)).toBeHidden()
    expect(await startsOf(page)).toBe(0)
})

test('a browser without speech recognition shows no microphone', async ({ page }) => {
    await removeRecognition(page)
    await boot(page)

    await expect(page.locator('[data-view-id="settings"]').first()).toBeVisible()
    await expect(microphoneOf(page)).toHaveCount(0)
    await openSettingsTab(page, 'tts')
    await expect(page.getByRole('tabpanel', { name: 'Voice & Speech' })).toBeVisible()
})
