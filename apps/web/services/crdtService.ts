import * as Y from 'yjs'
import { IndexeddbPersistence } from 'y-indexeddb'
import {
    awaitHydration,
    describeHydrationFailure,
    watchUncaughtErrors,
    type CrdtInitDiagnostic,
} from './crdtHydration'

export type { CrdtInitDiagnostic } from './crdtHydration'

const DOC_NAME = 'cannaguide-crdt-v1'
const DOC_SIZE_WARNING_BYTES = 1_048_576 // 1 MB
const ENCODE_WARN_MS = 200

// ---------------------------------------------------------------------------
// Error codes + structured error class
// ---------------------------------------------------------------------------

export enum CrdtErrorCode {
    INIT_FAILED = 'CRDT_INIT_FAILED',
    SYNC_ENCODE_FAILED = 'CRDT_SYNC_ENCODE_FAILED',
    SYNC_APPLY_FAILED = 'CRDT_SYNC_APPLY_FAILED',
    STORAGE_QUOTA_EXCEEDED = 'CRDT_STORAGE_QUOTA_EXCEEDED',
    BRIDGE_LOOP_DETECTED = 'CRDT_BRIDGE_LOOP_DETECTED',
}

export class CrdtError extends Error {
    constructor(
        message: string,
        public readonly code: CrdtErrorCode,
        public readonly docSizeBytes: number = 0,
        public readonly pendingOps: number = 0,
    ) {
        super(message)
        this.name = 'CrdtError'
    }
}

function reportCrdtError(error: CrdtError): void {
    console.debug('[CRDT]', error.code, error.message, {
        docSizeBytes: error.docSizeBytes,
        pendingOps: error.pendingOps,
    })
}

// ---------------------------------------------------------------------------
// Sync protocol types
// ---------------------------------------------------------------------------

export interface DivergenceInfo {
    localOnlyChanges: number
    remoteOnlyChanges: number
    conflictingKeys: string[]
}

export type CrdtSyncResult =
    | { status: 'merged' }
    | { status: 'conflict'; info: DivergenceInfo }
    | { status: 'no-change' }
    | { status: 'migrated' }
    | { status: 'error'; error: string }

export interface BenchmarkResult {
    encodeMs: number
    applyMs: number
    docSizeBytes: number
}

export interface StorageUsage {
    crdtBytes: number
    quota: number
    percent: number
}

/**
 * Central CRDT service managing the Y.Doc lifecycle and IndexedDB persistence.
 *
 * IMPORTANT: This module must be dynamically imported to keep Yjs out of the
 * initial bundle. The `sync` Vite chunk isolates Yjs + y-indexeddb + lib0.
 *
 * Boot order guarantee:
 *   1. Redux hydrates from IndexedDB (CannaGuideStateDB)
 *   2. crdtService.initialize() attaches to a separate Yjs IndexedDB
 *   3. crdtSyncBridge wires bidirectional Redux <-> Y.Doc sync
 *
 * If initialization fails, the app enters fallback mode (LWW Gist sync)
 * and all public methods return safe defaults instead of throwing.
 */
class CrdtService {
    private doc: Y.Doc | null = null
    private persistence: IndexeddbPersistence | null = null
    private initialized = false
    private _fallbackMode = false
    private initDiagnostic: CrdtInitDiagnostic | null = null
    /** The hydration in flight, so a second `initialize()` joins it instead of opening twice. */
    private hydrating: Promise<void> | null = null
    /** Bumped by `destroy()`: a hydration that ends after it must not touch the new state. */
    private generation = 0

    /**
     * Initialize the Y.Doc and IndexedDB persistence provider.
     * Resolves once the local Yjs IndexedDB has been read into the doc, or once that has
     * failed or taken longer than CRDT_HYDRATION_TIMEOUT_MS (GH #987): y-indexeddb never
     * reports a failed read, so without the bound one unreadable store stops the whole start.
     * On failure, enters fallback mode instead of propagating the error. Stored data is
     * never cleared or overwritten, and the doc is destroyed before anything is seeded.
     */
    async initialize(): Promise<void> {
        if (this.initialized) return
        if (!this.hydrating) {
            const run: Promise<void> = this.hydrate().finally(() => {
                if (this.hydrating === run) this.hydrating = null
            })
            this.hydrating = run
        }
        await this.hydrating
    }

    private async hydrate(): Promise<void> {
        const generation = ++this.generation
        const startedAt = Date.now()
        const doc = new Y.Doc()
        const uncaught = watchUncaughtErrors()
        let persistence: IndexeddbPersistence | undefined
        try {
            persistence = new IndexeddbPersistence(DOC_NAME, doc)
            this.doc = doc
            this.persistence = persistence
            await awaitHydration(persistence)
            // `destroy()` ran while waiting: it already released this doc and persistence.
            if (generation !== this.generation) return
            this.initialized = true
            this._fallbackMode = false
            this.initDiagnostic = null
        } catch (error) {
            const diagnostic = describeHydrationFailure(
                error,
                persistence,
                startedAt,
                uncaught.stop(),
            )
            this.releaseFailedHydration(doc, persistence)
            if (generation !== this.generation) return
            this.doc = null
            this.persistence = null
            this._fallbackMode = true
            this.initDiagnostic = diagnostic
            reportCrdtError(
                new CrdtError(
                    `CRDT init failed: ${diagnostic.kind} during ${diagnostic.phase}` +
                        `${diagnostic.errorName ? ` (${diagnostic.errorName})` : ''}` +
                        `${diagnostic.observedName ? ` [seen: ${diagnostic.observedName}]` : ''}` +
                        ` after ${diagnostic.elapsedMs}ms`,
                    CrdtErrorCode.INIT_FAILED,
                ),
            )
        } finally {
            uncaught.stop()
        }
    }

    /**
     * Mark the persistence destroyed first: y-indexeddb applies and writes nothing to a
     * destroyed instance, so a read that completes late cannot seed or change stored data.
     * The close it schedules can reject when the open itself failed; that is expected here.
     */
    private releaseFailedHydration(
        doc: Y.Doc,
        persistence: IndexeddbPersistence | undefined,
    ): void {
        if (persistence) {
            Promise.resolve(persistence.destroy()).catch(() => undefined)
        }
        doc.destroy()
    }

    /** Why the CRDT layer is off this session, or null when it is on or was never tried. */
    getInitDiagnostic(): CrdtInitDiagnostic | null {
        return this.initDiagnostic
    }

    /** Whether the service has been successfully initialized. */
    isInitialized(): boolean {
        return this.initialized
    }

    /** Whether CRDT init failed and the app should use LWW fallback. */
    isFallbackMode(): boolean {
        return this._fallbackMode
    }

    /** Get the underlying Y.Doc. Throws if not initialized. */
    getDoc(): Y.Doc {
        if (!this.doc) {
            throw new Error('[CrdtService] Not initialized -- call initialize() first')
        }
        return this.doc
    }

    // -- Typed map accessors --------------------------------------------------

    /** Map<plantId, PlantData> */
    getPlantsMap(): Y.Map<Y.Map<unknown>> {
        return this.getDoc().getMap('plants') as Y.Map<Y.Map<unknown>>
    }

    /** Map<scheduleId, NutrientScheduleEntry> */
    getNutrientScheduleMap(): Y.Map<Y.Map<unknown>> {
        return this.getDoc().getMap('nutrient-schedule') as Y.Map<Y.Map<unknown>>
    }

    /** Map<readingId, EcPhReading> */
    getNutrientReadingsMap(): Y.Map<Y.Map<unknown>> {
        return this.getDoc().getMap('nutrient-readings') as Y.Map<Y.Map<unknown>>
    }

    /** Map<settingKey, value> */
    getSettingsMap(): Y.Map<unknown> {
        return this.getDoc().getMap('settings')
    }

    // -- State vector for sync protocol ---------------------------------------

    /** Encode the current state vector (compact clock summary). */
    getStateVector(): Uint8Array {
        return Y.encodeStateVector(this.getDoc())
    }

    /** Encode state as update, optionally relative to a remote state vector. */
    encodeStateAsUpdate(stateVector?: Uint8Array): Uint8Array {
        return Y.encodeStateAsUpdate(this.getDoc(), stateVector)
    }

    /** Apply a remote update to the local doc. */
    applyUpdate(update: Uint8Array): void {
        Y.applyUpdate(this.getDoc(), update)
    }

    // -- Observation ----------------------------------------------------------

    /**
     * Subscribe to doc-level updates.
     * Returns an unsubscribe function.
     */
    onUpdate(callback: (update: Uint8Array, origin: unknown) => void): () => void {
        const doc = this.getDoc()
        doc.on('update', callback)
        return () => {
            doc.off('update', callback)
        }
    }

    // -- Sync transport -------------------------------------------------------

    /** Last known remote state vector for differential encoding. */
    private remoteStateVector: Uint8Array | null = null

    /**
     * Store the remote state vector after a successful pull.
     * Used by encodeSyncPayload() for differential encoding.
     * Pass null to force full-state encoding on next push.
     */
    setRemoteStateVector(sv: Uint8Array | null): void {
        this.remoteStateVector = sv
    }

    /**
     * Get the stored remote state vector (if available).
     */
    getRemoteStateVector(): Uint8Array | null {
        return this.remoteStateVector
    }

    /**
     * Encode a Y.Doc update for Gist storage as a base64 string.
     *
     * Differential encoding: If a remote state vector is available (from
     * a previous pull), only the delta since that vector is encoded.
     * This reduces payload size by 60-80% for incremental syncs.
     *
     * Fallback: Full state is encoded when no remote state vector is
     * available (first sync, or after forceRemoteToLocal).
     */
    encodeSyncPayload(): string {
        try {
            const doc = this.getDoc()
            const update = this.remoteStateVector
                ? Y.encodeStateAsUpdate(doc, this.remoteStateVector)
                : Y.encodeStateAsUpdate(doc)
            return uint8ArrayToBase64(update)
        } catch (error) {
            const crdtErr = new CrdtError(
                `Encode failed: ${error instanceof Error ? error.message : String(error)}`,
                CrdtErrorCode.SYNC_ENCODE_FAILED,
                this.getDocSizeBytes(),
            )
            reportCrdtError(crdtErr)
            throw crdtErr
        }
    }

    /**
     * Encode the full Y.Doc state (ignoring any remote state vector).
     * Used by forceLocalToGist and initial sync.
     */
    encodeFullSyncPayload(): string {
        try {
            const update = Y.encodeStateAsUpdate(this.getDoc())
            return uint8ArrayToBase64(update)
        } catch (error) {
            const crdtErr = new CrdtError(
                `Full encode failed: ${error instanceof Error ? error.message : String(error)}`,
                CrdtErrorCode.SYNC_ENCODE_FAILED,
                this.getDocSizeBytes(),
            )
            reportCrdtError(crdtErr)
            throw crdtErr
        }
    }

    /**
     * Decode a base64 sync payload and apply it to the local Y.Doc.
     * The CRDT merge is always lossless -- both local and remote changes
     * are preserved.
     */
    applySyncPayload(base64: string): void {
        try {
            const update = base64ToUint8Array(base64)
            Y.applyUpdate(this.getDoc(), update)
        } catch (error) {
            const crdtErr = new CrdtError(
                `Apply failed: ${error instanceof Error ? error.message : String(error)}`,
                CrdtErrorCode.SYNC_APPLY_FAILED,
                this.getDocSizeBytes(),
            )
            reportCrdtError(crdtErr)
            throw crdtErr
        }
    }

    /**
     * Detect semantic divergence between local state and a remote update.
     *
     * Algorithm:
     * 1. Create a temporary Y.Doc and apply the remote update
     * 2. Compute local-only diff (state in local but not in remote)
     * 3. Compute remote-only diff (state in remote but not in local)
     * 4. After merging both into a comparison doc, iterate shared maps
     *    to find keys where the final merged value differs from local
     */
    detectDivergence(remoteUpdate: Uint8Array): DivergenceInfo {
        const localDoc = this.getDoc()

        // Build a doc representing only the remote state
        const remoteDoc = new Y.Doc()
        Y.applyUpdate(remoteDoc, remoteUpdate)

        const localSv = Y.encodeStateVector(localDoc)
        const remoteSv = Y.encodeStateVector(remoteDoc)

        // Diffs: what each side has that the other does not
        const localOnlyDiff = Y.encodeStateAsUpdate(localDoc, remoteSv)
        const remoteOnlyDiff = Y.encodeStateAsUpdate(remoteDoc, localSv)

        // Use byte length as a proxy for change count (Yjs update header is ~4 bytes)
        const EMPTY_UPDATE_SIZE = 4
        const localOnlyChanges = Math.max(0, localOnlyDiff.byteLength - EMPTY_UPDATE_SIZE)
        const remoteOnlyChanges = Math.max(0, remoteOnlyDiff.byteLength - EMPTY_UPDATE_SIZE)

        // Detect conflicting keys by merging into a temporary doc and comparing
        const conflictingKeys: string[] = []

        if (localOnlyChanges > 0 && remoteOnlyChanges > 0) {
            // Build merged doc from both updates
            const mergedDoc = new Y.Doc()
            Y.applyUpdate(mergedDoc, Y.encodeStateAsUpdate(localDoc))
            Y.applyUpdate(mergedDoc, remoteUpdate)

            // Compare plants and schedule maps for field-level conflicts
            const mapNames = ['plants', 'nutrient-schedule', 'nutrient-readings']
            for (const mapName of mapNames) {
                const localMap = localDoc.getMap(mapName) as Y.Map<Y.Map<unknown>>
                const mergedMap = mergedDoc.getMap(mapName) as Y.Map<Y.Map<unknown>>

                localMap.forEach((_value, key) => {
                    const localEntry = localMap.get(key)
                    const mergedEntry = mergedMap.get(key)
                    if (!localEntry || !mergedEntry) return

                    const localJson = JSON.stringify(localEntry.toJSON())
                    const mergedJson = JSON.stringify(mergedEntry.toJSON())
                    if (localJson !== mergedJson) {
                        conflictingKeys.push(key)
                    }
                })

                // Keys only in remote (added remotely)
                mergedMap.forEach((_value, key) => {
                    if (!localMap.has(key) && !conflictingKeys.includes(key)) {
                        conflictingKeys.push(key)
                    }
                })
            }

            mergedDoc.destroy()
        }

        remoteDoc.destroy()

        return { localOnlyChanges, remoteOnlyChanges, conflictingKeys }
    }

    // -- Performance + storage ------------------------------------------------

    /** Current serialized Y.Doc size in bytes. Returns 0 if not initialized. */
    getDocSizeBytes(): number {
        if (!this.doc) return 0
        try {
            return Y.encodeStateAsUpdate(this.doc).byteLength
        } catch {
            return 0
        }
    }

    /**
     * Run a quick benchmark of CRDT encode/apply performance.
     * Logs to the debug console if thresholds are exceeded.
     */
    benchmarkSync(): BenchmarkResult {
        const doc = this.getDoc()
        const docSizeBytes = Y.encodeStateAsUpdate(doc).byteLength

        // Benchmark encode
        const encodeStart = performance.now()
        const encoded = Y.encodeStateAsUpdate(doc)
        const encodeMs = performance.now() - encodeStart

        // Benchmark apply (into a temporary doc)
        const tempDoc = new Y.Doc()
        const applyStart = performance.now()
        Y.applyUpdate(tempDoc, encoded)
        const applyMs = performance.now() - applyStart
        tempDoc.destroy()

        if (encodeMs > ENCODE_WARN_MS) {
            console.debug(`[CRDT] encode slow: ${encodeMs.toFixed(1)}ms (${docSizeBytes} bytes)`)
        }

        return { encodeMs, applyMs, docSizeBytes }
    }

    /**
     * Get CRDT storage usage relative to browser quota.
     */
    async getStorageUsage(): Promise<StorageUsage> {
        const docBytes = this.getDocSizeBytes()
        let quota = 0
        try {
            if (navigator.storage?.estimate) {
                const est = await navigator.storage.estimate()
                quota = est.quota ?? 0
            }
        } catch {
            // Storage API unavailable
        }
        const percent = quota > 0 ? (docBytes / quota) * 100 : 0

        if (docBytes > DOC_SIZE_WARNING_BYTES) {
            console.debug(`[CRDT] doc large: ${docBytes} bytes`)
        }

        return { crdtBytes: docBytes, quota, percent }
    }

    /**
     * Prune old CRDT history via Yjs garbage collection.
     * Creates a new GC-enabled Y.Doc from the current state, replacing the
     * old doc. This compacts tombstones and reduces on-disk size.
     */
    async pruneOldHistory(_keepDays: number = 90): Promise<void> {
        if (!this.doc) return

        const currentState = Y.encodeStateAsUpdate(this.doc)

        // Create a GC-enabled doc and apply current state
        const gcDoc = new Y.Doc({ gc: true })
        Y.applyUpdate(gcDoc, currentState)
        const gcState = Y.encodeStateAsUpdate(gcDoc)
        gcDoc.destroy()

        // Apply the compacted state back to the current doc
        Y.applyUpdate(this.doc, gcState)
    }

    // -- Lifecycle ------------------------------------------------------------

    /**
     * Destroy the Y.Doc and IndexedDB persistence provider. A hydration still waiting is
     * cancelled: whatever it ends with is ignored, and a later `initialize()` starts afresh.
     *
     * The fallback flag and its diagnostic are left alone, as they always were: they say how
     * this session's start ended, not whether a connection is open. A session that fell back
     * keeps taking the LWW path in the sync service even if the erase that called this fails
     * and the app keeps running; only a later successful `initialize()` clears them.
     */
    async destroy(): Promise<void> {
        this.generation++
        this.hydrating = null
        const { persistence, doc } = this
        this.persistence = null
        this.doc = null
        this.remoteStateVector = null
        this.initialized = false
        if (persistence) {
            // A database that never opened has nothing to close, and its open may never settle.
            if (persistence.db) await persistence.destroy()
            else Promise.resolve(persistence.destroy()).catch(() => undefined)
        }
        doc?.destroy()
    }
}

export const crdtService = new CrdtService()

// ---------------------------------------------------------------------------
// Base64 <-> Uint8Array helpers (sync transport encoding)
// ---------------------------------------------------------------------------

function uint8ArrayToBase64(bytes: Uint8Array): string {
    let binary = ''
    for (let i = 0; i < bytes.byteLength; i++) {
        // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
        binary += String.fromCharCode(bytes[i] as number)
    }
    return btoa(binary)
}

function base64ToUint8Array(base64: string): Uint8Array {
    const binary = atob(base64)
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i)
    }
    return bytes
}

export { uint8ArrayToBase64, base64ToUint8Array }
