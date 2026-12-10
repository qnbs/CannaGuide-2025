/**
 * What the native updater qualification of an already published AppImage checks (GH #987 /
 * #995), as pure functions: no process, no network, no file is touched here, so every verdict
 * can be tested with synthetic observations. `desktop-updater-qualify.mjs` collects them.
 *
 * A scenario is one feed (see `desktop-updater-feed.mjs`) plus one user action:
 *   omit        the feed keeps the DEB entry but omits both AppImage aliases; one manual check
 *   control     the feed has linux entries with a signature that cannot verify; the download is
 *               started and must be rejected (proves the interception and the signature check)
 *   omit-no-ca  the omit feed, but the app does not trust the throwaway CA: no request may
 *               reach the feed (proves the CA is what makes the other two meaningful)
 */
import { evaluateKeptRecords } from './desktop-smoke-newer-profile.mjs'
import { ASSET_PREFIX, summarizeRequests } from './desktop-updater-feed.mjs'

/** The only database whose rows the first start must have written (Redux persistence). */
export const STATE_DATABASE = 'CannaGuideStateDB'
const CATALOG_DATABASE = 'CannaGuideDB'
/** The one host the proxy lets through (the updater endpoint named in tauri.conf.json). */
export const FEED_HOST = 'github.com:443'

// The wording of the v1.12.2 card; the text comes from the Tauri updater plugin.
export const SCENARIOS = {
    omit: {
        feed: 'omit',
        trustCa: true,
        action: 'check',
        assets: 0,
        feedRequests: [2, 2],
        card: /The update failed: .*None of the fallback platforms/i,
        button: 'Check for updates',
    },
    control: {
        feed: 'control',
        trustCa: true,
        action: 'download',
        assets: 1,
        feedRequests: [1, 1],
        card: /The update failed: .*Invalid encoding in minisign data/i,
        button: 'Download update',
    },
    'omit-no-ca': {
        feed: 'omit',
        trustCa: false,
        action: 'check',
        assets: 0,
        feedRequests: [0, 0],
        card: /The update failed: .*error sending request for url/i,
        button: 'Check for updates',
    },
}

export const scenarioNames = () => Object.keys(SCENARIOS)

const check = (name, ok, detail) => ({ name, status: ok ? 'PASS' : 'FAIL', detail })
const inRange = (value, [low, high]) => value >= low && value <= high
const rangeText = ([low, high]) => (low === high ? `${low}` : `${low} to ${high}`)

/** What the feed server and the proxy saw: the counts one scenario may cause. */
export function requestChecks(name, { requests, proxied, offeredVersion }) {
    const scenario = SCENARIOS[name]
    const { feed, asset, other } = summarizeRequests(requests)
    const expectedAsset = `${ASSET_PREFIX}linux-x86_64-appimage-${offeredVersion}`
    const unexpectedAsset =
        name === 'control' &&
        requests.some(({ path }) => path.startsWith(ASSET_PREFIX) && path !== expectedAsset)
    const refused = proxied.filter((entry) => !entry.allowed)
    return [
        check(
            `${name}: feed requests`,
            inRange(feed, scenario.feedRequests),
            `${feed}, expected ${rangeText(scenario.feedRequests)}`,
        ),
        check(
            `${name}: asset requests`,
            asset === scenario.assets && !unexpectedAsset,
            `${asset}, expected ${scenario.assets}`,
        ),
        check(`${name}: no other request reached the server`, other === 0, `${other}`),
        check(
            `${name}: the app used the proxy`,
            proxied.some((entry) => entry.allowed),
            `${proxied.length} connection(s)`,
        ),
        check(
            `${name}: no unexpected CONNECT target`,
            refused.length === 0,
            refused.map((entry) => entry.target).join(', ') || FEED_HOST,
        ),
    ]
}

function networkPhaseChecks(name, { requestsBefore, proxiedBefore, proxied, tlsErrors }) {
    const scenario = SCENARIOS[name]
    const startup = summarizeRequests(requestsBefore)
    const expectedStartupFeed = scenario.trustCa ? 1 : 0
    const caRejected = tlsErrors.filter((code) =>
        /ALERT_(UNKNOWN_CA|CERTIFICATE_UNKNOWN)/.test(code),
    )
    return [
        check(
            `${name}: startup and manual traffic were both observed`,
            startup.feed === expectedStartupFeed &&
                startup.asset === 0 &&
                startup.other === 0 &&
                proxiedBefore.length === 1 &&
                proxied.length === 2,
            `startup: ${startup.feed} feed, ${startup.asset} asset, ${proxiedBefore.length} CONNECT; total: ${proxied.length} CONNECT`,
        ),
        check(
            `${name}: TLS trust behaved as expected`,
            scenario.trustCa
                ? tlsErrors.length === 0
                : tlsErrors.length === 2 && caRejected.length === 2,
            tlsErrors.join(', ') || 'no TLS errors',
        ),
    ]
}

/** What the update card said after the action: the error text and a usable button. */
export function cardChecks(name, texts) {
    const scenario = SCENARIOS[name]
    return [
        check(
            `${name}: the card reports the failed update`,
            texts.some((text) => scenario.card.test(text)),
            texts.find((text) => /^The update/i.test(text)) ?? 'no update text on screen',
        ),
        check(
            `${name}: the card offers "${scenario.button}" again`,
            texts.includes(scenario.button),
            `${texts.length} texts on screen`,
        ),
    ]
}

const stateRows = (keys) => keys.find((entry) => entry.name === STATE_DATABASE)?.keys.length ?? 0
const catalog = (snapshot) =>
    snapshot.records?.filter((entry) => entry.name === CATALOG_DATABASE) ?? []

/** The saved data before and after the update flow: nothing may be lost or migrated. */
export function dataChecks(name, before, after) {
    const sameMetadata =
        before.info?.length > 0 &&
        JSON.stringify(before.info) === JSON.stringify(after.info) &&
        JSON.stringify(before.metadata) === JSON.stringify(after.metadata)
    const unreadable = [before.error, after.error].filter(Boolean)
    const catalogBefore = catalog(before)
    const seededRows = catalogBefore.reduce((total, entry) => total + entry.rows, 0)
    const catalogPreserved =
        seededRows > 0 && JSON.stringify(catalogBefore) === JSON.stringify(catalog(after))
    return [
        check(
            `${name}: the saved data could be read`,
            unreadable.length === 0,
            unreadable.join('; ') || 'both snapshots read',
        ),
        check(
            `${name}: the first start wrote the saved state`,
            stateRows(before.keys) > 0,
            `${STATE_DATABASE}: ${stateRows(before.keys)} record(s)`,
        ),
        evaluateKeptRecords(name, before.keys, after.keys),
        check(
            `${name}: seeded catalog values were preserved`,
            catalogPreserved,
            `${seededRows} seeded record(s)`,
        ),
        check(
            `${name}: the update flow did not migrate the databases`,
            sameMetadata,
            after.metadata
                .map((entry) => `${entry.nameStorage}/${entry.metadataVersion}`)
                .join(', ') || 'no database',
        ),
    ]
}

/** Both starts: the app must stop when asked, and the second must still be running when the flow ends. */
export function processChecks(name, { aliveAtEnd, stoppedOnRequest, baselineStopped }) {
    return [
        check(
            `${name}: the first start stopped when asked`,
            baselineStopped,
            baselineStopped
                ? 'exit 0 with saved acknowledgement'
                : 'successful save acknowledgement missing',
        ),
        check(
            `${name}: the app kept running through the update flow`,
            aliveAtEnd,
            String(aliveAtEnd),
        ),
        check(
            `${name}: the app stopped when asked`,
            stoppedOnRequest,
            stoppedOnRequest
                ? 'exit 0 with saved acknowledgement'
                : 'successful save acknowledgement missing',
        ),
    ]
}

/** The start check is quiet: before the user acts, the card shows no error. */
export function quietChecks(name, textsBefore) {
    const shown = textsBefore.find((text) => /update failed/i.test(text))
    const visible = textsBefore.includes('App updates')
    return [
        check(
            `${name}: the start check left the card quiet`,
            visible && shown === undefined,
            shown ?? (visible ? 'no error text' : 'the update card was not captured'),
        ),
    ]
}

/** Every check of one scenario, in the order a reader follows the run. */
export function evaluateScenario(name, observed) {
    return [
        ...processChecks(name, observed),
        ...quietChecks(name, observed.textsBefore),
        ...requestChecks(name, observed),
        ...networkPhaseChecks(name, observed),
        ...cardChecks(name, observed.texts),
        ...dataChecks(name, observed.before, observed.after),
    ]
}

export const failures = (results) => results.filter((result) => result.status !== 'PASS')

/** A markdown table for the job summary; the table is the evidence a reader checks. */
export function markdownReport(title, results) {
    const rows = results.map(
        (result) =>
            `| ${result.status} | ${result.name} | ${String(result.detail).replace(/\|/g, '/')} |`,
    )
    return [
        `### ${title}`,
        '',
        '| Result | Check | Detail |',
        '| --- | --- | --- |',
        ...rows,
        '',
    ].join('\n')
}
