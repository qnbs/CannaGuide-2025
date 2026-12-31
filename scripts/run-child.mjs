/** Running another program and ending the way it ended (SCRIPT-CODEX-02). */
import { spawnSync } from 'node:child_process'
import process from 'node:process'

/** A child that ended with an exit code other than 0, or through a signal. */
export class ChildFailure extends Error {
    constructor(command, { status, signal }) {
        super(`${command} ended with ${signal ?? `code ${status}`}`)
        this.status = status
        this.signal = signal
    }
}

/** Runs a program and throws when it does not start or does not succeed. */
export function runChild(command, args, options = {}) {
    const result = spawnSync(command, args, { stdio: 'inherit', ...options })
    if (result.error) throw result.error
    if (result.status !== 0) throw new ChildFailure(command, result)
}

/** False only when the program does not exist; any other failure to answer is thrown. */
export function isInstalled(command, options = {}) {
    try {
        runChild(command, ['--version'], { ...options, stdio: 'ignore' })
        return true
    } catch (error) {
        if (error.code === 'ENOENT') return false
        throw error
    }
}

/** Ends this process like the failed child: same signal, or same exit code. */
export function endLike(error) {
    console.error(`[FAIL] ${error.message}`)
    if (error.signal) process.kill(process.pid, error.signal)
    else process.exitCode = error.status ?? 1
}
