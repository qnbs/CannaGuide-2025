import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { test } from 'node:test'

import {
    SMOKE_PROFILE_PREFIX,
    convertToNewerFormat,
    findIndexedDbFiles,
    readMetadata,
} from './desktop-smoke-idb.mjs'
import {
    newerProfileRuns,
    evaluateFixtureForm,
    evaluateFixtureSource,
    evaluateStoppedExit,
    evaluateStoppedStart,
    evaluateUntouchedProfile,
    evaluateUpgrade,
    parseNewerProfile,
} from './desktop-smoke-newer-profile.mjs'

const statusOf = (results, name) => results.find((result) => result.name.includes(name))?.status
const failing = (results) => results.filter((result) => result.status === 'FAIL')

const stoppedRecord = (frontend = {}) => ({
    schema: 3,
    nativeVersion: '1.2.3',
    frontend: {
        outcome: 'storage-unreadable',
        errorCode: 'UnknownError',
        frontendVersion: '1.2.3',
        visible: true,
        view: 'dialog',
        hydration: 'fresh',
        ...frontend,
    },
})
const context = { version: '1.2.3', run: 'newer-format', schema: 3 }

test('parseNewerProfile accepts stops, opens and an empty value only', () => {
    assert.equal(parseNewerProfile('stops'), 'stops')
    assert.equal(parseNewerProfile('opens'), 'opens')
    assert.equal(parseNewerProfile(''), undefined)
    assert.equal(parseNewerProfile(undefined), undefined)
    assert.throws(() => parseNewerProfile('stop'), /--newer-profile takes stops or opens/)
})

test('a start that stopped at the unreadable store passes', () => {
    assert.deepEqual(failing(evaluateStoppedStart(stoppedRecord(), context)), [])
    const named = evaluateStoppedStart(stoppedRecord({ errorCode: 'NotReadableError' }), context)
    assert.deepEqual(failing(named), [])
})

test('a start that did anything else fails', () => {
    const started = evaluateStoppedStart(
        stoppedRecord({ outcome: 'started', errorCode: undefined }),
        context,
    )
    assert.equal(statusOf(started, 'stopped at the unreadable store'), 'FAIL')
    const other = evaluateStoppedStart(stoppedRecord({ errorCode: 'TypeError' }), context)
    assert.equal(statusOf(other, 'error class'), 'FAIL')
    const hidden = evaluateStoppedStart(stoppedRecord({ visible: false }), context)
    assert.equal(statusOf(hidden, 'notice is visible'), 'FAIL')
    const wrongVersion = evaluateStoppedStart(stoppedRecord({ frontendVersion: '0.0.1' }), context)
    assert.equal(statusOf(wrongVersion, 'bundled frontend version'), 'FAIL')
    assert.equal(evaluateStoppedStart(undefined, context)[0].status, 'FAIL')
})

const exit = (overrides = {}) => ({ code: 0, signal: null, ...overrides })

test('the stopped start exits 0, may wait for the native flush timeout, and saves nothing', () => {
    const waited = evaluateStoppedExit({
        run: 'newer-format',
        exit: exit(),
        stderr: '[quit] no flush confirmation from the frontend; exiting anyway',
        ack: undefined,
    })
    assert.deepEqual(failing(waited), [])
    assert.equal(statusOf(waited, 'flush timeout'), 'INFO')
    assert.deepEqual(
        failing(evaluateStoppedExit({ run: 'r', exit: exit(), stderr: '', ack: { saved: false } })),
        [],
    )
})

test('a save, a panic or a bad exit fails the stopped start', () => {
    const saved = evaluateStoppedExit({ run: 'r', exit: exit(), stderr: '', ack: { saved: true } })
    assert.equal(statusOf(saved, 'saved nothing'), 'FAIL')
    const panic = evaluateStoppedExit({ run: 'r', exit: exit(), stderr: "thread panicked at 'x'" })
    assert.equal(statusOf(panic, 'no panic'), 'FAIL')
    const killed = evaluateStoppedExit({
        run: 'r',
        exit: exit({ code: null, timedOut: true }),
        stderr: '',
    })
    assert.equal(statusOf(killed, 'exits with code 0'), 'FAIL')
})

test('the fixture needs data and the form it stands for', () => {
    assert.equal(evaluateFixtureSource([{ name: 'a', rows: 3, digest: 'x' }]).status, 'PASS')
    assert.equal(evaluateFixtureSource([]).status, 'FAIL')
    assert.equal(evaluateFixtureSource([{ name: 'a', rows: 0, digest: 'x' }]).status, 'FAIL')
    const newer = [{ nameStorage: 'blob', metadataVersion: '2' }]
    const older = [{ nameStorage: 'text', metadataVersion: '1' }]
    const form = (form, converted, metadata) =>
        evaluateFixtureForm({ form, converted, expected: 1, metadata }).status
    assert.equal(form('newer', 1, newer), 'PASS')
    assert.equal(form('older', 1, older), 'PASS')
    assert.equal(form('newer', 1, older), 'FAIL')
    assert.equal(form('older', 1, newer), 'FAIL')
    assert.equal(form('newer', 0, newer), 'FAIL')
    assert.equal(form('newer', 1, [{ nameStorage: 'text', metadataVersion: '2' }]), 'FAIL')
})

test('an untouched profile has the same records and still the newer metadata', () => {
    const same = [{ name: 'a', rows: 3, digest: 'x' }]
    const newer = [{ nameStorage: 'blob', metadataVersion: '2' }]
    assert.deepEqual(
        failing(evaluateUntouchedProfile({ before: same, after: [...same], metadata: newer })),
        [],
    )
    const changed = evaluateUntouchedProfile({
        before: same,
        after: [{ name: 'a', rows: 3, digest: 'y' }],
        metadata: newer,
    })
    assert.equal(statusOf(changed, 'every record is unchanged'), 'FAIL')
    const repaired = evaluateUntouchedProfile({
        before: same,
        after: same,
        metadata: [{ nameStorage: 'text', metadataVersion: '1' }],
    })
    assert.equal(statusOf(repaired, 'did not rewrite the metadata'), 'FAIL')
})

// The runs below rewrite a real (synthetic) profile folder, so they follow the platform
// the orchestration itself is limited to.
const onLinux = { skip: process.platform !== 'linux' }

/** A smoke profile folder with one database in the older format, as WebKitGTK 2.50 writes it. */
function olderProfile(t) {
    const root = mkdtempSync(join(tmpdir(), SMOKE_PROFILE_PREFIX))
    // Removed even when an assertion fails.
    t.after(() => rmSync(root, { recursive: true, force: true }))
    const folder = join(root, 'data', 'IndexedDB', 'v1', 'origin', 'hash')
    mkdirSync(folder, { recursive: true })
    const db = new DatabaseSync(join(folder, 'IndexedDB.sqlite3'))
    db.exec(`
        CREATE TABLE IDBDatabaseInfo (key TEXT NOT NULL UNIQUE ON CONFLICT REPLACE, value);
        CREATE TABLE Records (objectStoreID INTEGER NOT NULL, key BLOB NOT NULL, value);
    `)
    db.prepare('INSERT INTO IDBDatabaseInfo VALUES (?, ?)').run('DatabaseName', 'cannaguide-db')
    db.prepare('INSERT INTO IDBDatabaseInfo VALUES (?, ?)').run('MetadataVersion', '1')
    db.prepare('INSERT INTO Records VALUES (?, ?, ?)').run(
        1,
        new Uint8Array(Buffer.from('k')),
        new Uint8Array(Buffer.from('v')),
    )
    db.close()
    return root
}

/** Stand-ins for the smoke test's start steps: record the profile's form at each start. */
function recordingStarts(profile, { changeRecords = false, upgrades = true } = {}) {
    const calls = []
    const start = (stopped) => async (_ctx, run) => {
        calls.push({ run, stopped, form: readMetadata(profile)[0].nameStorage })
        if (changeRecords && stopped) {
            const db = new DatabaseSync(findIndexedDbFiles(profile)[0])
            db.prepare('UPDATE Records SET value = ?').run(new Uint8Array(Buffer.from('changed')))
            db.close()
        }
        // A WebKitGTK 2.52 runtime upgrades the older form while it opens the database.
        if (upgrades && run === 'restart-older-format') convertToNewerFormat(profile)
        return { exit: { code: 0 }, results: [{ name: `${run}: ran`, status: 'PASS' }] }
    }
    return { calls, starts: { restart: start(false), stopped: start(true) } }
}

test(
    'stops: the stopped start sees the newer form, the control start the original',
    onLinux,
    async (t) => {
        const profile = olderProfile(t)
        const { calls, starts } = recordingStarts(profile)
        const results = []
        await newerProfileRuns({ options: { newerProfile: 'stops' }, profile }, results, starts)
        assert.deepEqual(calls, [
            { run: 'newer-format', stopped: true, form: 'blob' },
            { run: 'restart-control', stopped: false, form: 'text' },
        ])
        assert.deepEqual(failing(results), [])
        assert.equal(statusOf(results, 'every record is unchanged'), 'PASS')
    },
)

test('stops: a start that changes a record is reported', onLinux, async (t) => {
    const profile = olderProfile(t)
    const { starts } = recordingStarts(profile, { changeRecords: true })
    const results = []
    await newerProfileRuns({ options: { newerProfile: 'stops' }, profile }, results, starts)
    assert.equal(statusOf(results, 'every record is unchanged'), 'FAIL')
})

test('opens: the older form is read, then the newer; no option: no run', onLinux, async (t) => {
    const profile = olderProfile(t)
    const { calls, starts } = recordingStarts(profile)
    const results = []
    await newerProfileRuns({ options: { newerProfile: 'opens' }, profile }, results, starts)
    assert.deepEqual(calls, [
        { run: 'restart-older-format', stopped: false, form: 'text' },
        { run: 'restart-newer-format', stopped: false, form: 'blob' },
    ])
    assert.equal(statusOf(results, 'older profile: fixture is in'), 'PASS')
    assert.equal(statusOf(results, 'newer profile: fixture is in'), 'PASS')
    assert.equal(statusOf(results, 'upgraded the metadata in place'), 'PASS')
    assert.deepEqual(failing(results), [])
    const none = recordingStarts(profile)
    const quiet = []
    await newerProfileRuns({ options: {}, profile }, quiet, none.starts)
    assert.deepEqual([none.calls.length, quiet.length], [0, 0])
})

test('opens: a start that leaves the older form unchanged is reported', onLinux, async (t) => {
    const profile = olderProfile(t)
    const { starts } = recordingStarts(profile, { upgrades: false })
    const results = []
    await newerProfileRuns({ options: { newerProfile: 'opens' }, profile }, results, starts)
    assert.equal(statusOf(results, 'upgraded the metadata in place'), 'FAIL')
})

/** Start steps that behave like `recordingStarts`, except that the named run throws. */
function throwingAt(profile, failing) {
    const { starts } = recordingStarts(profile)
    const guard = (step) => async (ctx, run) => {
        if (run === failing) throw new Error('database is locked')
        return step(ctx, run)
    }
    return { restart: guard(starts.restart), stopped: guard(starts.stopped) }
}

test(
    'opens: a scenario that throws is a failed check, earlier results stay',
    onLinux,
    async (t) => {
        const profile = olderProfile(t)
        const starts = throwingAt(profile, 'restart-newer-format')
        const results = []
        await newerProfileRuns({ options: { newerProfile: 'opens' }, profile }, results, starts)
        assert.equal(statusOf(results, 'the scenario ran to its end'), 'FAIL')
        // Everything the scenario had produced before the throw is still in the report.
        assert.equal(statusOf(results, 'older profile: fixture is in'), 'PASS')
        assert.equal(statusOf(results, 'restart-older-format: ran'), 'PASS')
        assert.equal(statusOf(results, 'upgraded the metadata in place'), 'PASS')
        assert.equal(statusOf(results, 'newer profile: fixture is in'), 'PASS')
    },
)

test('stops: a throw leaves the original profile for the runs after it', onLinux, async (t) => {
    for (const failing of ['newer-format', 'restart-control']) {
        const profile = olderProfile(t)
        const results = []
        const starts = throwingAt(profile, failing)
        await newerProfileRuns({ options: { newerProfile: 'stops' }, profile }, results, starts)
        assert.equal(statusOf(results, 'the scenario ran to its end'), 'FAIL', failing)
        assert.equal(statusOf(results, 'newer profile: fixture is in'), 'PASS', failing)
        assert.equal(readMetadata(profile)[0].nameStorage, 'text', `${failing}: restored`)
    }
})

test('stops: the backup folder is gone after a throw', onLinux, async (t) => {
    const profile = olderProfile(t)
    const backups = []
    const trackDir = (dir) => {
        backups.push(dir)
        return dir
    }
    const starts = throwingAt(profile, 'newer-format')
    const ctx = { options: { newerProfile: 'stops' }, profile, trackDir }
    await newerProfileRuns(ctx, [], starts)
    assert.equal(backups.length, 1)
    assert.equal(existsSync(backups[0]), false)
})

test('the upgrade check wants every database in the newer form', () => {
    const newer = { nameStorage: 'blob', metadataVersion: '2' }
    assert.equal(evaluateUpgrade([newer, newer]).status, 'PASS')
    assert.equal(
        evaluateUpgrade([newer, { nameStorage: 'text', metadataVersion: '1' }]).status,
        'FAIL',
    )
    assert.equal(evaluateUpgrade([]).status, 'FAIL')
})

test('a stopped start whose output stays open fails', () => {
    const exit = { code: 0, signal: null, drainTimedOut: true }
    const results = evaluateStoppedExit({ run: 'x', exit, stderr: '', ack: undefined })
    assert.equal(statusOf(results, 'output closed after the exit'), 'FAIL')
})
