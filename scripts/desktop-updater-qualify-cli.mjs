/**
 * The command line of `desktop-updater-qualify.mjs`: validated, never defaulted past a wrong
 * value. A problem is a UsageError (exit code 2), not a failed qualification.
 */
import { existsSync } from 'node:fs'
import { parseArgs } from 'node:util'

import { scenarioNames } from './desktop-updater-qualify-lib.mjs'

export class UsageError extends Error {}

const OPTIONS = {
    appimage: { type: 'string' },
    scenario: { type: 'string' },
    out: { type: 'string' },
    version: { type: 'string', default: '1.12.3' },
    current: { type: 'string', default: '1.12.2' },
    'start-wait-s': { type: 'string', default: '120' },
    'extract-and-run': { type: 'boolean', default: false },
}

const requireFile = (path) => {
    if (!path || !existsSync(path)) throw new UsageError('--appimage must name an existing file')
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
    requireOut(values.out)
    requireScenario(values.scenario)
    return { ...values, startWaitMs: waitMilliseconds(values['start-wait-s']) }
}
