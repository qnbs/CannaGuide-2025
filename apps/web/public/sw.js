/**
 * Service worker — single source for runtime fetch caching (vite-plugin-pwa injectManifest).
 * Do not duplicate routes via `workbox.runtimeCaching` in vite.config without verifying
 * injectManifest merge behavior (risk of conflicting handlers).
 * Deployment matrix: docs/distribution.md · PWA governance: .cursor/rules/204-pwa-cache-and-sw.mdc
 */
// Cache version is derived from the precache manifest hash to auto-bust on every deploy.
// __WB_MANIFEST changes per build, so we derive a simple hash from its content.
const workboxManifest = self.__WB_MANIFEST || []
const MANIFEST_HASH =
    workboxManifest.length > 0
        ? workboxManifest
              .reduce((acc, entry) => {
                  const rev = typeof entry === 'string' ? entry : entry.revision || entry.url
                  let h = acc
                  for (let i = 0; i < rev.length; i += 1) {
                      h = ((h << 5) - h + rev.charCodeAt(i)) | 0
                  }
                  return h
              }, 0)
              .toString(36)
        : 'dev'
const CACHE_NAME = `cannaguide-${MANIFEST_HASH}-pwa-cache`
const IMAGE_CACHE_NAME = `cannaguide-${MANIFEST_HASH}-image-cache`
// Versioned (NOT manifest-hashed) so ML model bytes survive app deploys.
// Bump the suffix when the model selection logic changes incompatibly.
const ML_MODEL_CACHE_NAME = 'cannaguide-ml-models-v1'
const API_HOSTNAMES = new Set(['generativelanguage.googleapis.com', 'googleapis.com'])

// The desktop shell serves the bundle from tauri.localhost on Windows and updates through
// its signed updater, so a service worker there is only a second cache in front of the
// app. It answers a start network-first from its own context and can fall back to the
// offline page with no app code (GH #931). A worker that finds itself in the shell caches
// nothing, handles no request and unregisters once it is active. The page no longer
// registers one there (bootstrap/serviceWorker.ts); this heals a profile an older build
// left one in, where no app code may run to remove it.
const IS_DESKTOP_SHELL = self.location.hostname === 'tauri.localhost'

// Allowlisted CDN hosts from which ML model artefacts are fetched.
// Mirrors `connect-src` in `apps/desktop/src-tauri/tauri.conf.json` and
// the production CSP in `apps/web/securityHeaders.ts`.
const ML_MODEL_HOSTS = new Set([
    'huggingface.co',
    'cdn-lfs.huggingface.co',
    'cdn-lfs.hf.co',
    // huggingface.co 302-redirects model binaries here (Xet storage, GH #634).
    'us.aws.cdn.hf.co',
    'huggingfaceusercontent.com',
    'cdn.jsdelivr.net',
])

const ML_MODEL_EXTENSIONS = ['.onnx', '.safetensors', '.bin', '.wasm', '.json', '.pt']

// Same-origin copy of the ONNX Runtime wasm that transformers.js runs (GH #585).
// The directory is versioned (`ort-1.14.0/`) and its files never change, so they
// take the cache-first ML cache the jsDelivr copy used before: offline after
// first use, and no 10 MiB background revalidation on every load.
const TRANSFORMERS_ORT_WASM_PATH = /\/ort-\d+\.\d+\.\d+\/ort-wasm[\w-]*\.wasm$/

// Maximum cached ML model artefacts before LRU pruning kicks in. ONNX models
// can be 30-150 MB each; cap entries -- not bytes -- and rely on the global
// 200 MB quota gate above for hard pressure.
const ML_MODEL_CACHE_MAX_ENTRIES = 16

// P-04 Resolution: AI API responses are POST requests and are filtered out by the
// GET-only guard below.  Application-level caching via localAiCacheService (IndexedDB,
// 256 entries, 7d TTL) and RTK Query already handles AI response caching with proper
// invalidation.  Adding SW-level cache for API responses would create stale-data risk
// without benefit.  Current strategies are optimal:
//   - Navigation:        Network-First (fresh HTML, offline fallback)
//   - Hashed Vite assets: Cache-First (immutable content-hashed bundles)
//   - Images:            Cache-First with 150-entry cap
//   - Everything else:   Stale-While-Revalidate (JSON, non-hashed assets)

const APP_SHELL_URLS = ['./', './index.html', './manifest.json', './icon.svg', './favicon.ico']

// THIRD_PARTY_URLS: The app is Vite-bundled; all dependencies are self-hosted in /assets/.
// No external CDN URLs need to be pre-cached.
const THIRD_PARTY_URLS = []

// Workbox injects the precache manifest into __WB_MANIFEST at build time.
// The variable must appear exactly once for workbox-build's injectManifest to work.
// (referenced above in MANIFEST_HASH derivation)
const workboxUrls = workboxManifest.map((entry) => (typeof entry === 'string' ? entry : entry.url))
const urlsToCache = [...new Set([...APP_SHELL_URLS, ...THIRD_PARTY_URLS, ...workboxUrls])]
const IMAGE_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.webp', '.avif', '.gif', '.svg', '.ico']

// --- BACKGROUND SYNC CONSTANTS ---
const DB_NAME = 'CannaGuideDB'
const DB_VERSION = 4
const OFFLINE_ACTIONS_STORE = 'offline_actions'
const REPLAY_ACTION_PROBE_TYPE = 'REPLAY_OFFLINE_ACTION_PROBE'
const REPLAY_ACTION_READY_ACK_TYPE = 'REPLAY_OFFLINE_ACTION_READY_ACK'
const REPLAY_ACTION_ACK_TYPE = 'REPLAY_OFFLINE_ACTION_ACK'
const REPLAY_ACTION_ACK_TIMEOUT_MS = 5000

function isApplicationWindowClient(client) {
    try {
        const scope = new URL(self.registration.scope)
        const url = new URL(client.url)
        const scopePath = scope.pathname.endsWith('/') ? scope.pathname : `${scope.pathname}/`
        return (
            url.origin === scope.origin &&
            (url.pathname === scope.pathname || url.pathname.startsWith(scopePath))
        )
    } catch {
        return false
    }
}

function orderReplayClients(clients) {
    return clients
        .filter(isApplicationWindowClient)
        .sort(
            (left, right) =>
                Number(right.focused === true) - Number(left.focused === true) ||
                Number(right.visibilityState === 'visible') -
                    Number(left.visibilityState === 'visible'),
        )
}

function requestReplayReadiness(client, queueId) {
    return new Promise((resolve) => {
        const channel = new MessageChannel()
        let settled = false
        const finish = (ready) => {
            if (settled) return
            settled = true
            clearTimeout(timeoutId)
            channel.port1.close()
            resolve(ready)
        }
        const timeoutId = setTimeout(() => finish(false), REPLAY_ACTION_ACK_TIMEOUT_MS)

        channel.port1.onmessage = (event) => {
            const acknowledgement = event.data
            finish(
                acknowledgement?.type === REPLAY_ACTION_READY_ACK_TYPE &&
                    acknowledgement.queueId === queueId &&
                    acknowledgement.ready === true,
            )
        }
        channel.port1.onmessageerror = () => finish(false)

        try {
            client.postMessage({ type: REPLAY_ACTION_PROBE_TYPE, queueId }, [channel.port2])
        } catch {
            finish(false)
        }
    })
}
// Note: This app is client-only (no backend). Background sync asks one open client to
// replay each queued action locally and waits for persisted-state acknowledgement.
const REMINDER_DB_NAME = 'CannaGuideReminderDB'
const REMINDER_DB_VERSION = 2
const REMINDER_STORE = 'grow_reminders'
const REMINDER_CONSENT_STORE = 'notification_consent'
const REMINDER_CONSENT_ID = 'grow-reminders'
const REMINDER_COOLDOWN_MS = 4 * 60 * 60 * 1000
let reminderEventQueue = Promise.resolve()

const offlineFallback = new Response(
    `
<!DOCTYPE html>
<html lang="en" style="height: 100%;">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Offline - CannaGuide 2025</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      background-color: #0F172A;
      color: #CBD5E1;
      text-align: center;
      padding: 50px;
      margin: 0;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      height: 100%;
    }
    h1 { color: #fff; }
    svg { width: 80px; height: 80px; margin-bottom: 20px; color: #4ade80; }
  </style>
</head>
<body>
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
    <defs>
        <linearGradient id="cannaGuideLeafGradient" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" style="stop-color: rgb(74, 222, 128)"></stop>
            <stop offset="100%" style="stop-color: rgb(16, 185, 129)"></stop>
        </linearGradient>
    </defs>
    <path stroke-linecap="round" stroke-linejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"></path>
    <g transform="translate(5.2, 5.2) scale(0.6)">
        <path fill="url(#cannaGuideLeafGradient)" stroke="none" d="M20.21,12.79a.78.78,0,0,0,0-1.11,5.27,5.27,0,0,1-3.79-3.79.78.78,0,0,0-1.11,0L12,11.16,8.69,7.89a.78.78,0,0,0-1.11,0A5.27,5.27,0,0,1,3.79,11.68a.78.78,0,0,0,0,1.11L7.06,16a.79.79,0,0,0,1.11,0,3.15,3.15,0,0,0,4.46,0,.79.79,0,0,0,1.11,0Z"></path>
        <path fill="url(#cannaGuideLeafGradient)" stroke="none" d="M16.94,16a.79.79,0,0,0,1.11,0L21.42,12a.79.79,0,0,0,0-1.12.78.78,0,0,0-1.11,0L18.05,13.2A5.28,5.28,0,0,1,16.94,16Z"></path>
        <path fill="url(#cannaGuideLeafGradient)" stroke="none" d="M12,21.9a.79.79,0,0,0,.55-.22l3.27-3.27a.78.78,0,0,0-1.11-1.11L12,20,9.29,17.31a.78.78,0,0,0-1.11,1.11L11.45,21.68A.79.79,0,0,0,12,21.9Z"></path>
        <path fill="url(#cannaGuideLeafGradient)" stroke="none" d="M2.58,12a.79.79,0,0,0,0-1.12.78.78,0,0,0-1.11,0L.1,12.21a.78.78,0,0,0,0,1.11.77.77,0,0,0,.55.22.79.79,0,0,0,.56-.22l1.37-1.37A5.28,5.28,0,0,1,2.58,12Z"></path>
    </g>
  </svg>
  <h1>You are offline</h1>
  <p>This page cannot be loaded right now. Please check your internet connection.</p>
  <p>Previously visited pages and data are still available.</p>
</body>
</html>`,
    {
        headers: { 'Content-Type': 'text/html; charset=utf-8' },
    },
)

self.addEventListener('install', (event) => {
    if (IS_DESKTOP_SHELL) {
        // Take over at once: a stale worker would otherwise keep answering the open window
        // until it closes, since nothing there posts SKIP_WAITING. The activate handler then
        // unregisters. The web build still waits for the user to accept an update.
        self.skipWaiting()
        return
    }
    // Do not skipWaiting here. Doing so activates this worker, claims the
    // page, and reloads an open client before the update prompt can run.
    // A client posts { type: 'SKIP_WAITING' } to activate: the first visit
    // does that itself, and an update does it only after the user accepts.
    event.waitUntil(
        caches.open(CACHE_NAME).then(async (cache) => {
            console.debug('[SW] Pre-caching App Shell')

            const results = await Promise.allSettled(
                urlsToCache.map(async (url) => {
                    await cache.add(url)
                }),
            )

            const failedUrls = results
                .map((result, index) => ({ result, url: urlsToCache[index] }))
                .filter(({ result }) => result.status === 'rejected')
                .map(({ url, result }) => ({
                    url,
                    reason: result.status === 'rejected' ? result.reason : null,
                }))

            if (failedUrls.length > 0) {
                console.debug('[SW] App shell caching completed with failures:', failedUrls)
            }
        }),
    )
})

self.addEventListener('activate', (event) => {
    if (IS_DESKTOP_SHELL) {
        // Nothing on the desktop reads this worker's caches any more (the page never opens
        // them), so an older build's shell and model caches are freed before it leaves.
        event.waitUntil(
            caches
                .keys()
                .then((names) =>
                    Promise.all(
                        names
                            .filter((name) => name.startsWith('cannaguide-'))
                            .map((name) => caches.delete(name)),
                    ),
                )
                .catch(() => undefined)
                .then(() => self.registration.unregister()),
        )
        return
    }
    event.waitUntil(
        caches
            .keys()
            .then((cacheNames) => {
                return Promise.all(
                    cacheNames
                        .filter(
                            (cacheName) =>
                                cacheName !== CACHE_NAME &&
                                cacheName !== IMAGE_CACHE_NAME &&
                                cacheName !== ML_MODEL_CACHE_NAME,
                        )
                        .map((cacheName) => {
                            console.debug('[SW] Deleting old cache:', cacheName)
                            return caches.delete(cacheName)
                        }),
                )
            })
            .then(() => pruneIfOverQuota())
            .then(() => {
                console.debug('[SW] New service worker activated, claiming clients.')
                return self.clients.claim()
            }),
    )
})

/**
 * Cache-First handler for large ML model artefacts (ONNX, safetensors, ...).
 *
 * Strategy:
 *   1. If a cached response exists, return it immediately (fully offline).
 *   2. Otherwise fetch from the CDN, store a clone, and prune the cache to
 *      `ML_MODEL_CACHE_MAX_ENTRIES` entries (FIFO -- the oldest key first).
 *   3. On network failure, propagate so the caller (transformers.js / WebLLM)
 *      can apply its own backoff or fallback layer.
 *
 * No `range`-request handling -- HuggingFace CDN responses are full-body and
 * the runtime libraries currently fetch full files. Adding range support is a
 * dedicated v2.0 task once we move to streaming model loading.
 */
async function handleMlModelRequest(request) {
    const cache = await caches.open(ML_MODEL_CACHE_NAME)
    const cached = await cache.match(request)
    if (cached) {
        return cached
    }
    try {
        const networkResponse = await fetch(request)
        if (networkResponse && networkResponse.ok) {
            await cache.put(request, networkResponse.clone())
            // FIFO LRU: when over the cap, drop the oldest keys first.
            const keys = await cache.keys()
            if (keys.length > ML_MODEL_CACHE_MAX_ENTRIES) {
                const overflow = keys.length - ML_MODEL_CACHE_MAX_ENTRIES
                for (let i = 0; i < overflow; i++) {
                    await cache.delete(keys[i])
                }
            }
        }
        return networkResponse
    } catch (error) {
        console.debug('[SW] ML model fetch failed (no cache fallback):', error)
        throw error
    }
}

/**
 * Cache quota management: prune oldest cache entries when storage exceeds 200 MB.
 * Uses navigator.storage.estimate() and iteratively deletes old entries from
 * the main cache until usage drops below the threshold.
 */
const QUOTA_LIMIT_BYTES = 200 * 1024 * 1024 // 200 MB
async function pruneIfOverQuota() {
    if (!navigator.storage || !navigator.storage.estimate) return
    try {
        const estimate = await navigator.storage.estimate()
        const usage = estimate.usage || 0
        if (usage <= QUOTA_LIMIT_BYTES) return

        console.debug(
            `[SW] Storage usage ${Math.round(usage / 1024 / 1024)} MB exceeds 200 MB limit. Pruning caches.`,
        )

        // Prune image cache first (largest)
        const imageCache = await caches.open(IMAGE_CACHE_NAME)
        const imageKeys = await imageCache.keys()
        const deleteCount = Math.min(imageKeys.length, Math.ceil(imageKeys.length * 0.5))
        for (let i = 0; i < deleteCount; i++) {
            await imageCache.delete(imageKeys[i])
        }

        // Next-largest: ML model cache (ONNX/safetensors). Drop the oldest 50%.
        let postPrune = await navigator.storage.estimate()
        if ((postPrune.usage || 0) > QUOTA_LIMIT_BYTES) {
            const mlCache = await caches.open(ML_MODEL_CACHE_NAME)
            const mlKeys = await mlCache.keys()
            const mlDeleteCount = Math.min(mlKeys.length, Math.ceil(mlKeys.length * 0.5))
            for (let i = 0; i < mlDeleteCount; i++) {
                await mlCache.delete(mlKeys[i])
            }
            postPrune = await navigator.storage.estimate()
        }

        // If still over, prune main cache (non-app-shell entries)
        if ((postPrune.usage || 0) > QUOTA_LIMIT_BYTES) {
            const mainCache = await caches.open(CACHE_NAME)
            const mainKeys = await mainCache.keys()
            const appShellSet = new Set(
                APP_SHELL_URLS.map((u) => new URL(u, self.location.origin).href),
            )
            const prunable = mainKeys.filter((k) => !appShellSet.has(k.url))
            const mainDeleteCount = Math.min(prunable.length, Math.ceil(prunable.length * 0.3))
            for (let i = 0; i < mainDeleteCount; i++) {
                await mainCache.delete(prunable[i])
            }
        }
    } catch (err) {
        console.debug('[SW] Quota pruning failed:', err)
    }
}

self.addEventListener('fetch', (event) => {
    if (IS_DESKTOP_SHELL) {
        return
    }

    const { request } = event
    const url = new URL(request.url)

    const isHttpRequest = url.protocol === 'http:' || url.protocol === 'https:'
    if (request.method !== 'GET' || !isHttpRequest) {
        return
    }

    if (API_HOSTNAMES.has(url.hostname)) {
        return
    }

    // ML model CDN fetches: cache-first with capped LRU eviction.
    // Runs BEFORE the same-origin guard so HuggingFace artefacts persist
    // across reloads and survive the offline mode.
    if (
        ML_MODEL_HOSTS.has(url.hostname) &&
        ML_MODEL_EXTENSIONS.some((ext) => url.pathname.toLowerCase().endsWith(ext))
    ) {
        event.respondWith(handleMlModelRequest(request))
        return
    }

    if (url.origin !== self.location.origin) {
        return
    }

    if (TRANSFORMERS_ORT_WASM_PATH.test(url.pathname)) {
        event.respondWith(handleMlModelRequest(request))
        return
    }

    const isImageRequest =
        request.destination === 'image' ||
        IMAGE_EXTENSIONS.some((extension) => url.pathname.toLowerCase().endsWith(extension))

    if (isImageRequest) {
        // Cache-First for images – essential for poor-connectivity environments
        event.respondWith(
            caches.open(IMAGE_CACHE_NAME).then(async (cache) => {
                const cachedResponse = await cache.match(request)
                if (cachedResponse) {
                    return cachedResponse
                }

                try {
                    const networkResponse = await fetch(request)
                    if (networkResponse && networkResponse.status === 200) {
                        cache.put(request, networkResponse.clone())

                        // Adaptive image cache limit based on device memory.
                        // High-memory devices cache more, low-memory devices less.
                        const keys = await cache.keys()
                        const deviceMem = navigator.deviceMemory || 4
                        const MAX_IMAGE_CACHE_ENTRIES =
                            deviceMem >= 8 ? 300 : deviceMem >= 4 ? 150 : 75
                        if (keys.length > MAX_IMAGE_CACHE_ENTRIES) {
                            const entriesToDelete = keys.slice(
                                0,
                                keys.length - MAX_IMAGE_CACHE_ENTRIES,
                            )
                            await Promise.all(entriesToDelete.map((key) => cache.delete(key)))
                        }
                    }
                    return networkResponse
                } catch (error) {
                    console.debug('[SW] Image fetch failed:', error)
                    return new Response('', { status: 408 })
                }
            }),
        )
        return
    }

    if (request.mode === 'navigate') {
        // Network-First for navigation – ensures fresh HTML, falls back to cache or offline page
        event.respondWith(
            (async () => {
                try {
                    const networkResponse = await fetch(request)
                    if (
                        networkResponse &&
                        networkResponse.status === 200 &&
                        url.origin === self.location.origin
                    ) {
                        const responseToCache = networkResponse.clone()
                        const cache = await caches.open(CACHE_NAME)
                        cache.put(request, responseToCache).catch(() => {})
                    }
                    return networkResponse
                } catch {
                    const cachedResponse = await caches.match(request)
                    return cachedResponse || offlineFallback
                }
            })(),
        )
        return
    }

    // Cache-First for hashed Vite assets (JS/CSS chunks with content hashes).
    // These are immutable — once cached, they never change. This is critical for
    // offline reliability in environments with poor connectivity (grow rooms, basements).
    //
    // The previous pattern was /\.[a-f0-9]{8,}\.(js|css|woff2?)$/ -- a DOT-separated,
    // lowercase-hex hash. Vite emits `[name]-[hash]` with a base64url-ish hash, e.g.
    // `AboutTab-C3WkehI1.js`, so that pattern matched NOTHING this project builds:
    // the branch was dead and every chunk fell through to stale-while-revalidate,
    // which re-requests immutable files on every load. That also made the precache
    // exclusion of `ai-runtime-*` / `transformers-*` weaker than intended, since
    // those chunks are same-origin and never reach handleMlModelRequest (that route
    // is gated on ML_MODEL_HOSTS, i.e. remote CDNs only).
    //
    // Scoped to /assets/, where Vite puts only hashed output, so the looser charset
    // cannot promote an unhashed file by accident.
    const isHashedAsset =
        url.origin === self.location.origin &&
        url.pathname.includes('/assets/') &&
        /[-.][A-Za-z0-9_-]{8,}\.(js|css|woff2?)$/.test(url.pathname)

    if (isHashedAsset) {
        event.respondWith(
            caches.open(CACHE_NAME).then(async (cache) => {
                const cachedResponse = await cache.match(request)
                if (cachedResponse) {
                    return cachedResponse
                }

                const networkResponse = await fetch(request)
                if (networkResponse && networkResponse.status === 200) {
                    cache.put(request, networkResponse.clone())
                }
                return networkResponse
            }),
        )
        return
    }

    // Stale-while-revalidate for everything else (non-hashed assets, JSON data, etc.).
    // Serves cached content immediately while updating in the background.
    event.respondWith(
        caches.open(CACHE_NAME).then(async (cache) => {
            const cachedResponse = await cache.match(request)

            const fetchPromise = fetch(request)
                .then((networkResponse) => {
                    if (networkResponse && networkResponse.status === 200) {
                        cache.put(request, networkResponse.clone())
                    }
                    return networkResponse
                })
                .catch((error) => {
                    console.debug('[SW] Fetch failed:', error)
                    return cachedResponse || new Response('Network error', { status: 408 })
                })

            return cachedResponse || fetchPromise
        }),
    )
})

self.addEventListener('message', (event) => {
    if (event.origin && event.origin !== self.location.origin) {
        return
    }

    const sourceClient = event.source
    if (!sourceClient || typeof sourceClient.url !== 'string') {
        return
    }

    try {
        const sourceOrigin = new URL(sourceClient.url).origin
        if (sourceOrigin !== self.location.origin) {
            return
        }
    } catch {
        return
    }

    if (event.data && event.data.type === 'SKIP_WAITING') {
        self.skipWaiting()
    }

    if (event.data?.type === 'UPDATE_REMINDERS' && Array.isArray(event.data.payload)) {
        event.waitUntil(
            queueReminderEvent(() =>
                syncReminderDataAndBackgroundSync(event.data.payload, event.data.quietHours),
            ),
        )
    }

    if (
        event.data?.type === 'SET_REMINDER_CONSENT' &&
        typeof event.data.userOptedIn === 'boolean' &&
        (!event.data.userOptedIn || typeof event.data.decisionId === 'string')
    ) {
        event.waitUntil(
            queueReminderEvent(() =>
                setReminderConsentAndBackgroundSync(
                    event.data.userOptedIn,
                    event.data.decisionId ?? null,
                ),
            ),
        )
    }

    if (event.data?.type === 'REQUEST_REMINDER_CHECK') {
        event.waitUntil(queueReminderEvent(notifyDueReminders))
    }
})

// --- BACKGROUND SYNC IMPLEMENTATION ---

/**
 * Opens a connection to the IndexedDB.
 * @returns {Promise<IDBDatabase>}
 */
function openDB() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION)
        request.onerror = () => reject(request.error)
        request.onsuccess = () => resolve(request.result)
        // Migrations are handled by the main app thread.
    })
}

/**
 * Retrieves all queued actions from the offline store.
 * @returns {Promise<any[]>} A promise that resolves with an array of actions, including their DB keys.
 */
async function getQueuedActions() {
    const db = await openDB()
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(OFFLINE_ACTIONS_STORE, 'readonly')
        const store = transaction.objectStore(OFFLINE_ACTIONS_STORE)
        const request = store.getAll()
        const keysRequest = store.getAllKeys()

        let items = []
        let keys = []

        transaction.oncomplete = () => {
            const result = items
                .map((item, index) => ({ id: keys[index], ...item }))
                .filter((item) => item.replayBlocked !== true)
            resolve(result)
        }
        transaction.onerror = () => reject(transaction.error)

        request.onsuccess = () => {
            items = request.result
        }
        keysRequest.onsuccess = () => {
            keys = keysRequest.result
        }
    })
}

/**
 * Deletes a specific action from the queue by its ID.
 * @param {number} id The primary key of the item to delete.
 * @returns {Promise<void>}
 */
async function deleteQueuedAction(id) {
    const db = await openDB()
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(OFFLINE_ACTIONS_STORE, 'readwrite')
        const store = transaction.objectStore(OFFLINE_ACTIONS_STORE)
        store.delete(id)
        transaction.oncomplete = () => resolve()
        transaction.onerror = () => reject(transaction.error)
    })
}

/**
 * Retains a permanently unreplayable action for inspection without retrying it.
 * @param {number} id The primary key of the item to quarantine.
 * @returns {Promise<void>}
 */
async function markQueuedActionBlocked(id) {
    const db = await openDB()
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(OFFLINE_ACTIONS_STORE, 'readwrite')
        const store = transaction.objectStore(OFFLINE_ACTIONS_STORE)
        const request = store.get(id)
        request.onsuccess = () => {
            if (request.result) {
                store.put({ ...request.result, replayBlocked: true }, id)
            }
        }
        request.onerror = () => reject(request.error)
        transaction.oncomplete = () => resolve()
        transaction.onerror = () => reject(transaction.error)
    })
}

function openReminderDB() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(REMINDER_DB_NAME, REMINDER_DB_VERSION)
        request.onerror = () => reject(request.error)
        request.onupgradeneeded = () => {
            const db = request.result
            if (!db.objectStoreNames.contains(REMINDER_STORE)) {
                db.createObjectStore(REMINDER_STORE, { keyPath: 'id' })
            }
            if (!db.objectStoreNames.contains(REMINDER_CONSENT_STORE)) {
                db.createObjectStore(REMINDER_CONSENT_STORE, { keyPath: 'id' })
            }
        }
        request.onsuccess = () => resolve(request.result)
    })
}

function normalizeReminderQuietHours(quietHours) {
    if (
        !quietHours ||
        typeof quietHours.enabled !== 'boolean' ||
        typeof quietHours.start !== 'string' ||
        typeof quietHours.end !== 'string'
    ) {
        return { enabled: false, start: '22:00', end: '07:00' }
    }
    return { enabled: quietHours.enabled, start: quietHours.start, end: quietHours.end }
}

function isWithinReminderQuietHours(start, end, now = new Date()) {
    const toMinutes = (value) => {
        const [rawHours, rawMinutes] = value.split(':')
        if (rawHours === undefined || rawMinutes === undefined) return null
        const hours = Number(rawHours)
        const minutes = Number(rawMinutes)
        if (!Number.isInteger(hours) || !Number.isInteger(minutes)) return null
        if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null
        return hours * 60 + minutes
    }

    const startMinutes = toMinutes(start)
    const endMinutes = toMinutes(end)
    if (startMinutes === null || endMinutes === null) return false
    const currentMinutes = now.getHours() * 60 + now.getMinutes()
    if (startMinutes === endMinutes) return true
    if (startMinutes < endMinutes) {
        return currentMinutes >= startMinutes && currentMinutes < endMinutes
    }
    return currentMinutes >= startMinutes || currentMinutes < endMinutes
}

async function replaceReminders(reminders, quietHours) {
    const db = await openReminderDB()
    return new Promise((resolve, reject) => {
        const tx = db.transaction([REMINDER_STORE, REMINDER_CONSENT_STORE], 'readwrite')
        const store = tx.objectStore(REMINDER_STORE)
        const consentStore = tx.objectStore(REMINDER_CONSENT_STORE)
        const existingRequest = store.getAll()
        const consentRequest = consentStore.get(REMINDER_CONSENT_ID)
        let existingReminders
        let existingConsent
        const replaceWhenReady = () => {
            if (existingReminders === undefined || existingConsent === undefined) return
            const userOptedIn = existingConsent?.userOptedIn === true
            const existingById = new Map(
                existingReminders.map((reminder) => [reminder.id, reminder]),
            )
            const clearRequest = store.clear()
            clearRequest.onsuccess = () => {
                if (userOptedIn) {
                    reminders.forEach((reminder) => {
                        store.put({
                            ...reminder,
                            lastNotifiedAt:
                                existingById.get(reminder.id)?.lastNotifiedAt ??
                                reminder.lastNotifiedAt ??
                                0,
                        })
                    })
                }
                consentStore.put({
                    ...existingConsent,
                    id: REMINDER_CONSENT_ID,
                    userOptedIn,
                    quietHours: normalizeReminderQuietHours(quietHours),
                })
            }
        }

        existingRequest.onsuccess = () => {
            existingReminders = existingRequest.result || []
            replaceWhenReady()
        }
        consentRequest.onsuccess = () => {
            existingConsent = consentRequest.result || {}
            replaceWhenReady()
        }

        tx.oncomplete = () => resolve()
        tx.onerror = () => reject(tx.error)
    })
}

async function setStoredReminderConsent(userOptedIn, decisionId) {
    const db = await openReminderDB()
    return new Promise((resolve, reject) => {
        const tx = db.transaction([REMINDER_STORE, REMINDER_CONSENT_STORE], 'readwrite')
        const store = tx.objectStore(REMINDER_STORE)
        const consentStore = tx.objectStore(REMINDER_CONSENT_STORE)
        const consentRequest = consentStore.get(REMINDER_CONSENT_ID)
        let applied = false
        consentRequest.onsuccess = () => {
            const previous = consentRequest.result || {}
            const hasPreviousDecision =
                typeof previous.decisionId === 'string' && previous.decisionId.length > 0
            if (
                userOptedIn &&
                (!decisionId || (hasPreviousDecision && previous.decisionId !== decisionId))
            ) {
                return
            }
            const saveConsent = () =>
                consentStore.put({
                    ...previous,
                    id: REMINDER_CONSENT_ID,
                    userOptedIn,
                    ...(decisionId ? { decisionId } : {}),
                    quietHours: normalizeReminderQuietHours(previous.quietHours),
                })
            if (userOptedIn) {
                applied = true
                saveConsent()
            } else {
                const clearRequest = store.clear()
                clearRequest.onsuccess = () => {
                    applied = true
                    saveConsent()
                }
            }
        }
        tx.oncomplete = () => resolve(applied)
        tx.onerror = () => reject(tx.error)
    })
}

async function getStoredReminders() {
    const db = await openReminderDB()
    return new Promise((resolve, reject) => {
        const tx = db.transaction(REMINDER_STORE, 'readonly')
        const store = tx.objectStore(REMINDER_STORE)
        const req = store.getAll()
        req.onsuccess = () => resolve(req.result || [])
        req.onerror = () => reject(req.error)
    })
}

async function getStoredReminderConsent() {
    const db = await openReminderDB()
    return new Promise((resolve, reject) => {
        const tx = db.transaction(REMINDER_CONSENT_STORE, 'readonly')
        const request = tx.objectStore(REMINDER_CONSENT_STORE).get(REMINDER_CONSENT_ID)
        request.onsuccess = () => resolve(request.result || { userOptedIn: false })
        request.onerror = () => reject(request.error)
    })
}

async function syncReminderDataAndBackgroundSync(reminders, quietHours) {
    await replaceReminders(reminders, quietHours)
    const consent = await getStoredReminderConsent()
    if (consent.userOptedIn === true && reminders.length > 0) {
        await reconcileReminderBackgroundSync(true)
    }
}

async function setReminderConsentAndBackgroundSync(userOptedIn, decisionId) {
    const applied = await setStoredReminderConsent(userOptedIn, decisionId)
    if (!applied) return false
    const reminders = userOptedIn ? await getStoredReminders() : []
    await reconcileReminderBackgroundSync(userOptedIn && reminders.length > 0)
    return true
}

async function reconcileReminderBackgroundSync(shouldRegister) {
    const registration = self.registration
    if (!registration) return

    const periodicSync = registration.periodicSync
    const backgroundSync = registration.sync
    if (shouldRegister) {
        if (typeof periodicSync?.register === 'function') {
            await periodicSync.register('grow-reminders', { minInterval: 6 * 60 * 60 * 1000 })
            return
        }
        if (typeof backgroundSync?.register === 'function') {
            await backgroundSync.register('grow-reminders-sync')
        }
        return
    }

    await Promise.all([
        periodicSync?.unregister?.('grow-reminders') ?? Promise.resolve(),
        backgroundSync?.unregister?.('grow-reminders-sync') ?? Promise.resolve(),
    ])
}

async function updateReminderNotificationTime(id, timestamp) {
    const db = await openReminderDB()
    return new Promise((resolve, reject) => {
        const tx = db.transaction(REMINDER_STORE, 'readwrite')
        const store = tx.objectStore(REMINDER_STORE)
        const getReq = store.get(id)
        getReq.onsuccess = () => {
            const existing = getReq.result
            if (existing) {
                store.put({ ...existing, lastNotifiedAt: timestamp })
            }
        }
        tx.oncomplete = () => resolve()
        tx.onerror = () => reject(tx.error)
    })
}

async function notifyDueReminders() {
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return
    const consent = await getStoredReminderConsent()
    if (consent.userOptedIn !== true) return
    const quietHours = normalizeReminderQuietHours(consent.quietHours)
    if (quietHours.enabled && isWithinReminderQuietHours(quietHours.start, quietHours.end)) {
        return
    }

    const reminders = await getStoredReminders()
    if (!reminders.length) return

    const now = Date.now()

    const dueReminders = reminders.filter((reminder) => {
        const dueAt = reminder.dueAt || now
        const lastNotifiedAt = reminder.lastNotifiedAt || 0
        const isDue = dueAt <= now
        const isCooledDown = now - lastNotifiedAt >= REMINDER_COOLDOWN_MS
        return isDue && isCooledDown
    })

    await Promise.all(
        dueReminders.map(async (reminder) => {
            await self.registration.showNotification(reminder.title || 'Grow Reminder', {
                body: reminder.body || 'You have a pending grow reminder.',
                icon: './icon.svg',
                badge: './icon.svg',
                tag: `grow-reminder-${reminder.id}`,
                data: { plantId: reminder.plantId, reminderId: reminder.id },
            })
            await updateReminderNotificationTime(reminder.id, now)
        }),
    )
}

function queueReminderEvent(operation) {
    const pending = reminderEventQueue.then(operation, operation)
    reminderEventQueue = pending.catch((error) => {
        console.debug('[SW] Reminder operation failed:', error)
    })
    return pending
}

/**
 * The core sync logic. Notifies all open clients about queued offline actions
 * so they can replay them locally. This app is client-only — there is no backend
 * server to POST to. Adding a real server endpoint here is left as a future extension.
 *
 * The reducer deduplicates journal entries by ID. One ready app client applies
 * the action and persists the full state; the queue entry is removed only after
 * that client confirms persistence. Replay is deferred while multiple app tabs
 * are open because another tab may later save a stale full-state snapshot.
 */
function requestReplayAcknowledgement(client, action) {
    if (!Number.isSafeInteger(action.id)) {
        return Promise.reject(new Error('[SW] Queued action has no valid IndexedDB key.'))
    }

    return new Promise((resolve, reject) => {
        const channel = new MessageChannel()
        let settled = false
        const finish = (error, persisted = true) => {
            if (settled) return
            settled = true
            clearTimeout(timeout)
            channel.port1.close()
            channel.port2.close()
            if (error) reject(error)
            else resolve(persisted)
        }
        const timeout = setTimeout(
            () => finish(new Error('[SW] Replay client did not acknowledge persisted state.')),
            REPLAY_ACTION_ACK_TIMEOUT_MS,
        )

        channel.port1.onmessage = (event) => {
            const acknowledgement = event.data
            if (
                acknowledgement?.type !== REPLAY_ACTION_ACK_TYPE ||
                acknowledgement.queueId !== action.id ||
                (acknowledgement.persisted !== true &&
                    !(acknowledgement.persisted === false && acknowledgement.rejected === true))
            ) {
                finish(new Error('[SW] Replay acknowledgement did not match the queued action.'))
                return
            }
            if (acknowledgement.rejected === true) {
                finish(null, false)
                return
            }
            if (acknowledgement.persisted !== true) {
                finish(new Error('[SW] Replay acknowledgement did not confirm persisted state.'))
                return
            }
            finish(null, true)
        }
        channel.port1.onmessageerror = () =>
            finish(new Error('[SW] Replay acknowledgement could not be deserialized.'))

        const { id: queueId, ...payload } = action
        try {
            client.postMessage({ type: 'REPLAY_OFFLINE_ACTION', queueId, payload }, [channel.port2])
        } catch (error) {
            finish(error)
        }
    })
}

async function syncData() {
    console.debug('[SW] Attempting to sync data...')
    try {
        const queuedActions = await getQueuedActions()
        if (!queuedActions || queuedActions.length === 0) {
            console.debug('[SW] No actions to sync.')
            return
        }

        console.debug(`[SW] Found ${queuedActions.length} action(s) to sync.`)
        const clients = orderReplayClients(
            await self.clients.matchAll({ type: 'window', includeUncontrolled: true }),
        )

        // Out-of-scope same-origin pages are excluded. Multiple app tabs may hold
        // different full-state snapshots, so defer replay until only one remains
        // rather than risk overwriting unrelated newer data.
        if (clients.length === 0) {
            throw new Error(
                '[SW] No application window is available; queued actions were retained.',
            )
        }
        if (clients.length > 1) {
            throw new Error(
                '[SW] Multiple application windows are open; queued actions were retained.',
            )
        }

        const client = clients[0]
        if (!(await requestReplayReadiness(client, queuedActions[0].id))) {
            throw new Error(
                '[SW] No application window acknowledged readiness; queued actions were retained.',
            )
        }

        for (const action of queuedActions) {
            if (!(await requestReplayAcknowledgement(client, action))) {
                await markQueuedActionBlocked(action.id)
                continue
            }
            await deleteQueuedAction(action.id)
        }
        console.debug('[SW] All queued actions were replayed, persisted, and removed.')
    } catch (error) {
        console.debug('[SW] Sync failed, will retry later.', error)
        throw error
    }
}

// Background Sync event listener
self.addEventListener('sync', (event) => {
    if (event.tag === 'data-sync') {
        console.debug('[SW] Sync event received for "data-sync"')
        event.waitUntil(syncData())
        return
    }

    if (event.tag === 'grow-reminders-sync') {
        console.debug('[SW] Sync event received for "grow-reminders-sync"')
        event.waitUntil(queueReminderEvent(notifyDueReminders))
    }
})

self.addEventListener('periodicsync', (event) => {
    if (event.tag === 'grow-reminders') {
        console.debug('[SW] Periodic sync event for grow reminders')
        event.waitUntil(queueReminderEvent(notifyDueReminders))
    }
})

self.addEventListener('notificationclick', (event) => {
    event.notification.close()
    event.waitUntil(
        self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
            if (clients.length > 0) {
                return clients[0].focus()
            }
            return self.clients.openWindow('./')
        }),
    )
})
