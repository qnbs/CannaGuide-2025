import assert from 'node:assert/strict'
import { test } from 'node:test'

import {
    FEED_HOST,
    SCENARIOS,
    STATE_DATABASE,
    cardChecks,
    dataChecks,
    evaluateScenario,
    failures,
    markdownReport,
    processChecks,
    quietChecks,
    requestChecks,
    scenarioNames,
} from './desktop-updater-qualify-lib.mjs'
import { FEED_PATH } from './desktop-updater-feed.mjs'

const feedRequest = { method: 'GET', path: FEED_PATH, at: 1 }
const assetRequest = { method: 'GET', path: '/asset/linux-x86_64-appimage-1.12.3', at: 2 }
const allowed = { target: FEED_HOST, allowed: true, at: 1 }

const keys = (stateKeys = ['a', 'b']) => [
    { name: 'CannaGuideDB', file: 'one', keys: ['k1', 'k2'] },
    { name: STATE_DATABASE, file: 'two', keys: stateKeys },
]
const metadata = [
    { name: 'CannaGuideDB', nameStorage: 'text', metadataVersion: '1' },
    { name: STATE_DATABASE, nameStorage: 'text', metadataVersion: '1' },
]
const info = [
    { file: 'one', digest: 'unchanged' },
    { file: 'two', digest: 'unchanged' },
]
const records = [
    { name: 'CannaGuideDB', file: 'one', rows: 2, digest: 'catalog' },
    { name: STATE_DATABASE, file: 'two', rows: 2, digest: 'app-state' },
]
const snapshot = (overrides = {}) => ({
    metadata,
    info,
    records,
    keys: keys(),
    error: null,
    ...overrides,
})

const OMIT_CARD = [
    'App updates',
    'The update failed: None of the fallback platforms ["linux-x86_64-appimage"] were found',
    'Check for updates',
]
const CONTROL_CARD = ['The update failed: Invalid encoding in minisign data', 'Download update']
const NO_CA_CARD = [
    'The update failed: error sending request for url (https://github.com)',
    'Check for updates',
]

const QUIET_CARD = ['App updates', 'Check for updates']

const observed = (name, overrides = {}) => ({
    aliveAtEnd: true,
    stoppedOnRequest: true,
    baselineStopped: true,
    offeredVersion: '1.12.3',
    textsBefore: QUIET_CARD,
    requests:
        name === 'control'
            ? [feedRequest, assetRequest]
            : name === 'omit-no-ca'
              ? []
              : [feedRequest, feedRequest],
    requestsBefore: name === 'omit-no-ca' ? [] : [feedRequest],
    proxiedBefore: [allowed],
    proxied: [allowed, allowed],
    tlsErrors: name === 'omit-no-ca' ? Array(2).fill('ERR_SSL_TLSV1_ALERT_UNKNOWN_CA') : [],
    texts: { control: CONTROL_CARD, omit: OMIT_CARD, 'omit-no-ca': NO_CA_CARD }[name],
    before: snapshot(),
    after: snapshot(),
    ...overrides,
})

const failed = (results) => failures(results).map((result) => result.name)

test('every scenario passes on the observation it expects', () => {
    for (const name of scenarioNames()) {
        assert.deepEqual(failed(evaluateScenario(name, observed(name))), [], name)
    }
})

test('the scenarios are the three the qualification needs, each fully specified', () => {
    assert.deepEqual(scenarioNames(), ['omit', 'control', 'omit-no-ca'])
    const plain = (scenario) => ({ ...scenario, card: String(scenario.card) })
    assert.deepEqual(plain(SCENARIOS.omit), {
        feed: 'omit',
        trustCa: true,
        action: 'check',
        assets: 0,
        feedRequests: [2, 2],
        card: String(/The update failed: .*None of the fallback platforms/i),
        button: 'Check for updates',
    })
    assert.deepEqual(plain(SCENARIOS.control), {
        feed: 'control',
        trustCa: true,
        action: 'download',
        assets: 1,
        feedRequests: [1, 1],
        card: String(/The update failed: .*Invalid encoding in minisign data/i),
        button: 'Download update',
    })
    assert.deepEqual(plain(SCENARIOS['omit-no-ca']), {
        feed: 'omit',
        trustCa: false,
        action: 'check',
        assets: 0,
        feedRequests: [0, 0],
        card: String(/The update failed: .*error sending request for url/i),
        button: 'Check for updates',
    })
})

test('an asset request in the omit scenario fails it', () => {
    const results = requestChecks(
        'omit',
        observed('omit', { requests: [feedRequest, feedRequest, assetRequest] }),
    )
    assert.deepEqual(failed(results), ['omit: asset requests'])
})

test('a polling loop fails the feed count', () => {
    const results = requestChecks(
        'omit',
        observed('omit', { requests: [feedRequest, feedRequest, feedRequest] }),
    )
    assert.deepEqual(failed(results), ['omit: feed requests'])
})

test('a request to any other path fails', () => {
    const results = requestChecks(
        'omit',
        observed('omit', {
            requests: [feedRequest, feedRequest, { method: 'GET', path: '/x', at: 3 }],
        }),
    )
    assert.deepEqual(failed(results), ['omit: no other request reached the server'])
})

test('a host the proxy refused fails, and so does a run that never used the proxy', () => {
    const refused = { target: 'example.org:443', allowed: false, at: 2 }
    assert.deepEqual(
        failed(requestChecks('omit', observed('omit', { proxied: [allowed, refused] }))),
        ['omit: no unexpected CONNECT target'],
    )
    assert.deepEqual(failed(requestChecks('omit', observed('omit', { proxied: [] }))), [
        'omit: the app used the proxy',
    ])
})

test('the control must download exactly once', () => {
    assert.deepEqual(
        failed(requestChecks('control', observed('control', { requests: [feedRequest] }))),
        ['control: asset requests'],
    )
    assert.deepEqual(
        failed(
            requestChecks(
                'control',
                observed('control', { requests: [feedRequest, assetRequest, assetRequest] }),
            ),
        ),
        ['control: asset requests'],
    )
    const otherAsset = { ...assetRequest, path: `${assetRequest.path}?unexpected=1` }
    assert.deepEqual(
        failed(
            requestChecks('control', observed('control', { requests: [feedRequest, otherAsset] })),
        ),
        ['control: asset requests'],
    )
})

test('without the CA a feed request means the interception was not what it was meant to be', () => {
    const results = requestChecks('omit-no-ca', observed('omit-no-ca', { requests: [feedRequest] }))
    assert.deepEqual(failed(results), ['omit-no-ca: feed requests'])
})

test('a failed manual request needs separate evidence from the startup check', () => {
    const startupOnly = observed('omit', { requests: [feedRequest], proxied: [allowed] })
    assert.deepEqual(failed(evaluateScenario('omit', startupOnly)), [
        'omit: feed requests',
        'omit: startup and manual traffic were both observed',
    ])
    const brokenTunnel = observed('omit-no-ca', { tlsErrors: ['ECONNRESET'] })
    assert.deepEqual(failed(evaluateScenario('omit-no-ca', brokenTunnel)), [
        'omit-no-ca: TLS trust behaved as expected',
    ])
    const extraFailure = observed('omit-no-ca')
    extraFailure.tlsErrors.push('ECONNRESET')
    assert.deepEqual(failed(evaluateScenario('omit-no-ca', extraFailure)), [
        'omit-no-ca: TLS trust behaved as expected',
    ])
})

test('a card without the error text, or without its button, fails', () => {
    assert.deepEqual(failed(cardChecks('omit', ['App updates', 'Check for updates'])), [
        'omit: the card reports the failed update',
    ])
    assert.deepEqual(failed(cardChecks('omit', [OMIT_CARD[1]])), [
        'omit: the card offers "Check for updates" again',
    ])
    assert.deepEqual(failed(cardChecks('control', OMIT_CARD)), [
        'control: the card reports the failed update',
        'control: the card offers "Download update" again',
    ])
})

test('a lost record, an empty first start and a migrated database each fail', () => {
    const lost = snapshot({ keys: keys(['a']) })
    assert.deepEqual(failed(dataChecks('omit', snapshot(), lost)), ['omit: no record was lost'])
    const empty = snapshot({ keys: keys([]) })
    assert.deepEqual(failed(dataChecks('omit', empty, empty)), [
        'omit: the first start wrote the saved state',
    ])
    const migrated = snapshot({
        metadata: metadata.map((entry) => ({
            ...entry,
            nameStorage: 'blob',
            metadataVersion: '2',
        })),
    })
    assert.deepEqual(failed(dataChecks('omit', snapshot(), migrated)), [
        'omit: the update flow did not migrate the databases',
    ])
    const changedInfo = snapshot({ info: [{ ...info[0], digest: 'different' }, info[1]] })
    assert.deepEqual(failed(dataChecks('omit', snapshot(), changedInfo)), [
        'omit: the update flow did not migrate the databases',
    ])
})

test('records that are only added are not a loss', () => {
    const postSave = [{ ...records[0] }, { ...records[1], rows: 3, digest: 'additional-state' }]
    assert.deepEqual(
        failed(
            dataChecks(
                'omit',
                snapshot(),
                snapshot({ keys: keys(['a', 'b', 'c']), records: postSave }),
            ),
        ),
        [],
    )
    postSave[0].digest = 'changed-catalog-value'
    assert.deepEqual(failed(dataChecks('omit', snapshot(), snapshot({ records: postSave }))), [
        'omit: seeded catalog values were preserved',
    ])
})

test('a profile without databases proves nothing', () => {
    const none = { metadata: [], keys: [] }
    assert.equal(failed(dataChecks('omit', none, none)).length > 0, true)
})

test('an app that died, or had to be killed, fails', () => {
    assert.deepEqual(
        failed(
            processChecks('omit', {
                aliveAtEnd: false,
                stoppedOnRequest: true,
                baselineStopped: true,
            }),
        ),
        ['omit: the app kept running through the update flow'],
    )
    assert.deepEqual(
        failed(
            processChecks('omit', {
                aliveAtEnd: true,
                stoppedOnRequest: false,
                baselineStopped: true,
            }),
        ),
        ['omit: the app stopped when asked'],
    )
})

test('the report is a markdown table and keeps a pipe in a detail from breaking it', () => {
    const report = markdownReport('omit on Ubuntu', [{ name: 'x', status: 'FAIL', detail: 'a|b' }])
    assert.match(report, /^### omit on Ubuntu/)
    assert.match(report, /\| FAIL \| x \| a\/b \|/)
})

test('a first start that did not stop when asked fails', () => {
    assert.deepEqual(
        failed(
            processChecks('omit', {
                aliveAtEnd: true,
                stoppedOnRequest: true,
                baselineStopped: false,
            }),
        ),
        ['omit: the first start stopped when asked'],
    )
})

test('an error on the card before the user acts fails the quiet start check', () => {
    assert.deepEqual(failed(quietChecks('omit', QUIET_CARD)), [])
    assert.deepEqual(failed(quietChecks('omit', [])), ['omit: the start check left the card quiet'])
    assert.deepEqual(failed(quietChecks('omit', ['The update failed: boom'])), [
        'omit: the start check left the card quiet',
    ])
    const results = evaluateScenario(
        'omit',
        observed('omit', { textsBefore: ['The update failed: boom'] }),
    )
    assert.deepEqual(failed(results), ['omit: the start check left the card quiet'])
})

test('a snapshot that could not be read fails with its reason, not as an empty database', () => {
    const broken = snapshot({ metadata: [], keys: [], error: 'database disk image is malformed' })
    const results = dataChecks('omit', snapshot(), broken)
    assert.ok(failed(results).includes('omit: the saved data could be read'))
    assert.match(results.find((entry) => entry.name.endsWith('could be read')).detail, /malformed/)
})
