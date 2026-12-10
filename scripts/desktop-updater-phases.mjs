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

export function requireBaselineOnboarding(onboarding) {
    if (!onboarding.includes('English') || !onboarding.some((name) => /I am 18\+/i.test(name))) {
        throw new Error('the baseline did not exercise age consent and the English preference')
    }
}

// Node SQLite reports the extended SQLite status in errcode; 5 and 6 are BUSY and LOCKED.
const isTransientRead = (error) => error.code === 'ENOENT' || [5, 6].includes(error.errcode & 0xff)

export async function waitForBaselineState(ctx, app, readKeys = recordKeys) {
    const emptyState = 'the state database never contained a record'
    let detail = emptyState
    const written = await waitWhileRunning(
        ctx,
        app,
        () => {
            try {
                const entries = readKeys(ctx.profile)
                detail = emptyState
                return entries.some(({ name, keys }) => name === STATE_DATABASE && keys.length > 0)
            } catch (error) {
                if (!isTransientRead(error)) throw error
                detail = error.message
                return false
            }
        },
        ctx.startWaitMs,
    )
    ctx.log(`baseline: saved state written: ${Boolean(written)}`)
    if (!written) throw new Error(`the baseline did not write readable saved state: ${detail}`)
}

/** The first start: onboarding writes the saved state; wait until the state database has rows. */
export async function baselinePhase(ctx) {
    const stopped = await runPhase(ctx, 'baseline', async (app) => {
        await ctx.waitForWindow(app)
        const onboarding = await onboard(ctx.probe, ctx.log)
        requireBaselineOnboarding(onboarding)
        await waitForBaselineState(ctx, app)
        await sleep(3000)
        return { onboarding }
    })
    return { ...stopped, snapshot: snapshotProfile(ctx.profile) }
}

async function runPhase(ctx, phase, run) {
    const report = join(ctx.profile, `${phase}.json`)
    const app = launchApp(ctx.appimage, {
        ...ctx.env,
        CANNAGUIDE_SMOKE_REPORT: report,
        CANNAGUIDE_SMOKE_HOLD: '1',
    })
    try {
        const observation = await run(app)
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
        return { ...observation, stoppedOnRequest: ack.schema === 3 && ack.saved === true, exit }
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

/** Record the probe outcome for each navigation or updater action. */
function act(ctx, role, name, options) {
    const result = ctx.probe.act(role, name, options)
    ctx.log(`action ${name}: ${JSON.stringify(result)}`)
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
        act(ctx, role, name)
        await sleep(2500)
    }
}

/** The start check has had its chance: it reached the feed, or at least the proxy. */
const startCheckDone = (ctx, scenario) =>
    scenario.trustCa ? ctx.interception.requests.length > 0 : ctx.interception.proxied.length > 0

export function startupCardTexts(tree) {
    if (!Array.isArray(tree.nodes)) {
        throw new Error(
            `could not read the startup card: ${tree.error ?? 'missing accessibility tree'}`,
        )
    }
    // Use the full tree. The startup button can be present without AT-SPI marking it showing.
    return tree.nodes.map(({ name, text }) => name || text).filter(Boolean)
}

/** What one update flow saw: the card before and after the action, and whether the app lived. */
async function updateFlow(ctx, scenario, app) {
    await ctx.waitForWindow(app)
    await openAboutCard(ctx, app)
    if (!(await waitWhileRunning(ctx, app, () => startCheckDone(ctx, scenario), 75_000))) {
        throw new Error('the startup updater did not reach the synthetic endpoint')
    }
    await waitWhileRunning(ctx, app, () => ctx.probe.texts().includes(scenario.button), 30_000)
    const textsBefore = startupCardTexts(ctx.probe.dump())
    const requestsBefore = ctx.interception.requests.slice()
    const proxiedBefore = ctx.interception.proxied.slice()
    const action = act(ctx, '^push button$', exactly(scenario.button), { any: true })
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
    return runPhase(ctx, 'update', (app) => updateFlow(ctx, scenario, app))
}
