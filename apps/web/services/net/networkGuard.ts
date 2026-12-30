import { isLocalOnlyMode, onLocalOnlyModeChange } from '@/services/localOnlyModeService'
import { classifyDestination, EgressBlockedError, isStoppedByLocalOnly } from './egress'

/**
 * The last barrier of Local-Only Mode in one page or worker (GH #1079).
 *
 * Callers of ours go through egress.ts. Libraries do not: Transformers.js calls
 * `fetch`, WebLLM calls `Cache.add`, and neither lets us stop every request it
 * makes. So both functions are wrapped where they live. While the mode is on, a
 * request to a public host is refused; one already under way when the mode is
 * switched on is aborted, also while its body is still arriving.
 *
 * Requests to the app's own host, inline URLs and private hosts pass, but may
 * not be redirected while the mode is on. Those already sent are never aborted: the desktop
 * app talks to its native side through `ipc://localhost` and
 * `http://ipc.localhost`, and a lost answer could repeat a command. Not covered: WebSocket (the MQTT clients check the
 * gate themselves), images and the service worker, which has its own scope.
 */

type FetchInput = Parameters<typeof fetch>[0]

/** Aborted when the mode is switched on; replaced when it is switched off. */
let openSession = new AbortController()
let installed = false

const urlOf = (input: FetchInput): string => (input instanceof Request ? input.url : String(input))

const isPublic = (input: FetchInput): boolean => classifyDestination(urlOf(input)) === 'public'

/** Follows the first of two signals, for browsers without `AbortSignal.any`. */
const followBoth = (first: AbortSignal, second: AbortSignal): AbortSignal => {
    const both = new AbortController()
    for (const signal of [first, second]) {
        if (signal.aborted) both.abort(signal.reason)
        // Bound to its own result, so an abort of either one removes both listeners.
        signal.addEventListener('abort', () => both.abort(signal.reason), { signal: both.signal })
    }
    return both.signal
}

const withSession = (own: AbortSignal | null | undefined, session: AbortSignal): AbortSignal => {
    if (!own) return session
    return typeof AbortSignal.any === 'function'
        ? AbortSignal.any([own, session])
        : followBoth(own, session)
}

const signalOf = (input: FetchInput, init?: RequestInit): AbortSignal | null | undefined => {
    if (init?.signal !== undefined) return init.signal
    return input instanceof Request ? input.signal : undefined
}

type NativeFetch = typeof fetch

/** Sends a public request that ends when the mode is switched on. */
const sendWhileAllowed = async (
    nativeFetch: NativeFetch,
    input: FetchInput,
    init?: RequestInit,
): Promise<Response> => {
    if (isLocalOnlyMode()) throw new EgressBlockedError(urlOf(input))
    const session = openSession.signal
    try {
        return await nativeFetch(input, {
            ...init,
            signal: withSession(signalOf(input, init), session),
        })
    } catch (error) {
        throw session.aborted ? new EgressBlockedError(urlOf(input)) : error
    }
}

const guardFetch = (nativeFetch: NativeFetch): void => {
    globalThis.fetch = (input, init) => {
        if (isPublic(input)) return sendWhileAllowed(nativeFetch, input, init)
        // Only the first URL was checked, so a redirect to another host is refused.
        return nativeFetch(input, isLocalOnlyMode() ? { ...init, redirect: 'error' } : init)
    }
}

/** Like the native methods: only a GET over http(s) can be stored. */
const cacheableRequest = (input: RequestInfo | URL): Request => {
    const request = new Request(input)
    if (request.method !== 'GET' || !/^https?:/u.test(request.url)) {
        throw new TypeError(`Cannot cache a ${request.method} request to this address`)
    }
    return request
}

const fetchForCache = async (request: Request): Promise<Response> => {
    const response = await globalThis.fetch(request)
    if (!response.ok) throw new TypeError(`Request failed with status ${response.status}`)
    return response
}

/** An aborted body makes `put` fail with a plain AbortError, and nothing is stored. */
const store = async (cache: Cache, request: Request, response: Response): Promise<void> => {
    try {
        await cache.put(request, response)
    } catch (error) {
        throw isStoppedByLocalOnly(error) ? new EgressBlockedError(request.url) : error
    }
}

/**
 * `Cache.add` and `addAll` as guarded fetch and put: the native ones need not
 * follow the signal of their request, so they could not be stopped. Nothing is
 * written before every file of a batch has answered well. Unlike the native
 * addAll, a connection lost after that can leave the finished files behind.
 */
const guardCacheDownloads = (): void => {
    if (typeof Cache === 'undefined') return
    const addAll = async (cache: Cache, inputs: Iterable<RequestInfo | URL>): Promise<void> => {
        const requests = [...inputs].map(cacheableRequest)
        const files = await Promise.all(
            requests.map(async (request) => ({ request, response: await fetchForCache(request) })),
        )
        await Promise.all(files.map(({ request, response }) => store(cache, request, response)))
    }
    Cache.prototype.add = function (this: Cache, input: RequestInfo | URL) {
        return addAll(this, [input])
    }
    Cache.prototype.addAll = function (this: Cache, inputs: Iterable<RequestInfo>) {
        return addAll(this, inputs)
    }
}

/** Installs the barrier once; call it before any library can send a request. */
export const installNetworkGuard = (): void => {
    if (installed) return
    installed = true
    onLocalOnlyModeChange((enabled) => {
        if (enabled) {
            openSession.abort(new DOMException('Local-Only Mode was switched on', 'AbortError'))
        } else {
            openSession = new AbortController()
        }
    })
    const nativeFetch = globalThis.fetch.bind(globalThis)
    guardFetch(nativeFetch)
    guardCacheDownloads()
}
