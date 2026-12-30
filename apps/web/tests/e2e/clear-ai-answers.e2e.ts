import { expect, test, type Page } from '@playwright/test'
import { bootFreshAppPastOnboarding, expectShellVisible, waitForAppReady } from './helpers'

// GH #678: with "Clear AI History on Exit" on, no answer of the local AI is left after a restart.

/** Counts the saved answers, after adding one if asked to. The names are those of cacheService.ts. */
const savedAnswers = (page: Page, add = false): Promise<number> =>
    page.evaluate(
        (withNew) =>
            new Promise<number>((resolve, reject) => {
                const open = indexedDB.open('CannaGuideLocalAiCache', 1)
                open.onerror = () => reject(open.error)
                open.onupgradeneeded = () => {
                    open.result
                        .createObjectStore('inferences', { keyPath: 'key' })
                        .createIndex('accessedAt', 'accessedAt', { unique: false })
                }
                open.onsuccess = () => {
                    const entries = open.result
                        .transaction('inferences', 'readwrite')
                        .objectStore('inferences')
                    const now = Date.now()
                    if (withNew) {
                        entries.put({
                            key: 'e2e',
                            value: 'A saved answer',
                            accessedAt: now,
                            createdAt: now,
                            model: 'e2e',
                            task: 'chat',
                        })
                    }
                    const count = entries.count()
                    count.onerror = () => reject(count.error)
                    count.onsuccess = () => {
                        open.result.close()
                        resolve(count.result)
                    }
                }
            }),
        add,
    )

test.describe('Clear AI History on Exit', () => {
    test('empties the answers of the local AI at the next start, only when it is on', async ({
        page,
    }) => {
        await bootFreshAppPastOnboarding(page)
        await expectShellVisible(page)
        expect(await savedAnswers(page, true)).toBe(1)

        await page.reload()
        await waitForAppReady(page)
        expect(await savedAnswers(page), 'the setting is off').toBe(1)

        await page.locator('[data-view-id="settings"]').first().click()
        await page.locator('[data-tab-id="privacy"]').click({ timeout: 15_000 })
        const setting = page.getByRole('switch', { name: 'Clear AI History on Exit' })
        await setting.click()
        await expect(setting).toHaveAttribute('aria-checked', 'true')
        // The setting is saved with a short delay.
        await page.waitForTimeout(3_000)

        await page.reload()
        await waitForAppReady(page)
        await expect.poll(() => savedAnswers(page), { message: 'the setting is on' }).toBe(0)
    })
})
