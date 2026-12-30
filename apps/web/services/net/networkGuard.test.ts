// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const MODEL = 'https://huggingface.co/model/resolve/main/config.json'

/** A request that stays open until its signal ends it, like a long download. */
const untilAborted = (signal?: AbortSignal | null): Promise<never> =>
    new Promise((_resolve, reject) => {
        signal?.addEventListener('abort', () => reject(signal.reason), { once: true })
    })

const nativeFetch = vi.fn<typeof fetch>()
const nativeAdd = vi.fn<(request: RequestInfo | URL) => Promise<void>>()

/** A fresh `Cache` whose methods live on the prototype, as in a browser. */
const fakeCacheClass = () => {
    class FakeCache {}
    Object.assign(FakeCache.prototype, {
        add: (request: RequestInfo | URL) => nativeAdd(request),
        addAll: () => Promise.reject(new Error('the native addAll must not be used')),
    })
    return FakeCache
}

const openCache = (): Cache => new Cache()

const install = async () => {
    const mode = await import('@/services/localOnlyModeService')
    const { installNetworkGuard } = await import('./networkGuard')
    installNetworkGuard()
    return mode
}

describe('network guard (GH #1079)', () => {
    beforeEach(() => {
        vi.resetModules()
        nativeFetch.mockReset().mockResolvedValue(new Response('ok'))
        nativeAdd.mockReset().mockResolvedValue()
        vi.stubGlobal('fetch', nativeFetch)
        vi.stubGlobal('Cache', fakeCacheClass())
        vi.stubGlobal('location', { origin: 'https://app.example' })
    })

    afterEach(() => {
        vi.unstubAllGlobals()
    })

    it('sends public requests while the mode is off', async () => {
        await install()
        await expect(fetch(MODEL)).resolves.toBeInstanceOf(Response)
        await openCache().add(MODEL)
        expect(nativeFetch).toHaveBeenCalledOnce()
        expect(nativeAdd).toHaveBeenCalledOnce()
    })

    it('refuses a library request to a public host while the mode is on', async () => {
        const { setLocalOnlyMode } = await install()
        setLocalOnlyMode(true)
        await expect(fetch(new Request(MODEL))).rejects.toThrow('Blocked by Local-Only Mode')
        await expect(openCache().add(MODEL)).rejects.toThrow('Blocked by Local-Only Mode')
        await expect(openCache().addAll([MODEL])).rejects.toThrow('Blocked by Local-Only Mode')
        expect(nativeFetch).not.toHaveBeenCalled()
        expect(nativeAdd).not.toHaveBeenCalled()
    })

    it.each([
        'https://app.example/models/plant.onnx',
        'blob:https://app.example/1',
        'data:text/plain,x',
        'http://ipc.localhost/plugin',
        'ipc://localhost/plugin',
    ])('lets %s pass unchanged while the mode is on', async (url) => {
        const { setLocalOnlyMode } = await install()
        setLocalOnlyMode(true)
        const init = { method: 'POST' }
        await fetch(url, init)
        expect(nativeFetch).toHaveBeenCalledExactlyOnceWith(url, init)
    })

    it('aborts requests under way when the mode is switched on', async () => {
        nativeFetch.mockImplementation((_input, init) => untilAborted(init?.signal))
        nativeAdd.mockImplementation((request) =>
            untilAborted(request instanceof Request ? request.signal : undefined),
        )
        const { setLocalOnlyMode } = await install()
        const requests = Promise.allSettled([fetch(MODEL), openCache().add(MODEL)])
        setLocalOnlyMode(true)
        for (const result of await requests) {
            expect(result).toMatchObject({
                status: 'rejected',
                reason: { name: 'EgressBlockedError' },
            })
        }
    })

    it('aborts a response whose body is still arriving', async () => {
        const { setLocalOnlyMode } = await install()
        await fetch(MODEL)
        const signal = nativeFetch.mock.calls[0]?.[1]?.signal
        expect(signal?.aborted).toBe(false)
        setLocalOnlyMode(true)
        expect(signal?.aborted).toBe(true)
    })

    it.each([true, false])("keeps the caller's own abort (AbortSignal.any: %s)", async (hasAny) => {
        if (!hasAny) vi.stubGlobal('AbortSignal', { any: undefined })
        nativeFetch.mockImplementation((_input, init) => untilAborted(init?.signal))
        await install()
        const own = new AbortController()
        const request = fetch(MODEL, { signal: own.signal })
        own.abort(new Error('cancelled by the user'))
        await expect(request).rejects.toThrow('cancelled by the user')
    })

    it('allows requests again after the mode is switched off', async () => {
        const { setLocalOnlyMode } = await install()
        setLocalOnlyMode(true)
        setLocalOnlyMode(false)
        await expect(fetch(MODEL)).resolves.toBeInstanceOf(Response)
        expect(nativeFetch.mock.calls[0]?.[1]?.signal?.aborted).toBe(false)
    })
})
