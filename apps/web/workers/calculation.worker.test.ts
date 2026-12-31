import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

describe('calculation.worker', () => {
    let handler: ((e: MessageEvent) => void) | null = null
    let postMessageSpy: ReturnType<typeof vi.spyOn>

    beforeEach(async () => {
        vi.resetModules()
        const origOnMessage = Object.getOwnPropertyDescriptor(globalThis, 'onmessage')
        Object.defineProperty(self, 'onmessage', {
            set(fn: (e: MessageEvent) => void) {
                handler = fn
                if (origOnMessage?.set) origOnMessage.set.call(self, fn)
            },
            get() {
                return handler
            },
            configurable: true,
        })
        postMessageSpy = vi.spyOn(self, 'postMessage').mockImplementation(() => undefined)
        await import('./calculation.worker')
    })

    afterEach(() => {
        postMessageSpy.mockRestore()
    })

    it('computes SIMULATE_TRANSPIRATION daily water in mL/m2/day without dividing by 1000 twice', () => {
        expect(handler).toBeTypeOf('function')
        handler?.(
            new MessageEvent('message', {
                data: {
                    messageId: 'transpiration-1',
                    type: 'SIMULATE_TRANSPIRATION',
                    payload: { vpd: 1.0, gsmmol: 200, lai: 3, hoursPerDay: 18 },
                },
            }),
        )

        expect(postMessageSpy).toHaveBeenCalledWith(
            expect.objectContaining({
                messageId: 'transpiration-1',
                success: true,
                data: expect.objectContaining({
                    leafCurve: expect.arrayContaining([
                        expect.objectContaining({ day: 0, value: 1.97 }),
                    ]),
                    canopyCurve: expect.arrayContaining([
                        expect.objectContaining({ day: 0, value: 5.91 }),
                    ]),
                    dailyWaterCurve: expect.arrayContaining([
                        expect.objectContaining({ day: 0, value: 6899 }),
                    ]),
                }),
            }),
        )
    })
})
