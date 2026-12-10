#!/usr/bin/env node
/**
 * Native updater qualification of an already published AppImage (GH #987 / #995): the app
 * is started twice on one synthetic profile -- once to write its saved state, once to run
 * the update flow of a scenario against a synthetic feed -- and the requests, the update
 * card and the saved data are judged by `desktop-updater-qualify-lib.mjs`.
 *
 *   dbus-run-session -- xvfb-run -a -s "-screen 0 1280x800x24" \
 *     node scripts/desktop-updater-qualify.mjs --appimage <file> --installed 1.12.2 --scenario omit --out <dir>
 *
 * Exit codes: 0 every check passed, 1 a check failed, 2 the arguments are wrong.
 * Everything is synthetic and local: a throwaway CA, a signature that cannot verify, an
 * asset that is not a program. CI tests direct network isolation in a separate preflight.
 */
import { appendFileSync, mkdirSync, mkdtempSync, readdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

import { UsageError, offeredVersion, parseCli } from './desktop-updater-qualify-cli.mjs'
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
    releaseDir,
    snapshotProfile,
    startInterception,
    trackDir,
} from './desktop-updater-harness.mjs'
import { baselinePhase, updatePhase } from './desktop-updater-phases.mjs'
import { preflight } from './desktop-updater-preflight.mjs'

const profileEvidence = (snapshot) => ({
    metadata: snapshot.metadata,
    infoDigests: snapshot.info,
    recordDigests: snapshot.records,
    databases: snapshot.keys.map(({ name, keys }) => ({ name, records: keys.length })),
    error: snapshot.error,
})

/** The verdict of one run, and the observation behind it, written next to the log. */
function judge({ options, interception, out }, baseline, observed, after) {
    const observations = {
        ...observed,
        baselineStopped: baseline.stoppedOnRequest,
        requests: interception.requests,
        proxied: interception.proxied,
        tlsErrors: interception.tlsErrors,
        offeredVersion: offeredVersion(options.installed),
        before: baseline.snapshot,
        after,
    }
    const results = evaluateScenario(options.scenario, observations)
    const evidence = {
        scenario: options.scenario,
        installed: options.installed,
        mode: options['extract-and-run'] ? 'extract-and-run' : 'FUSE',
        isolatedNetwork: options['require-isolated-network'],
        ...observations,
        baselineOnboarding: baseline.onboarding,
        baselineExit: baseline.exit,
        before: profileEvidence(baseline.snapshot),
        after: profileEvidence(after),
        results,
    }
    writeFileSync(join(out, 'observed.json'), JSON.stringify(evidence, null, 1))
    return results
}

/** Both starts on one new profile; the profile is released whatever happens. */
async function runOnProfile(run) {
    const { options, scenario, interception, out, log } = run
    const profile = createProfile()
    try {
        const probe = createProbe()
        const extractAndRun = options['extract-and-run']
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
        await preflight({
            ...ctx,
            extractAndRun,
            isolatedNetwork: options['require-isolated-network'],
        })
        const baseline = await baselinePhase(ctx)
        const observed = await updatePhase(ctx, scenario)
        return judge(run, baseline, observed, snapshotProfile(profile))
    } finally {
        releaseDir(profile)
        log('Synthetic profile removed')
    }
}

async function runScenario(options, work, out, log) {
    const scenario = SCENARIOS[options.scenario]
    const interception = await startInterception({
        feedVariant: scenario.feed,
        version: offeredVersion(options.installed),
        currentVersion: options.installed,
        workDir: work,
    })
    try {
        return await runOnProfile({ options, scenario, interception, out, log })
    } catch (error) {
        saveDiagnostics('network diagnostics', () => {
            writeFileSync(
                join(out, 'network-on-failure.json'),
                JSON.stringify({
                    requests: interception.requests,
                    proxied: interception.proxied,
                    tlsErrors: interception.tlsErrors,
                }),
            )
        })
        throw error
    } finally {
        interception.close()
    }
}

const printResults = (results) => {
    for (const result of results)
        console.log(`[${result.status}] ${result.name} -- ${result.detail}`)
}

function saveDiagnostics(label, write) {
    try {
        write()
    } catch (error) {
        console.error(`could not save ${label}: ${error.message}`)
    }
}

function openEvidenceLog(out) {
    mkdirSync(out, { recursive: true })
    if (readdirSync(out).length > 0) throw new UsageError('--out must be a new or empty directory')
    const logFile = join(out, 'qualification.log')
    writeFileSync(logFile, '', { flag: 'wx', mode: 0o600 })
    return logFile
}

async function runQualification(options, out, log) {
    let cancelled = false
    const onSignal = (code) => async () => {
        if (cancelled) return
        cancelled = true
        try {
            await emergencyCleanup()
            log('Cancelled; synthetic files removed')
        } finally {
            process.exit(code)
        }
    }
    const interrupt = onSignal(130)
    const terminate = onSignal(143)
    const work = trackDir(mkdtempSync(join(tmpdir(), 'cannaguide-updater-qualify-')))
    try {
        process.on('SIGINT', interrupt)
        process.on('SIGTERM', terminate)
        const results = await runScenario(options, work, out, log)
        printResults(results)
        const report = markdownReport(`Updater qualification: ${options.scenario}`, results)
        writeFileSync(join(out, 'report.md'), report)
        if (process.env.GITHUB_STEP_SUMMARY)
            appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${report}\n`)
        console.log(
            `scenario ${options.scenario}: ${failures(results).length} failed of ${results.length} checks`,
        )
        return failures(results).length === 0 ? 0 : 1
    } finally {
        releaseDir(work)
        if (!cancelled) {
            process.off('SIGINT', interrupt)
            process.off('SIGTERM', terminate)
        }
    }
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
    let logFile
    try {
        logFile = openEvidenceLog(out)
        return await runQualification(options, out, (line) => {
            const text = `${new Date().toISOString()} ${line}`
            console.log(text)
            appendFileSync(logFile, `${text}\n`)
        })
    } catch (error) {
        if (error instanceof UsageError) {
            console.error(`usage error: ${error.message}`)
            return 2
        }
        const line = `[FAIL] the qualification did not complete -- ${error.message}`
        console.error(line)
        if (logFile) {
            saveDiagnostics('diagnostics', () =>
                appendFileSync(logFile, `${new Date().toISOString()} ${line}\n`),
            )
        }
        return 1
    }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) process.exitCode = await main()
