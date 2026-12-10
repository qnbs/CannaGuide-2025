/**
 * The two starts of one qualification run (GH #987 / #995): the first writes the saved state,
 * the second runs a scenario's update flow. Both take a context `ctx` made by
 * `desktop-updater-qualify.mjs`; neither judges anything.
 */
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'

import { STATE_DATABASE } from './desktop-updater-qualify-lib.mjs'
import {
    exactly,
    launchApp,
    onboard,
    sleep,
    snapshotProfile,
    waitFor,
} from './desktop-updater-harness.mjs'

const CHECK_BUTTON = 'Check for updates'
const hasText = (texts, pattern) => texts.some((text) => pattern.test(text))
const exactlyText = (text) => new RegExp(exactly(text))

const stateWritten = (profile) =>
    snapshotProfile(profile).keys.some(
        (entry) => entry.name === STATE_DATABASE && entry.keys.length > 0,
    )

/** The first start: onboarding writes the saved state; wait until the state database has rows. */
export async function baselinePhase(ctx) {
    const app = launchApp(ctx.appimage, ctx.env)
    let stopped
    try {
        await ctx.waitForWindow(app)
        await onboard(ctx.probe, ctx.log)
        const written = await waitFor(() => stateWritten(ctx.profile), ctx.startWaitMs, 3000)
        ctx.log(`baseline: saved state written: ${Boolean(written)}`)
        await sleep(3000)
    } finally {
        stopped = await app.stop()
        writeFileSync(join(ctx.out, 'app-output-baseline.log'), app.output())
    }
    return { snapshot: snapshotProfile(ctx.profile), stoppedOnRequest: stopped.stoppedOnRequest }
}

/** A click on a named push button, logged with what the probe found and any probe error. */
function click(ctx, name, options) {
    const result = ctx.probe.act('^push button$', exactly(name), options)
    const error = result.error ? `, probe error ${result.error}` : ''
    ctx.log(`click "${name}": found ${result.found}, acted ${result.acted}${error}`)
    return result
}

/** From the main view to the update card: the notice, Settings, then the About tab. */
async function openAboutCard(ctx) {
    await onboard(ctx.probe, ctx.log)
    for (const [role, name] of [
        ['^push button$', '^I understand$'],
        ['^push button$', '^Settings$'],
        ['^page tab$', '^About$'],
    ]) {
        const result = ctx.probe.act(role, name)
        const error = result.error ? `, probe error ${result.error}` : ''
        ctx.log(`open ${name}: found ${result.found}, acted ${result.acted}${error}`)
        await sleep(2500)
    }
}

/** The scenario's action on the card: one manual check, or the download of an offered update. */
async function runAction(ctx, scenario) {
    if (scenario.action === 'download') {
        const offered = () => hasText(ctx.probe.texts(), exactlyText(scenario.button))
        if (!(await waitFor(offered, 30_000))) click(ctx, CHECK_BUTTON, { any: true })
        await waitFor(offered, 30_000)
    }
    return click(ctx, scenario.button, { any: true })
}

/** The start check has had its chance: it reached the feed, or at least the proxy. */
const startCheckDone = (ctx, scenario) =>
    scenario.trustCa ? ctx.interception.requests.length > 0 : ctx.interception.proxied.length > 0

/** What one update flow saw: the card before and after the action, and whether the app lived. */
async function updateFlow(ctx, scenario, app) {
    await ctx.waitForWindow(app)
    await openAboutCard(ctx)
    const startup = await waitFor(() => startCheckDone(ctx, scenario), 75_000)
    ctx.log(`the start check reached the feed or the proxy: ${Boolean(startup)}`)
    await sleep(3000)
    const textsBefore = ctx.probe.texts()
    const action = await runAction(ctx, scenario)
    ctx.log(`action ${scenario.action}: found ${action.found}, acted ${action.acted}`)
    await waitFor(() => hasText(ctx.probe.texts(), scenario.card), 40_000)
    const texts = ctx.probe.texts()
    writeFileSync(join(ctx.out, 'atspi-final.json'), JSON.stringify(ctx.probe.dump(), null, 1))
    return { texts, textsBefore, aliveAtEnd: app.exited() === null }
}

/** The second start: the update flow. Returns everything the verdict needs. */
export async function updatePhase(ctx, scenario) {
    ctx.interception.reset()
    const app = launchApp(ctx.appimage, ctx.env)
    let observed
    let stopped
    try {
        observed = await updateFlow(ctx, scenario, app)
    } finally {
        stopped = await app.stop()
        writeFileSync(join(ctx.out, 'app-output-update.log'), app.output())
    }
    return { ...observed, stoppedOnRequest: stopped.stoppedOnRequest }
}
