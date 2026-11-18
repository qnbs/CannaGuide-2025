#!/usr/bin/env node
/**
 * Advisory Code Health delta for the outgoing branch (pre-push step).
 *
 * Runs the CodeScene CLI (`cs delta`) on the files this branch changed, compared with
 * its merge base on origin/main, and reports findings the branch introduces or makes
 * worse. Historical findings in unchanged code are not reported.
 *
 * Why not `cs delta --staged` / `cs delta --git-hook --staged`: at pre-push time every
 * change is committed, so a staged-only delta sees nothing and prints nothing -- a
 * silent pass. The range here is always merge-base(HEAD, origin/main)..HEAD.
 *
 * Outcomes (one line each, never ambiguous):
 *   [OK]    no new or worsened findings
 *   [WARN]  new or worsened findings, listed with file, line and function
 *   [SKIP]  the CLI is not installed, or nothing eligible changed -- not a pass
 *   [ERROR] the analysis failed or its output was not understood -- not a pass
 *
 * Exit status: 0 in the default advisory mode, whatever the outcome; with --enforce,
 * 1 for WARN or ERROR. 2 is a usage error. The CLI runs with CS_DISABLE_VERSION_CHECK=1:
 * with it, analysis sends no bytes (measured with strace); without it, every start
 * sends a version check.
 *
 * Usage: node scripts/quality/code-health-delta.mjs [--base <rev>] [--enforce]
 */
import { spawnSync } from 'node:child_process'
import process from 'node:process'
import { parseArgs } from 'node:util'
import { pathToFileURL } from 'node:url'

/** Languages the CLI scores in this repository (cs docs file-name). */
const ELIGIBLE = /\.(?:[cm]?[jt]sx?|rs)$/
/** Generated, data-only or vendored paths: their Code Health is not actionable. */
const EXCLUDED = [
    /(?:^|\/)node_modules\//,
    /(?:^|\/)dist\//,
    /(?:^|\/)target\//,
    /(?:^|\/)coverage\//,
    /^graphify-out\//,
    /^apps\/web\/locales\//,
    /^apps\/web\/data\//,
    /\.d\.ts$/,
    /\.min\.js$/,
]
const REGRESSION = new Set(['introduced', 'degraded'])
const ANALYSIS_TIMEOUT_MS = 4 * 60_000

/** Changed files worth scoring, from `git diff --name-status -M` output. */
export const eligibleChangedFiles = (nameStatus) =>
    nameStatus
        .split('\n')
        .map((line) => line.split('\t'))
        .filter(([status]) => status && !status.startsWith('D'))
        .map((fields) => fields.at(-1))
        .filter((file) => ELIGIBLE.test(file) && !EXCLUDED.some((pattern) => pattern.test(file)))

/** Parses the output and checks the shape the classifier relies on; throws otherwise. */
const parseDelta = (stdout) => {
    // --include-metadata always prints an object; empty output means the run did not
    // happen as asked, so it must not read as "no findings".
    if (stdout.trim() === '') throw new Error('cs delta printed nothing')
    const parsed = JSON.parse(stdout)
    if (!Array.isArray(parsed?.results)) throw new Error('no results array in the cs delta output')
    const status = parsed.metadata?.status
    if (typeof status !== 'string') throw new Error('no metadata.status in the cs delta output')
    return { status, results: parsed.results }
}

const isRegression = (entry) => REGRESSION.has(entry['change-type'])

/** What got worse in one finding: its regressed change details, else the finding itself. */
const worsenedParts = (finding) => {
    const details = (finding['change-details'] ?? []).filter(isRegression)
    if (details.length > 0) return details
    return isRegression(finding) ? [finding] : []
}

const toRegression = (file, finding, detail) => {
    const location = detail.locations?.[0] ?? {}
    return {
        file,
        line: location['start-line'],
        function: location.function,
        category: finding.category,
        change: detail['change-type'] ?? finding['change-type'],
        description: detail.description ?? '',
    }
}

/**
 * Splits `cs delta --output-format json --include-metadata` output into regressions
 * and improvements. Throws on anything it does not understand, so a changed output
 * format surfaces as ERROR instead of an empty, passing result.
 */
export const classifyDelta = (stdout) => {
    const { status, results } = parseDelta(stdout)
    const findings = results.flatMap((result) =>
        (result.findings ?? []).map((finding) => ({ file: result.name, finding })),
    )
    const regressions = []
    let improvements = 0
    for (const { file, finding } of findings) {
        const worse = worsenedParts(finding)
        if (worse.length === 0) improvements += 1
        regressions.push(...worse.map((detail) => toRegression(file, finding, detail)))
    }
    if (regressions.length > 0 && status !== 'issues-found') {
        throw new Error(`metadata.status "${status}" contradicts ${regressions.length} findings`)
    }
    return { status, regressions, improvements }
}

const git = (args) => {
    const result = spawnSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
    if (result.status !== 0) {
        throw new Error(`git ${args.join(' ')} failed: ${(result.stderr || '').trim()}`)
    }
    return result.stdout
}

const defaultRun = (command, args, input) =>
    spawnSync(command, args, {
        encoding: 'utf8',
        input,
        timeout: ANALYSIS_TIMEOUT_MS,
        killSignal: 'SIGKILL',
        maxBuffer: 32 * 1024 * 1024,
        env: { ...process.env, CS_DISABLE_VERSION_CHECK: '1' },
    })

const DELTA_OPTIONS = ['--file-list', '-', '--output-format', 'json', '--include-metadata']

/** SKIP when the CLI is missing, ERROR when it failed; undefined when it ran cleanly. */
const runFailure = (result) => {
    if (result.error?.code === 'ENOENT') {
        return {
            outcome: 'SKIP',
            message: 'CodeScene CLI (cs) is not installed; Code Health delta NOT checked',
        }
    }
    if (!result.error && result.status === 0) return undefined
    const reason = result.error?.message ?? `exit ${result.status}`
    const stderr = (result.stderr || '').trim().split('\n').slice(-3).join(' | ')
    return { outcome: 'ERROR', message: `cs delta failed (${reason}) ${stderr}`.trim() }
}

/** "file:line function", or just the file for a module-level finding such as Overall Code Complexity. */
const formatRegression = (r) => {
    const position = [r.file, r.line].filter((part) => part !== undefined).join(':')
    const where = [position, r.function].filter(Boolean).join(' ')
    return `  ${where} -- ${r.change} ${r.category}: ${r.description}`
}

const toReport = ({ regressions, improvements }, fileCount) => {
    if (regressions.length > 0) {
        return {
            outcome: 'WARN',
            message: `${regressions.length} new or worsened Code Health finding(s) in ${fileCount} changed file(s)\n${regressions.map(formatRegression).join('\n')}`,
        }
    }
    const improved = improvements > 0 ? `, ${improvements} improved or fixed` : ''
    return {
        outcome: 'OK',
        message: `no new or worsened Code Health findings in ${fileCount} changed file(s)${improved}`,
    }
}

/**
 * Decides the outcome. `run(command, args, input)` returns a spawnSync-like result,
 * so tests replace the CLI and git without a CodeScene license.
 */
export function evaluate({ base, files, run = defaultRun }) {
    if (files.length === 0) return { outcome: 'SKIP', message: 'no Code Health-eligible changes' }
    const result = run('cs', ['delta', base, ...DELTA_OPTIONS], `${files.join('\n')}\n`)
    const failure = runFailure(result)
    if (failure) return failure
    try {
        return toReport(classifyDelta(result.stdout ?? ''), files.length)
    } catch (error) {
        return { outcome: 'ERROR', message: `cs delta output not understood: ${error.message}` }
    }
}

/** Advisory mode never fails the push; --enforce fails it for WARN and ERROR. SKIP never fails. */
const FAILS_WHEN_ENFORCED = new Set(['WARN', 'ERROR'])

export const exitStatus = (outcome, enforce) =>
    enforce && FAILS_WHEN_ENFORCED.has(outcome) ? 1 : 0

/** Throws on an unknown option or a --base without a value (strict util.parseArgs). */
const parseOptions = (argv) =>
    parseArgs({
        args: argv,
        options: { base: { type: 'string' }, enforce: { type: 'boolean', default: false } },
        strict: true,
        allowPositionals: false,
    }).values

/** Scores the branch against its merge base; a failure is an ERROR report, never a throw. */
const analyzeBranch = (baseRef) => {
    try {
        const base = git(['merge-base', 'HEAD', baseRef]).trim()
        const files = eligibleChangedFiles(git(['diff', '--name-status', '-M', `${base}...HEAD`]))
        return evaluate({ base, files })
    } catch (error) {
        return { outcome: 'ERROR', message: error.message }
    }
}

export function main(argv = process.argv.slice(2)) {
    let options
    try {
        options = parseOptions(argv)
    } catch (error) {
        console.error(`[code-health] ${error.message}`)
        return 2
    }
    const result = analyzeBranch(options.base ?? 'origin/main')
    const mode = options.enforce ? 'enforced' : 'advisory'
    const stream = result.outcome === 'OK' ? console.log : console.error
    stream(`[code-health] [${result.outcome}] (${mode}) ${result.message}`)
    return exitStatus(result.outcome, options.enforce)
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
    process.exitCode = main()
}
