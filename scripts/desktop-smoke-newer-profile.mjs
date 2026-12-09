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
 *          app starts and loads its snapshot.
 */
import { spawnSync } from 'node:child_process'
import { rmSync } from 'node:fs'

import {
    backupProfile,
    convertToNewerFormat,
    convertToOlderFormat,
    readMetadata,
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

/** The first runs must have left real data, or a later "unchanged" proves nothing. */
export function evaluateFixtureSource(digests) {
    return check(
        'newer profile: the earlier runs wrote IndexedDB records',
        digests.length > 0 && digests.every((entry) => entry.rows > 0),
        databaseSummary(digests),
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
        check(`${run}: the notice is visible`, frontend.visible === true, String(frontend.visible)),
        info(`${run}: rendered view`, String(frontend.view)),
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
export function evaluateUntouchedProfile({ before, after, metadata }) {
    const same = JSON.stringify(before) === JSON.stringify(after)
    const stillNewer = metadata.every(
        (entry) => entry.nameStorage === 'blob' && entry.metadataVersion === '2',
    )
    return [
        check(
            'newer profile: every record is unchanged after the stopped start',
            same,
            same
                ? databaseSummary(after)
                : `before ${databaseSummary(before)}, after ${databaseSummary(after)}`,
        ),
        check(
            'newer profile: the stopped start did not rewrite the metadata',
            stillNewer,
            metadata.map((entry) => `${entry.nameStorage}/${entry.metadataVersion}`).join(', '),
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

const formText = (entry) => `${entry.nameStorage}/${entry.metadataVersion}`

/** After the start on the older form: every database must have been upgraded in place. */
export function evaluateUpgrade(metadata) {
    return check(
        'older profile: the start upgraded the metadata in place',
        metadata.length > 0 && metadata.every(isNewerForm),
        metadata.map(formText).join(', ') || 'no database',
    )
}

/**
 * WebKitGTK 2.52 or newer. First the profile as a 2.50 runtime wrote it (name as TEXT,
 * version 1): the build must read it, upgrade it in place and load its snapshot.
 * Then the 2.52 form: the same.
 */
async function openedFixtureRuns({ ctx, before, starts, results }) {
    const { profile } = ctx
    results.push(rewriteProfile(profile, before, 'older'))
    results.push(...(await starts.restart(ctx, 'restart-older-format')).results)
    results.push(evaluateUpgrade(readMetadata(profile)))
    results.push(rewriteProfile(profile, before, 'newer'))
    results.push(...(await starts.restart(ctx, 'restart-newer-format')).results)
}

/**
 * Older WebKitGTK: the build stops at the notice and changes nothing, and a control start
 * on the original copy of the same data still loads its snapshot. Every step adds its
 * results as it ends, so a later failure keeps the evidence of the earlier ones.
 */
async function stoppedFixtureRuns({ ctx, before, starts, results }) {
    const { profile } = ctx
    // Tracked by the driver, so a signal removes it with the profiles.
    const backup = (ctx.trackDir ?? ((dir) => dir))(backupProfile(profile))
    let restored = false
    try {
        results.push(rewriteProfile(profile, before, 'newer'))
        const stopped = await starts.stopped(ctx, 'newer-format')
        results.push(
            ...stopped.results,
            ...evaluateUntouchedProfile({
                before,
                after: recordsDigest(profile),
                metadata: readMetadata(profile),
            }),
        )
        restoreProfile(profile, backup)
        restored = true
        results.push(...(await starts.restart(ctx, 'restart-control')).results)
    } finally {
        try {
            // The runs after this scenario use the same folder: never leave the rewritten
            // form behind when a step threw before the control start.
            if (!restored) restoreProfile(profile, backup)
        } finally {
            rmSync(backup, { recursive: true, force: true })
        }
    }
}

/**
 * GH #987: the profile as WebKitGTK 2.52 stores it, on a synthetic copy of the profile the
 * earlier runs made, then the start `ctx.options.newerProfile` expects. `starts` are the
 * smoke test's own start-and-evaluate steps: `restart` for a start that loads the saved
 * state, `stopped` for one that stops at the notice. Without the option: no run.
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
