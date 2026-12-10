#!/usr/bin/env node
/**
 * Native updater qualification of an already published AppImage (GH #987 / #995): the app
 * is started twice on one synthetic profile -- once to write its saved state, once to run
 * the update flow of a scenario against a synthetic feed -- and the requests, the update
 * card and the saved data are judged by `desktop-updater-qualify-lib.mjs`.
 *
 *   dbus-run-session -- xvfb-run -a -s "-screen 0 1280x800x24" \
 *     node scripts/desktop-updater-qualify.mjs --appimage <file> --scenario omit --out <dir>
 *
 * Exit codes: 0 every check passed, 1 a check failed, 2 the arguments are wrong.
 * Everything is synthetic and local: a throwaway CA, a signature that cannot verify, an
 * asset that is not a program. Nothing is installed and nothing leaves the machine.
 */
import { appendFileSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

import { offeredVersion, parseCli } from './desktop-updater-qualify-cli.mjs'
import {
    SCENARIOS,
    evaluateScenario,
    failures,
    markdownReport,
} from './desktop-updater-qualify-lib.mjs'
import {
    appEnvironment,
    createProbe,
    createProfile,
    createWindowWaiter,
    emergencyCleanup,
    extractMode,
    releaseDir,
    snapshotProfile,
    startInterception,
    trackDir,
} from './desktop-updater-harness.mjs'
import { baselinePhase, updatePhase } from './desktop-updater-phases.mjs'

const countKeys = (snapshot) =>
    snapshot.keys.map(({ name, keys }) => ({ name, records: keys.length }))

async function runScenario(options, work) {
    const scenario = SCENARIOS[options.scenario]
    const out = resolve(options.out)
    mkdirSync(out, { recursive: true })
    const log = (line) => {
        const text = `${new Date().toISOString()} ${line}`
        console.log(text)
        appendFileSync(join(out, 'qualification.log'), `${text}\n`)
    }
    const interception = await startInterception({
        feedVariant: scenario.feed,
        version: offeredVersion(options.installed),
        currentVersion: options.installed,
        workDir: work,
    })
    const profile = createProfile()
    const probe = createProbe()
    const extractAndRun = extractMode(options['extract-and-run'])
    log(`AppImage mode: ${extractAndRun ? 'extract-and-run' : 'FUSE'}`)
    const ctx = {
        appimage: options.appimage,
        out,
        log,
        probe,
        profile,
        interception,
        startWaitMs: options.startWaitMs,
        env: appEnvironment({
            profile,
            proxyUrl: interception.proxyUrl,
            ca: interception.ca,
            trustCa: scenario.trustCa,
            extractAndRun,
        }),
        waitForWindow: createWindowWaiter(probe, options.startWaitMs),
    }
    try {
        const baseline = await baselinePhase(ctx)
        const before = baseline.snapshot
        const observed = await updatePhase(ctx, scenario)
        const after = snapshotProfile(profile)
        const results = evaluateScenario(options.scenario, {
            ...observed,
            baselineStopped: baseline.stoppedOnRequest,
            requests: interception.requests,
            proxied: interception.proxied,
            before,
            after,
        })
        writeFileSync(
            join(out, 'observed.json'),
            JSON.stringify(
                {
                    scenario: options.scenario,
                    requests: interception.requests,
                    proxied: interception.proxied,
                    texts: observed.texts,
                    before: countKeys(before),
                    after: countKeys(after),
                    results,
                },
                null,
                1,
            ),
        )
        return results
    } finally {
        interception.close()
        releaseDir(profile)
    }
}

const printResults = (results) => {
    for (const result of results)
        console.log(`[${result.status}] ${result.name} -- ${result.detail}`)
}

async function main() {
    let options
    try {
        options = parseCli(process.argv.slice(2))
    } catch (error) {
        console.error(`usage error: ${error.message}`)
        return 2
    }
    const out = resolve(options.out)
    mkdirSync(out, { recursive: true })
    const work = trackDir(mkdtempSync(join(tmpdir(), 'cannaguide-updater-qualify-')))
    const onSignal = (signal) => () => {
        emergencyCleanup()
        process.exit(signal === 'SIGINT' ? 130 : 143)
    }
    process.once('SIGINT', onSignal('SIGINT'))
    process.once('SIGTERM', onSignal('SIGTERM'))
    try {
        const results = await runScenario(options, work)
        printResults(results)
        const report = markdownReport(`Updater qualification: ${options.scenario}`, results)
        writeFileSync(join(resolve(options.out), 'report.md'), report)
        if (process.env.GITHUB_STEP_SUMMARY)
            appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${report}\n`)
        console.log(
            `scenario ${options.scenario}: ${failures(results).length} failed of ${results.length} checks`,
        )
        return failures(results).length === 0 ? 0 : 1
    } catch (error) {
        const line = `[FAIL] the qualification did not complete -- ${error.message}`
        console.error(line)
        appendFileSync(join(out, 'qualification.log'), `${new Date().toISOString()} ${line}\n`)
        return 1
    } finally {
        releaseDir(work)
    }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) process.exitCode = await main()
