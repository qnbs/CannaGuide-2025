/**
 * The two starts of one qualification run (GH #987 / #995): the first writes the saved state,
 * the second runs a scenario's update flow. Both take a context `ctx` made by
 * `desktop-updater-qualify.mjs`; neither judges anything.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

import { recordKeys } from './desktop-smoke-idb.mjs'
import { STATE_DATABASE } from './desktop-updater-qualify-lib.mjs'
import {
    exactly,
    launchApp,
    onboard,
    requireRunning,
    sleep,
    snapshotProfile,
    waitFor,
} from './desktop-updater-harness.mjs'

const hasText = (texts, pattern) => texts.some((text) => pattern.test(text))

const stateWritten = (profile) =>
    recordKeys(profile).some((entry) => entry.name === STATE_DATABASE && entry.keys.length > 0)

/** The first start: onboarding writes the saved state; wait until the state database has rows. */
export async function baselinePhase(ctx) {
    let onboarding
    const stopped = await runPhase(ctx, 'baseline', async (app) => {
        await ctx.waitForWindow(app)
        onboarding = await onboard(ctx.probe, ctx.log)
        if (
            !onboarding.includes('English') ||
            !onboarding.some((name) => /I am 18\+/i.test(name))
        ) {
            throw new Error('the baseline did not exercise age consent and the English preference')
        }
        let lastReadError
        const written = await waitWhileRunning(
            ctx,
            app,
            () => {
                try {
                    const hasState = stateWritten(ctx.profile)
                    lastReadError = undefined
                    return hasState
                } catch (error) {
                    if (!isTransientRead(error)) throw error
                    lastReadError = error
                    return false
                }
            },
            ctx.startWaitMs,
        )
        ctx.log(`baseline: saved state written: ${Boolean(written)}`)
        if (!written) {
            const detail = lastReadError?.message ?? 'the state database never contained a record'
            throw new Error(`the baseline did not write readable saved state: ${detail}`)
        }
        await sleep(3000)
    })
    return { onboarding, snapshot: snapshotProfile(ctx.profile), ...stopped }
}

// Node SQLite reports the extended SQLite status in errcode; 5 and 6 are BUSY and LOCKED.
const isTransientRead = (error) => error.code === 'ENOENT' || [5, 6].includes(error.errcode & 0xff)

async function runPhase(ctx, phase, run) {
    const report = join(ctx.profile, `${phase}.json`)
    const app = launchApp(ctx.appimage, {
        ...ctx.env,
        CANNAGUIDE_SMOKE_REPORT: report,
        CANNAGUIDE_SMOKE_HOLD: '1',
    })
    try {
        await run(app)
        requireRunning(app, ctx.probe)
        writeFileSync(`${report}.quit`, '')
        const exit = await waitFor(app.exited, 30_000, 100)
        if (exit?.code !== 0)
            throw new Error(`${phase} did not exit cleanly after quit: ${JSON.stringify(exit)}`)
        const ack = JSON.parse(readFileSync(`${report}.quit-ack`, 'utf8'))
        writeFileSync(
            join(ctx.out, `quit-${phase}.json`),
            JSON.stringify({ schema: ack.schema, saved: ack.saved }),
        )
        return { stoppedOnRequest: ack.schema === 3 && ack.saved === true, exit }
    } finally {
        await app.stop()
        writeFileSync(join(ctx.out, `app-output-${phase}.log`), app.output())
        ctx.log(`${phase}: process outcome ${JSON.stringify(app.exited())}`)
    }
}

const waitWhileRunning = (ctx, app, read, timeoutMs) =>
    waitFor(() => {
        requireRunning(app, ctx.probe)
        return read()
    }, timeoutMs)

/** A click on a named push button, logged with what the probe found and any probe error. */
function click(ctx, name, options) {
    const result = ctx.probe.act('^push button$', exactly(name), options)
    const error = result.error ? `, probe error ${result.error}` : ''
    ctx.log(`click "${name}": found ${result.found}, acted ${result.acted}${error}`)
    return result
}

/** From the main view to the update card: the notice, Settings, then the About tab. */
async function openAboutCard(ctx, app) {
    if (
        ctx.probe
            .showing()
            .some(
                (node) =>
                    node.role === 'push button' &&
                    /I am 18\+|^English$|Perfect.*grow/i.test(node.name),
            )
    ) {
        throw new Error('onboarding reappeared on the saved profile')
    }
    for (const [role, name] of [
        ['^push button$', '^I understand$'],
        ['^push button$', '^Settings$'],
        ['^page tab$', '^About$'],
    ]) {
        requireRunning(app, ctx.probe)
        const result = ctx.probe.act(role, name)
        const error = result.error ? `, probe error ${result.error}` : ''
        ctx.log(`open ${name}: found ${result.found}, acted ${result.acted}${error}`)
        await sleep(2500)
    }
}

/** The start check has had its chance: it reached the feed, or at least the proxy. */
const startCheckDone = (ctx, scenario) =>
    scenario.trustCa ? ctx.interception.requests.length > 0 : ctx.interception.proxied.length > 0

/** What one update flow saw: the card before and after the action, and whether the app lived. */
async function updateFlow(ctx, scenario, app) {
    await ctx.waitForWindow(app)
    await openAboutCard(ctx, app)
    if (!(await waitWhileRunning(ctx, app, () => startCheckDone(ctx, scenario), 75_000))) {
        throw new Error('the startup updater did not reach the synthetic endpoint')
    }
    await waitWhileRunning(ctx, app, () => ctx.probe.texts().includes(scenario.button), 30_000)
    const startupTree = ctx.probe.dump()
    if (!Array.isArray(startupTree.nodes)) {
        throw new Error(
            `could not read the startup card: ${startupTree.error ?? 'missing accessibility tree'}`,
        )
    }
    const textsBefore = startupTree.nodes.map(({ name, text }) => name || text).filter(Boolean)
    const requestsBefore = ctx.interception.requests.slice()
    const proxiedBefore = ctx.interception.proxied.slice()
    const action = click(ctx, scenario.button, { any: true })
    if (!action.acted) throw new Error(`the manual updater action did not run: ${scenario.button}`)
    await waitWhileRunning(ctx, app, () => hasText(ctx.probe.texts(), scenario.card), 40_000)
    // Observe the card and the request log after the action settles, including short retries.
    await waitWhileRunning(ctx, app, () => false, 15_000)
    const texts = ctx.probe.texts()
    if (ctx.probe.lastError())
        throw new Error(`could not read the final card: ${ctx.probe.lastError()}`)
    writeFileSync(join(ctx.out, 'atspi-final.json'), JSON.stringify(ctx.probe.dump(), null, 1))
    return { texts, textsBefore, requestsBefore, proxiedBefore, aliveAtEnd: app.exited() === null }
}

/** The second start: the update flow. Returns everything the verdict needs. */
export async function updatePhase(ctx, scenario) {
    ctx.interception.reset()
    let observed
    const stopped = await runPhase(ctx, 'update', async (app) => {
        observed = await updateFlow(ctx, scenario, app)
    })
    return { ...observed, ...stopped }
}
