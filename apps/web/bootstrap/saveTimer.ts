/** Long enough to put the changes of one tap into one save. */
const SOON_MS = 250
/** Changes that never pause are saved after this many intervals at the latest. */
const LONGEST_WAIT_INTERVALS = 4

/**
 * Decides when a change is saved.
 *
 * The browser does not wait for a save that starts while the page closes, so whatever is still
 * waiting here is lost with the page. A change after a pause is therefore saved almost at once.
 * The interval from the settings only limits how often the app saves after that.
 */
export const createSaveTimer = (save: () => Promise<unknown>) => {
    let timer: ReturnType<typeof setTimeout> | undefined
    let waitingSince: number | null = null
    // The app changes a lot while it starts; that counts as the first save.
    let lastSaveAt = performance.now()

    const cancel = (): void => {
        clearTimeout(timer)
        waitingSince = null
    }

    const run = async (): Promise<void> => {
        cancel()
        lastSaveAt = performance.now()
        await save()
        // A slow device gets its pause after the work, not during it.
        lastSaveAt = performance.now()
    }

    const change = (intervalMs: number): void => {
        const now = performance.now()
        waitingSince ??= now
        const next = Math.max(now + SOON_MS, lastSaveAt + intervalMs)
        const latest = waitingSince + intervalMs * LONGEST_WAIT_INTERVALS
        clearTimeout(timer)
        timer = setTimeout(() => void run(), Math.max(0, Math.min(next, latest) - now))
    }

    return { change, cancel }
}
