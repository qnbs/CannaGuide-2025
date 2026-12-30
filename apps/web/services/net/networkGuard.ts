import { isLocalOnlyMode, onLocalOnlyModeChange } from '@/services/localOnlyModeService'
import { classifyDestination, EgressBlockedError } from './egress'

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
 * not be redirected while the mode is on. They are never aborted: the desktop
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
        signal.addEventListener('abort', () => both.abort(signal.reason), { once: true })
    }
    return both.signal
}

const withSession = (own: AbortSignal | null | undefined, session: AbortSignal): AbortSignal => {
    if (!own) return session
    return typeof AbortSignal.any === 'function'
        ? AbortSignal.any([own, session])
        : followBoth(own, session)
}

/** Sends a public request that ends when the mode is switched on. */
const sendWhileAllowed = async <T>(
    input: FetchInput,
    own: AbortSignal | null | undefined,
    send: (signal: AbortSignal) => Promise<T>,
): Promise<T> => {
    if (isLocalOnlyMode()) throw new EgressBlockedError(urlOf(input))
    const session = openSession.signal
    try {
        return await send(withSession(own, session))
    } catch (error) {
        throw session.aborted ? new EgressBlockedError(urlOf(input)) : error
    }
}

const signalOf = (input: FetchInput, init?: RequestInit): AbortSignal | null | undefined => {
    if (init?.signal !== undefined) return init.signal
    return input instanceof Request ? input.signal : undefined
}

type NativeFetch = typeof fetch

const guardFetch = (nativeFetch: NativeFetch): void => {
    globalThis.fetch = (input, init) => {
        if (isPublic(input)) {
            return sendWhileAllowed(input, signalOf(input, init), (signal) =>
                nativeFetch(input, { ...init, signal }),
            )
        }
        // Only the first URL was checked, so a redirect to another host is refused.
        return nativeFetch(input, isLocalOnlyMode() ? { ...init, redirect: 'error' } : init)
    }
}

/**
 * `Cache.add` as fetch and put: the native one need not follow the signal of
 * its request, so it could not be stopped. An aborted body makes `put` fail,
 * and nothing is stored. `put` itself refuses partial responses.
 */
const guardCacheDownloads = (nativeFetch: NativeFetch): void => {
    if (typeof Cache === 'undefined') return
    const add = async function (this: Cache, input: RequestInfo | URL): Promise<void> {
        const request = new Request(input)
        const store = async (response: Response): Promise<void> => {
            if (!response.ok) throw new TypeError(`Request failed with status ${response.status}`)
            await this.put(request, response)
        }
        if (isPublic(request)) {
            await sendWhileAllowed(request, request.signal, async (signal) =>
                store(await nativeFetch(request, { signal })),
            )
        } else {
            await store(await globalThis.fetch(request))
        }
    }
    Cache.prototype.add = add
    // Like the native addAll it fails as a whole, but may leave finished files behind.
    Cache.prototype.addAll = async function (this: Cache, inputs: Iterable<RequestInfo>) {
        await Promise.all([...inputs].map((input) => add.call(this, input)))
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
    guardCacheDownloads(nativeFetch)
}
