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
    evaluateKeptRecords,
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
        view: 'notice',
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
    assert.equal(statusOf(hidden, 'window is visible'), 'FAIL')
    assert.equal(statusOf(hidden, 'recovery notice is rendered'), 'PASS')
    // A visible page that reports the outcome but renders no recovery notice must fail.
    for (const view of ['none', 'app', 'dialog', undefined]) {
        const bare = evaluateStoppedStart(stoppedRecord({ view, visible: true }), context)
        assert.equal(statusOf(bare, 'recovery notice is rendered'), 'FAIL', String(view))
        assert.equal(statusOf(bare, 'window is visible'), 'PASS')
        assert.ok(failing(bare).length > 0)
    }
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
    const state = (rows) => ({ name: 'CannaGuideStateDB', rows, digest: 'x' })
    const other = (rows, name = 'cannaguide-crdt-v1') => ({ name, rows, digest: 'y' })
    assert.equal(evaluateFixtureSource([state(3)]).status, 'PASS')
    // A legitimately empty database next to the populated state database is allowed...
    const withEmpty = evaluateFixtureSource([other(0), state(3), other(777, 'CannaGuideDB')])
    assert.equal(withEmpty.status, 'PASS')
    assert.match(withEmpty.detail, /empty, allowed: cannaguide-crdt-v1/)
    // ...but missing or empty required state is not, whatever else holds rows.
    assert.equal(evaluateFixtureSource([]).status, 'FAIL')
    assert.equal(evaluateFixtureSource([state(0), other(5)]).status, 'FAIL')
    assert.equal(evaluateFixtureSource([other(5), other(9, 'CannaGuideDB')]).status, 'FAIL')
    assert.equal(evaluateFixtureSource([state(3), state(0)]).status, 'FAIL')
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

test('an untouched profile has the same records, metadata rows and newer form', () => {
    const same = [{ name: 'a', rows: 3, digest: 'x' }]
    const info = [{ name: 'a', rows: 2, digest: 'i' }]
    const newer = [{ nameStorage: 'blob', metadataVersion: '2' }]
    const run = (over) =>
        evaluateUntouchedProfile({
            before: same,
            after: same,
            metadata: newer,
            infoBefore: info,
            infoAfter: info,
            ...over,
        })
    assert.deepEqual(failing(run({})), [])
    const records = run({ after: [{ name: 'a', rows: 3, digest: 'y' }] })
    assert.equal(statusOf(records, 'every record is unchanged'), 'FAIL')
    // The storage class or another row can change while the decoded version stays '2'.
    const rows = run({ infoAfter: [{ name: 'a', rows: 2, digest: 'j' }] })
    assert.equal(statusOf(rows, 'every metadata row is unchanged'), 'FAIL')
    const repaired = run({ metadata: [{ nameStorage: 'text', metadataVersion: '1' }] })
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
    db.prepare('INSERT INTO IDBDatabaseInfo VALUES (?, ?)').run('DatabaseName', 'CannaGuideStateDB')
    db.prepare('INSERT INTO IDBDatabaseInfo VALUES (?, ?)').run('MetadataVersion', '1')
    for (const suffix of ['', '-backup', '-revision']) {
        const name = 'cannaguide-redux-storage' + suffix
        const key = Buffer.concat([
            Buffer.from([0, 0x60, name.length, 0, 0, 0]),
            Buffer.from(name, 'utf16le'),
        ])
        db.prepare('INSERT INTO Records VALUES (?, CAST(? AS TEXT), ?)').run(
            1,
            key,
            Buffer.from('v'),
        )
    }
    db.close()
    return root
}

/** Stand-ins for the smoke test's start steps: record the profile's form at each start. */
function recordingStarts(
    profile,
    { changeRecords = false, upgrades = true, mutateInfo, during } = {},
) {
    const calls = []
    const start = (stopped) => async (_ctx, run) => {
        calls.push({ run, stopped, form: readMetadata(profile)[0].nameStorage })
        if (changeRecords && stopped) {
            const db = new DatabaseSync(findIndexedDbFiles(profile)[0])
            db.prepare('UPDATE Records SET value = ?').run(new Uint8Array(Buffer.from('changed')))
            db.close()
        }
        if (during?.run === run) {
            const db = new DatabaseSync(findIndexedDbFiles(profile)[0])
            db.exec(during.sql)
            db.close()
        }
        if (mutateInfo && stopped) {
            const db = new DatabaseSync(findIndexedDbFiles(profile)[0])
            db.exec(mutateInfo)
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

// The records and the database name stay as they were: only the metadata rows differ.
const METADATA_MUTATIONS = {
    'the version changes its storage class': `UPDATE IDBDatabaseInfo SET value = x'32' WHERE key = 'MetadataVersion'`,
    'another row appears': `INSERT INTO IDBDatabaseInfo VALUES ('Extra', 'x')`,
    'the version value changes': `UPDATE IDBDatabaseInfo SET value = '3' WHERE key = 'MetadataVersion'`,
}

for (const [title, mutateInfo] of Object.entries(METADATA_MUTATIONS)) {
    test(`stops: a start after which ${title} is reported`, onLinux, async (t) => {
        const profile = olderProfile(t)
        const { starts } = recordingStarts(profile, { mutateInfo })
        const results = []
        await newerProfileRuns({ options: { newerProfile: 'stops' }, profile }, results, starts)
        assert.equal(statusOf(results, 'every metadata row is unchanged'), 'FAIL')
        assert.equal(statusOf(results, 'every record is unchanged'), 'PASS')
    })
}

test(
    'opens: require a real unsupported state fixture and reject any stopped write',
    onLinux,
    async (t) => {
        const profile = olderProfile(t)
        const { starts } = recordingStarts(profile, { changeRecords: true })
        const results = []
        const stop = starts.stopped
        starts.stopped = async (ctx, run) => {
            assert.equal(readMetadata(profile)[0].metadataVersion, '3')
            return stop(ctx, run)
        }
        await newerProfileRuns({ options: { newerProfile: 'opens' }, profile }, results, starts)
        assert.equal(statusOf(results, 'every record is unchanged'), 'FAIL')
        assert.equal(readMetadata(profile)[0].metadataVersion, '2')
    },
)

test('opens: a partial state store must not count as a recovery test', onLinux, async (t) => {
    const profile = olderProfile(t)
    const db = new DatabaseSync(findIndexedDbFiles(profile)[0])
    db.exec('DELETE FROM Records WHERE rowid = 2')
    db.close()
    const { starts, calls } = recordingStarts(profile)
    const results = []
    await newerProfileRuns({ options: { newerProfile: 'opens' }, profile }, results, starts)
    assert.equal(statusOf(results, 'scenario ran to its end'), 'FAIL')
    assert.ok(!calls.some(({ stopped }) => stopped))
})

test(
    'opens: changing one serialized key after its NUL prefix fails the stop check',
    onLinux,
    async (t) => {
        const profile = olderProfile(t)
        const during = {
            run: 'unsupported-format',
            sql: "UPDATE Records SET key = CAST(x'0060010000007800' AS TEXT) WHERE rowid = 2",
        }
        const { starts } = recordingStarts(profile, { during })
        const results = []
        await newerProfileRuns({ options: { newerProfile: 'opens' }, profile }, results, starts)
        assert.equal(statusOf(results, 'every record is unchanged'), 'FAIL')
    },
)

test('opens: the older form is read, then the newer; no option: no run', onLinux, async (t) => {
    const profile = olderProfile(t)
    const { calls, starts } = recordingStarts(profile)
    const results = []
    await newerProfileRuns({ options: { newerProfile: 'opens' }, profile }, results, starts)
    assert.deepEqual(calls, [
        { run: 'restart-older-format', stopped: false, form: 'text' },
        { run: 'restart-newer-format', stopped: false, form: 'blob' },
        { run: 'unsupported-format', stopped: true, form: 'blob' },
        { run: 'restart-control', stopped: false, form: 'blob' },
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

test('kept records: values may change, a missing key or database may not', () => {
    const before = [{ name: 'a', file: 'one/db', keys: ['k1', 'k2'] }]
    const status = (after) => evaluateKeptRecords('run', before, after).status
    const same = { name: 'a', file: 'one/db' }
    assert.equal(status([{ ...same, keys: ['k1', 'k2'] }]), 'PASS')
    assert.equal(status([{ ...same, keys: ['k1', 'k2', 'k3'] }]), 'PASS', 'a new record is fine')
    assert.equal(status([{ ...same, keys: ['k1'] }]), 'FAIL', 'one record is gone')
    assert.equal(
        status([{ name: 'a', file: 'two/db', keys: ['k1', 'k2'] }]),
        'FAIL',
        'file is gone',
    )
    assert.equal(status([]), 'FAIL')
    assert.equal(evaluateKeptRecords('run', [], [{ ...same, keys: ['k1'] }]).status, 'FAIL')
    const result = evaluateKeptRecords('run', before, [{ ...same, keys: ['k2'] }])
    assert.match(result.detail, /a \[one\/db\]: 1 of 2/)
})

test('kept records: two databases of one name are told apart by their file', () => {
    // The same record key in both: merging them by name would hide a loss in one.
    const entry = (file, keys) => ({ name: 'CannaGuideDB', file, keys })
    const before = [entry('origin-a/db', ['k1', 'k2']), entry('origin-b/db', ['k1', 'k2'])]
    const lostInOne = [entry('origin-a/db', ['k1', 'k2']), entry('origin-b/db', ['k2'])]
    const result = evaluateKeptRecords('run', before, lostInOne)
    assert.equal(result.status, 'FAIL')
    assert.match(result.detail, /\[origin-b\/db\]: 1 of 2/)
    assert.equal(evaluateKeptRecords('run', before, [...before].reverse()).status, 'PASS')
})

// What a start may do to the records of the fixture (one database, three records).
const RECORD_CHANGES = {
    'the value is rewritten': {
        sql: `UPDATE Records SET value = x'6e6577'`,
        status: 'PASS',
    },
    'the record is deleted': { sql: 'DELETE FROM Records', status: 'FAIL' },
    'the key changes its storage class': {
        sql: 'UPDATE Records SET key = CAST(key AS BLOB)',
        status: 'FAIL',
    },
}

for (const [title, { sql, status }] of Object.entries(RECORD_CHANGES)) {
    test(`opens: when ${title}, the check says ${status}`, onLinux, async (t) => {
        const profile = olderProfile(t)
        const during = { run: 'restart-older-format', sql }
        const { starts } = recordingStarts(profile, { during })
        const results = []
        await newerProfileRuns({ options: { newerProfile: 'opens' }, profile }, results, starts)
        assert.equal(statusOf(results, 'restart-older-format: no record was lost'), status)
        // The next start is judged against the profile as the previous one left it.
        assert.equal(statusOf(results, 'restart-newer-format: no record was lost'), 'PASS')
    })
}

test('stops: the control start is checked for lost records too', onLinux, async (t) => {
    const profile = olderProfile(t)
    const during = { run: 'restart-control', sql: 'DELETE FROM Records' }
    const { starts } = recordingStarts(profile, { during })
    const results = []
    await newerProfileRuns({ options: { newerProfile: 'stops' }, profile }, results, starts)
    assert.equal(statusOf(results, 'restart-control: no record was lost'), 'FAIL')
    assert.equal(statusOf(results, 'every record is unchanged'), 'PASS')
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

/** Start steps for `stops` that delete the backup's copy of the profile, then end as told. */
function losingBackup(profile, { throws }) {
    const backups = []
    const lose = async (_ctx, run) => {
        rmSync(join(backups[0], 'profile'), { recursive: true, force: true })
        if (throws) throw new Error('database is locked')
        return { exit: { code: 0 }, results: [{ name: `${run}: ran`, status: 'PASS' }] }
    }
    const trackDir = (dir) => {
        backups.push(dir)
        return dir
    }
    const ctx = { options: { newerProfile: 'stops' }, profile, trackDir }
    return { ctx, starts: { stopped: lose } }
}

test('stops: a restore that fails after a throw is its own check', onLinux, async (t) => {
    const profile = olderProfile(t)
    const { ctx, starts } = losingBackup(profile, { throws: true })
    const results = []
    await newerProfileRuns(ctx, results, starts)
    assert.equal(statusOf(results, 'restored after the failure'), 'FAIL')
    const scenario = results.find((result) => result.name.includes('the scenario ran to its end'))
    assert.match(scenario.detail, /database is locked/, 'the original error is the one reported')
})

test('stops: a failed restore on the normal path is tried once', onLinux, async (t) => {
    const profile = olderProfile(t)
    const { ctx, starts } = losingBackup(profile, { throws: false })
    const results = []
    await newerProfileRuns(ctx, results, starts)
    // No second attempt in the finally block: its error would replace this one.
    assert.equal(statusOf(results, 'restored after the failure'), undefined)
    const scenario = results.find((result) => result.name.includes('the scenario ran to its end'))
    assert.match(scenario.detail, /ENOENT|no such file/i)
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
