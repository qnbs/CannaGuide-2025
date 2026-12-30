// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const MODEL = 'https://huggingface.co/model/resolve/main/config.json'

/** A request that stays open until its signal ends it, like a long download. */
const untilAborted = (signal?: AbortSignal | null): Promise<never> =>
    new Promise((_resolve, reject) => {
        signal?.addEventListener('abort', () => reject(signal.reason), { once: true })
    })

const nativeFetch = vi.fn<typeof fetch>()
/** URLs whose body arrived completely, as `Cache.put` would store them. */
const stored: string[] = []

/** A fresh `Cache` whose methods live on the prototype, as in a browser. */
const fakeCacheClass = () => {
    class FakeCache {}
    Object.assign(FakeCache.prototype, {
        put: async (request: Request, response: Response) => {
            await response.arrayBuffer()
            stored.push(request.url)
        },
        add: () => Promise.reject(new Error('the native add must not be used')),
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
        stored.length = 0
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
        expect(nativeFetch).toHaveBeenCalledTimes(2)
        expect(stored).toEqual([MODEL])
    })

    it('refuses a library request to a public host while the mode is on', async () => {
        const { setLocalOnlyMode } = await install()
        setLocalOnlyMode(true)
        await expect(fetch(new Request(MODEL))).rejects.toThrow('Blocked by Local-Only Mode')
        await expect(openCache().add(MODEL)).rejects.toThrow('Blocked by Local-Only Mode')
        await expect(openCache().addAll([MODEL])).rejects.toThrow('Blocked by Local-Only Mode')
        expect(nativeFetch).not.toHaveBeenCalled()
        expect(stored).toEqual([])
    })

    it.each([
        'https://app.example/models/plant.onnx',
        'blob:https://app.example/1',
        'data:text/plain,x',
        'http://ipc.localhost/plugin',
        'ipc://localhost/plugin',
    ])('lets %s pass while the mode is on, but not redirect', async (url) => {
        const { setLocalOnlyMode } = await install()
        setLocalOnlyMode(true)
        await fetch(url, { method: 'POST' })
        expect(nativeFetch).toHaveBeenCalledExactlyOnceWith(url, {
            method: 'POST',
            redirect: 'error',
        })
    })

    it('aborts requests under way when the mode is switched on', async () => {
        nativeFetch.mockImplementation((_input, init) => untilAborted(init?.signal))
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

    it('stores nothing when the mode is switched on while a file for the cache arrives', async () => {
        nativeFetch.mockImplementation((_input, init) =>
            Promise.resolve(
                new Response(
                    new ReadableStream({
                        start: (controller) => {
                            controller.enqueue(new Uint8Array([1]))
                            init?.signal?.addEventListener('abort', () =>
                                controller.error(init.signal?.reason),
                            )
                        },
                    }),
                ),
            ),
        )
        const { setLocalOnlyMode } = await install()
        const download = openCache().add(MODEL)
        const outcome = expect(download).rejects.toThrow('Blocked by Local-Only Mode')
        await vi.waitFor(() => expect(nativeFetch).toHaveBeenCalledOnce())
        setLocalOnlyMode(true)
        await outcome
        expect(stored).toEqual([])
    })

    it('does not cache an error page, like the native add', async () => {
        nativeFetch.mockResolvedValue(new Response('not found', { status: 404 }))
        await install()
        await expect(openCache().add(MODEL)).rejects.toThrow(TypeError)
        expect(stored).toEqual([])
    })

    it('writes nothing when one file of a batch fails, like the native addAll', async () => {
        const failing = 'https://huggingface.co/missing.json'
        nativeFetch.mockImplementation((input) => {
            const { url } = input instanceof Request ? input : new Request(input)
            return Promise.resolve(new Response('x', { status: url === failing ? 404 : 200 }))
        })
        await install()
        await expect(openCache().addAll([MODEL, failing])).rejects.toThrow('status 404')
        expect(stored).toEqual([])
    })

    it('sends nothing for a request that a cache cannot hold', async () => {
        await install()
        const post = new Request(MODEL, { method: 'POST' })
        await expect(openCache().add(post)).rejects.toThrow(TypeError)
        await expect(openCache().add('data:text/plain,x')).rejects.toThrow(TypeError)
        expect(nativeFetch).not.toHaveBeenCalled()
    })

    it('leaves no listener behind when a request is cancelled, without AbortSignal.any', async () => {
        vi.stubGlobal('AbortSignal', { any: undefined })
        const added = vi.spyOn(EventTarget.prototype, 'addEventListener')
        nativeFetch.mockImplementation((_input, init) => untilAborted(init?.signal))
        await install()
        const cancel = new AbortController()
        const request = fetch(MODEL, { signal: cancel.signal })
        cancel.abort(new Error('cancelled'))
        await expect(request).rejects.toThrow('cancelled')

        const forwarding = added.mock.calls.filter(
            ([, , options]) => typeof options === 'object' && options.signal,
        )
        expect(forwarding).toHaveLength(2)
        for (const [, , options] of forwarding) {
            expect(options).toMatchObject({ signal: { aborted: true } })
        }
        added.mockRestore()
    })

    it("caches the app's own files while the mode is on", async () => {
        const { setLocalOnlyMode } = await install()
        setLocalOnlyMode(true)
        await openCache().add('https://app.example/icon.png')
        expect(stored).toEqual(['https://app.example/icon.png'])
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
