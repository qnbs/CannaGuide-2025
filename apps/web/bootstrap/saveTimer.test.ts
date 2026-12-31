import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createSaveTimer } from './saveTimer'

const INTERVAL = 1500

describe('createSaveTimer', () => {
    const save = vi.fn(() => Promise.resolve())
    let timer: ReturnType<typeof createSaveTimer>

    beforeEach(async () => {
        vi.useFakeTimers()
        save.mockClear()
        timer = createSaveTimer(save)
        await vi.advanceTimersByTimeAsync(10_000)
    })

    afterEach(() => {
        vi.useRealTimers()
    })

    const changeEvery = async (ms: number, times: number) => {
        for (let i = 0; i < times; i += 1) {
            timer.change(INTERVAL)
            await vi.advanceTimersByTimeAsync(ms)
        }
    }

    it('saves a single change almost at once', async () => {
        timer.change(INTERVAL)
        await vi.advanceTimersByTimeAsync(249)
        expect(save).not.toHaveBeenCalled()
        await vi.advanceTimersByTimeAsync(1)
        expect(save).toHaveBeenCalledOnce()
    })

    it('puts the changes of one tap into one save', async () => {
        await changeEvery(10, 5)
        await vi.advanceTimersByTimeAsync(INTERVAL)
        expect(save).toHaveBeenCalledOnce()
    })

    it('keeps the interval from one save to the next', async () => {
        timer.change(INTERVAL)
        await vi.advanceTimersByTimeAsync(300)
        timer.change(INTERVAL)
        await vi.advanceTimersByTimeAsync(INTERVAL - 100)
        expect(save).toHaveBeenCalledOnce()
        await vi.advanceTimersByTimeAsync(100)
        expect(save).toHaveBeenCalledTimes(2)
    })

    it('saves changes that never pause', async () => {
        await changeEvery(100, 130)
        expect(save).toHaveBeenCalledTimes(2)
    })

    it('counts the interval from the end of a slow save', async () => {
        let finish: () => void = () => undefined
        save.mockImplementationOnce(() => new Promise<void>((resolve) => (finish = resolve)))
        timer.change(INTERVAL)
        await vi.advanceTimersByTimeAsync(3000)
        finish()
        await vi.advanceTimersByTimeAsync(0)
        timer.change(INTERVAL)
        await vi.advanceTimersByTimeAsync(INTERVAL - 1)
        expect(save).toHaveBeenCalledOnce()
        await vi.advanceTimersByTimeAsync(1)
        expect(save).toHaveBeenCalledTimes(2)
    })

    it('waits an interval after the start of the app', async () => {
        const fresh = createSaveTimer(save)
        fresh.change(INTERVAL)
        await vi.advanceTimersByTimeAsync(INTERVAL - 1)
        expect(save).not.toHaveBeenCalled()
        await vi.advanceTimersByTimeAsync(1)
        expect(save).toHaveBeenCalledOnce()
    })

    it('saves nothing after a cancel', async () => {
        timer.change(INTERVAL)
        timer.cancel()
        await vi.advanceTimersByTimeAsync(10_000)
        expect(save).not.toHaveBeenCalled()
    })

    it('never overlaps saves when changes arrive during a slow save', async () => {
        let finish: () => void = () => undefined
        save.mockImplementationOnce(() => new Promise<void>((resolve) => (finish = resolve)))
        timer.change(INTERVAL)
        await vi.advanceTimersByTimeAsync(250)
        expect(save).toHaveBeenCalledOnce()

        // Change arrives while the first save is still in flight longer than the interval.
        await vi.advanceTimersByTimeAsync(1000)
        timer.change(INTERVAL)
        await vi.advanceTimersByTimeAsync(INTERVAL * 2)
        expect(save).toHaveBeenCalledOnce()

        // After the slow save ends, the follow-up save waits and then runs once.
        finish()
        await vi.advanceTimersByTimeAsync(INTERVAL)
        expect(save).toHaveBeenCalledTimes(2)
    })

    it('keeps pacing and swallows rejections when save rejects', async () => {
        save.mockRejectedValueOnce(new Error('disk full'))
        timer.change(INTERVAL)
        await vi.advanceTimersByTimeAsync(250)
        expect(save).toHaveBeenCalledOnce()

        timer.change(INTERVAL)
        await vi.advanceTimersByTimeAsync(INTERVAL - 1)
        expect(save).toHaveBeenCalledOnce()
        await vi.advanceTimersByTimeAsync(1)
        expect(save).toHaveBeenCalledTimes(2)
    })

    it('updates pacing when flushed on hide so a quick return does not bypass the interval', async () => {
        await timer.flush()
        expect(save).toHaveBeenCalledOnce()

        timer.change(INTERVAL)
        await vi.advanceTimersByTimeAsync(INTERVAL - 1)
        expect(save).toHaveBeenCalledOnce()
        await vi.advanceTimersByTimeAsync(1)
        expect(save).toHaveBeenCalledTimes(2)
    })

    it('queues one follow-up save when flushed while a save is already running', async () => {
        let finish: () => void = () => undefined
        save.mockImplementationOnce(() => new Promise<void>((resolve) => (finish = resolve)))
        timer.change(INTERVAL)
        await vi.advanceTimersByTimeAsync(250)
        expect(save).toHaveBeenCalledOnce()

        await timer.flush()
        expect(save).toHaveBeenCalledOnce()

        finish()
        await vi.advanceTimersByTimeAsync(0)
        expect(save).toHaveBeenCalledTimes(2)
    })
})
