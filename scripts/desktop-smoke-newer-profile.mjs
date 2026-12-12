/**
 * What the packaged smoke test expects when it starts a build on a profile in the newer
 * WebKitGTK IndexedDB format (GH #987); the profile rewrite itself is desktop-smoke-idb.mjs.
 *
 * The expectation depends on the WebKitGTK the package runs on, and the CI matrix states it
 * for each bundle instead of the test guessing from a version number:
 *   stops  WebKitGTK 2.50 or older (the .deb on Ubuntu 22.04): the app must not start. It
 *          reports `storage-unreadable`, saves nothing, and leaves every record as it was.
 *          A control start on the same data in the older format must still start and load
 *          its snapshot, so the stop is the format and nothing else.
 *   opens  WebKitGTK 2.52 or newer (the AppImage's bundled one): the format is its own, the
 *          app starts and loads its snapshot. Also force a state-store rejection on this runtime.
 */
import { spawnSync } from 'node:child_process'
import { rmSync } from 'node:fs'

import {
    backupProfile,
    convertToNewerFormat,
    convertToOlderFormat,
    infoDigest,
    injectUnsupportedVersion,
    readMetadata,
    recordKeys,
    recordsDigest,
    restoreProfile,
} from './desktop-smoke-idb.mjs'

export const NEWER_PROFILE_EXPECTATIONS = Object.freeze(['stops', 'opens'])

/** Error classes a WebKit IndexedDB store that cannot be opened reports (see unreadableStorage.ts). */
const UNREADABLE_ERROR_CLASSES = new Set(['UnknownError', 'NotReadableError'])

export const check = (name, ok, detail) => ({ name, status: ok ? 'PASS' : 'FAIL', detail })
export const notRun = (name, detail) => ({ name, status: 'NOT_RUN', detail })
/** Diagnostic detail; never decides the result. */
export const info = (name, detail) => ({ name, status: 'INFO', detail })

/** `--newer-profile` takes stops or opens; empty means the run is not made. */
export function parseNewerProfile(text) {
    if (text === undefined || text === '') return undefined
    if (!NEWER_PROFILE_EXPECTATIONS.includes(text)) {
        throw new Error(`--newer-profile takes stops or opens (got "${text}")`)
    }
    return text
}

const databaseSummary = (digests) =>
    digests.map((entry) => `${entry.name}:${entry.rows} rows`).join(', ') || 'none'

/**
 * The persisted state the control run loads (Redux persistence, `stores/indexedDBStorage.ts`).
 * Other databases may legitimately hold no record yet; they are still compared row for row,
 * so an empty one that gains or loses a row fails there.
 */
export const REQUIRED_STATE_DATABASE = 'CannaGuideStateDB'

/** The first runs must have left the saved state, or a later "unchanged" proves nothing. */
export function evaluateFixtureSource(digests) {
    const state = digests.filter((entry) => entry.name === REQUIRED_STATE_DATABASE)
    const empty = digests.filter((entry) => entry.rows === 0).map((entry) => entry.name)
    return check(
        'newer profile: the earlier runs wrote IndexedDB records',
        state.length > 0 && state.every((entry) => entry.rows > 0),
        `${databaseSummary(digests)}${empty.length > 0 ? ` (empty, allowed: ${empty.join(', ')})` : ''}`,
    )
}

const FORMS = Object.freeze({
    newer: {
        storage: 'blob',
        version: '2',
        label: 'the WebKitGTK 2.52 form (name as BLOB, MetadataVersion 2)',
    },
    older: {
        storage: 'text',
        version: '1',
        label: 'the WebKitGTK 2.50 form (name as TEXT, MetadataVersion 1)',
    },
})

/** The fixture must be in the form it stands for before it is used. */
export function evaluateFixtureForm({ form, converted, expected, metadata }) {
    const wanted = FORMS[form]
    const matches = metadata.every(
        (entry) => entry.nameStorage === wanted.storage && entry.metadataVersion === wanted.version,
    )
    return check(
        `${form} profile: fixture is in ${wanted.label}`,
        converted === expected && metadata.length === expected && matches,
        `${converted} of ${expected} database(s) rewritten`,
    )
}

/** The report of the start that has to stop at the unreadable store. */
export function evaluateStoppedStart(record, { version, run, schema }) {
    if (!record) {
        return [check(`${run}: startup report written`, false, 'no report before the timeout')]
    }
    const frontend = record.frontend ?? {}
    return [
        check(`${run}: report schema`, record.schema === schema, `schema ${record.schema}`),
        check(`${run}: native version`, record.nativeVersion === version, record.nativeVersion),
        check(
            `${run}: bundled frontend version`,
            frontend.frontendVersion === version,
            frontend.frontendVersion,
        ),
        check(
            `${run}: stopped at the unreadable store`,
            frontend.outcome === 'storage-unreadable',
            String(frontend.outcome),
        ),
        check(
            `${run}: the error class is the unreadable-store one`,
            UNREADABLE_ERROR_CLASSES.has(frontend.errorCode),
            String(frontend.errorCode),
        ),
        // Read back from the page's own DOM (`currentStartupView`): a heading and a button in
        // a `main[role=alert]`. A page that reports the outcome but renders no notice fails.
        check(
            `${run}: the recovery notice is rendered`,
            frontend.view === 'notice',
            String(frontend.view),
        ),
        check(`${run}: the window is visible`, frontend.visible === true, String(frontend.visible)),
        info(`${run}: hydration reported`, String(frontend.hydration)),
    ]
}

/**
 * How the stopped start ended. The page never registered its quit handler, so the native
 * side waits for its flush timeout and exits; that wait is expected, not a failure. What
 * must not happen is a save: a confirmed quit with `saved: true` would mean the stopped
 * page wrote its state.
 */
export function evaluateStoppedExit({ run, exit, stderr, ack }) {
    let ended = `code ${exit.code} signal ${exit.signal}`
    if (exit.timedOut)
        ended = exit.killFailed ? 'still running after a kill' : 'did not exit before the timeout'
    return [
        check(`${run}: exits with code 0`, exit.code === 0, ended),
        check(
            `${run}: output closed after the exit`,
            !exit.drainTimedOut,
            exit.drainTimedOut ? 'a process kept the output open; the group was killed' : 'closed',
        ),
        check(`${run}: no panic`, !/panicked at/.test(stderr), 'stderr has no Rust panic'),
        check(
            `${run}: the stopped page saved nothing`,
            ack === undefined || ack.saved !== true,
            ack === undefined ? 'no quit acknowledgement' : `saved ${ack.saved}`,
        ),
        info(
            `${run}: native flush timeout ended the quit`,
            String(stderr.includes('[quit] no flush confirmation from the frontend')),
        ),
    ]
}

/** Nothing the stopped start did may have touched the profile. */
export function evaluateUntouchedProfile({
    before,
    after,
    metadata,
    infoBefore,
    infoAfter,
    unsupported = false,
}) {
    const same = JSON.stringify(before) === JSON.stringify(after)
    const sameInfo = JSON.stringify(infoBefore) === JSON.stringify(infoAfter)
    const stillNewer = unsupported ? isUnsupportedFixture(metadata) : metadata.every(isNewerForm)
    return [
        check(
            'newer profile: every record is unchanged after the stopped start',
            same,
            same
                ? databaseSummary(after)
                : `before ${databaseSummary(before)}, after ${databaseSummary(after)}`,
        ),
        check(
            'newer profile: every metadata row is unchanged after the stopped start',
            sameInfo,
            sameInfo
                ? databaseSummary(infoAfter)
                : `before ${databaseSummary(infoBefore)}, after ${databaseSummary(infoAfter)}`,
        ),
        check(
            'newer profile: the stopped start did not rewrite the metadata',
            stillNewer,
            metadata.map(formText).join(', '),
        ),
    ]
}

/** The system WebKitGTK package, as evidence of which runtime a .deb start used. */
function hostWebkitVersion() {
    const query = spawnSync('dpkg-query', ['-W', '-f=${Version}', 'libwebkit2gtk-4.1-0'], {
        encoding: 'utf8',
        timeout: 10_000,
    })
    return query.status === 0 ? query.stdout.trim() : 'not installed'
}

/** Rewrites the profile into one of the two forms and says whether that worked. */
const rewriteProfile = (profile, before, form) =>
    evaluateFixtureForm({
        form,
        converted: (form === 'older' ? convertToOlderFormat : convertToNewerFormat)(profile),
        expected: before.length,
        metadata: readMetadata(profile),
    })

const isNewerForm = (entry) => entry.nameStorage === 'blob' && entry.metadataVersion === '2'

const isUnsupportedFixture = (metadata) =>
    metadata.some((entry) => entry.name === REQUIRED_STATE_DATABASE) &&
    metadata.every((entry) =>
        entry.name === REQUIRED_STATE_DATABASE
            ? entry.nameStorage === 'blob' && entry.metadataVersion === '3'
            : isNewerForm(entry),
    )

const formText = (entry) => `${entry.nameStorage}/${entry.metadataVersion}`

/**
 * After a start that loads the saved state: no record may be gone. The runtime may change
 * values (the quit saves the state, so the snapshot is rewritten), so only the keys of the
 * records are compared, never the values; a key that changed its storage class counts as gone.
 */
export function evaluateKeptRecords(run, before, after) {
    // A database is its file: two origins can hold databases of the same name.
    const kept = new Map(after.map(({ file, keys }) => [file, new Set(keys)]))
    const summary = before.map(({ name, file, keys }) => {
        const present = kept.get(file)
        const lost = keys.filter((key) => !present?.has(key)).length
        return { name: lost ? `${name} [${file}]` : name, total: keys.length, lost }
    })
    return check(
        `${run}: no record was lost`,
        summary.length > 0 && summary.every((entry) => entry.lost === 0),
        summary
            .map((entry) => `${entry.name}: ${entry.total - entry.lost} of ${entry.total}`)
            .join(', ') || 'no database',
    )
}

/** After the start on the older form: every database must have been upgraded in place. */
export function evaluateUpgrade(metadata) {
    return check(
        'older profile: the start upgraded the metadata in place',
        metadata.length > 0 && metadata.every(isNewerForm),
        metadata.map(formText).join(', ') || 'no database',
    )
}

/** A start that loads the saved state, and the check that it lost no record. */
async function startKeepingRecords({ ctx, starts, results }, run) {
    const keys = recordKeys(ctx.profile)
    results.push(...(await starts.restart(ctx, run)).results)
    results.push(evaluateKeptRecords(run, keys, recordKeys(ctx.profile)))
}

/**
 * WebKitGTK 2.52 or newer. First the profile as a 2.50 runtime wrote it (name as TEXT,
 * version 1): the build must read it, upgrade it in place and load its snapshot.
 * Then the 2.52 form: the same.
 */
async function openedFixtureRuns({ ctx, before, starts, results }) {
    const { profile } = ctx
    const scenario = { ctx, starts, results }
    results.push(rewriteProfile(profile, before, 'older'))
    await startKeepingRecords(scenario, 'restart-older-format')
    results.push(evaluateUpgrade(readMetadata(profile)))
    results.push(rewriteProfile(profile, before, 'newer'))
    await startKeepingRecords(scenario, 'restart-newer-format')
    // Modern runners accept both real formats. Exercise rejection on the saved state
    // alone and use the post-migration records as the no-write baseline.
    const saved = recordsDigest(profile)
    results.push(evaluateFixtureSource(saved))
    await stoppedFixtureRuns({ ...scenario, before: saved, unsupported: true })
}

/**
 * A restore that fails after the scenario already failed is a check of its own: it never
 * replaces the scenario's error, which the caller still reports.
 */
function restoreAfterFailure(restore, results) {
    try {
        restore()
    } catch (error) {
        results.push(
            check(
                'newer profile: the profile was restored after the failure',
                false,
                error.message,
            ),
        )
    }
}

/**
 * Older WebKitGTK: the build stops at the notice and changes nothing, and a control start
 * on the original copy of the same data still loads its snapshot. Every step adds its
 * results as it ends, so a later failure keeps the evidence of the earlier ones.
 */
async function stoppedFixtureRuns({ ctx, before, starts, results, unsupported = false }) {
    const { profile } = ctx
    // Tracked by the driver, so a signal removes it with the profiles.
    const backup = (ctx.trackDir ?? ((dir) => dir))(backupProfile(profile))
    let restoreTried = false
    const restore = () => {
        // One try: a failed restore leaves no folder for a second assertSmokeProfile.
        restoreTried = true
        restoreProfile(profile, backup)
    }
    try {
        if (unsupported) {
            const count = injectUnsupportedVersion(profile, REQUIRED_STATE_DATABASE)
            if (count !== 1 || !isUnsupportedFixture(readMetadata(profile))) {
                throw new Error('D08 requires exactly one unsupported state database')
            }
        } else {
            results.push(rewriteProfile(profile, before, 'newer'))
        }
        const infoBefore = infoDigest(profile)
        const stopped = await starts.stopped(
            ctx,
            unsupported ? 'unsupported-format' : 'newer-format',
        )
        results.push(
            ...stopped.results,
            ...evaluateUntouchedProfile({
                before,
                after: recordsDigest(profile),
                metadata: readMetadata(profile),
                unsupported,
                infoBefore,
                infoAfter: infoDigest(profile),
            }),
        )
        restore()
        await startKeepingRecords({ ctx, starts, results }, 'restart-control')
    } finally {
        if (!restoreTried) restoreAfterFailure(restore, results)
        rmSync(backup, { recursive: true, force: true })
    }
}

/**
 * GH #987: the profile as WebKitGTK 2.52 stores it, on a synthetic copy of the profile the
 * earlier runs made, then the start `ctx.options.newerProfile` expects. `starts` are the
 * smoke test's own start-and-evaluate steps: `restart` for a start that loads the saved
 * state, `stopped` for one that stops at the notice. Without the option: no run. The folder
 * belongs to this run: the concurrent launch that follows uses folders of its own.
 */
export async function newerProfileRuns(ctx, results, starts) {
    const { options, profile } = ctx
    if (!options.newerProfile) return
    if (process.platform !== 'linux') {
        results.push(notRun('newer profile', 'the WebKitGTK profile format is a Linux matter'))
        return
    }
    results.push(info('newer profile: host libwebkit2gtk-4.1-0 package', hostWebkitVersion()))
    try {
        const before = recordsDigest(profile)
        results.push(evaluateFixtureSource(before))
        const runs = options.newerProfile === 'stops' ? stoppedFixtureRuns : openedFixtureRuns
        await runs({ ctx, before, starts, results })
    } catch (error) {
        // An sqlite error or a locked database must fail this check, not the whole report.
        results.push(check('newer profile: the scenario ran to its end', false, error.message))
    }
}
