/**
 * The command line of `desktop-updater-qualify.mjs`: validated, never defaulted past a wrong
 * value. A problem is a UsageError (exit code 2), not a failed qualification.
 */
import { statSync } from 'node:fs'
import { parseArgs } from 'node:util'

import { scenarioNames } from './desktop-updater-qualify-lib.mjs'

export class UsageError extends Error {}

const OPTIONS = {
    appimage: { type: 'string' },
    scenario: { type: 'string' },
    out: { type: 'string' },
    installed: { type: 'string' },
    'start-wait-s': { type: 'string', default: '120' },
    'extract-and-run': { type: 'boolean', default: false },
    'require-isolated-network': { type: 'boolean', default: false },
}

const isFile = (path) => {
    try {
        return statSync(path).isFile()
    } catch {
        return false
    }
}

const requireFile = (path) => {
    if (!path || !isFile(path)) throw new UsageError('--appimage must name an existing file')
}

const SEMVER = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/

const requireVersion = (text) => {
    if (!SEMVER.test(text ?? '')) throw new UsageError('--installed must be a version like 1.12.2')
}

/** The version the synthetic feed offers: the installed one with the patch number raised. */
export const offeredVersion = (installed) => {
    const [major, minor, patch] = installed.split('.')
    return `${major}.${minor}.${BigInt(patch) + 1n}`
}

const requireOut = (path) => {
    if (!path) throw new UsageError('--out is required')
}

const requireScenario = (name) => {
    if (!scenarioNames().includes(name ?? '')) {
        throw new UsageError(`--scenario must be one of ${scenarioNames().join(', ')}`)
    }
}

const within = (value, [low, high]) => value >= low && value <= high

const waitMilliseconds = (seconds) => {
    const value = Number(seconds)
    if (!within(value, [10, 600])) throw new UsageError('--start-wait-s must be 10 to 600')
    return value * 1000
}

/** The validated options; throws a UsageError that names the problem. */
export function parseCli(argv) {
    const { values } = parseArgs({ args: argv, options: OPTIONS, strict: true })
    requireFile(values.appimage)
    requireVersion(values.installed)
    requireOut(values.out)
    requireScenario(values.scenario)
    if (values['require-isolated-network'] && values['extract-and-run']) {
        throw new UsageError('native CI requires FUSE; use --extract-and-run only for diagnostics')
    }
    return { ...values, startWaitMs: waitMilliseconds(values['start-wait-s']) }
}
