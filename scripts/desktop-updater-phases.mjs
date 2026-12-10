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

const hasText = (texts, pattern) => texts.some((text) => pattern.test(text))

/** The first start: onboarding writes the saved state; wait until the state database has rows. */
export async function baselinePhase(ctx) {
    const app = launchApp(ctx.appimage, ctx.env)
    try {
        await ctx.waitForWindow(app)
        await onboard(ctx.probe, ctx.log)
        const written = await waitFor(
            () =>
                snapshotProfile(ctx.profile).keys.some(
                    (entry) => entry.name === STATE_DATABASE && entry.keys.length > 0,
                ),
            ctx.startWaitMs,
            3000,
        )
        ctx.log(`baseline: saved state written: ${Boolean(written)}`)
        await sleep(3000)
    } finally {
        await app.stop()
    }
    return snapshotProfile(ctx.profile)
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
        ctx.log(`open ${name}: found ${result.found}, acted ${result.acted}`)
        await sleep(2500)
    }
}

/** The scenario's action on the card: one manual check, or the download of an offered update. */
async function runAction(ctx, scenario) {
    const click = (name) => ctx.probe.act('^push button$', exactly(name), { any: true })
    if (scenario.action === 'download') {
        const offered = await waitFor(() => hasText(ctx.probe.texts(), /^Download update$/), 30_000)
        if (!offered) click('Check for updates')
        await waitFor(() => hasText(ctx.probe.texts(), /^Download update$/), 30_000)
        return click('Download update')
    }
    return click('Check for updates')
}

/** The second start: the update flow. Returns everything the verdict needs. */
export async function updatePhase(ctx, scenario) {
    ctx.interception.reset()
    const app = launchApp(ctx.appimage, ctx.env)
    let texts = []
    let aliveAtEnd = false
    let stopped = { stoppedOnRequest: false }
    try {
        await ctx.waitForWindow(app)
        await openAboutCard(ctx)
        if (scenario.trustCa) {
            const startup = await waitFor(() => ctx.interception.requests.length > 0, 75_000)
            ctx.log(`the startup check reached the feed: ${Boolean(startup)}`)
        }
        const action = await runAction(ctx, scenario)
        ctx.log(`action ${scenario.action}: found ${action.found}, acted ${action.acted}`)
        await waitFor(() => hasText(ctx.probe.texts(), scenario.card), 40_000)
        texts = ctx.probe.texts()
        writeFileSync(join(ctx.out, 'atspi-final.json'), JSON.stringify(ctx.probe.dump(), null, 1))
        aliveAtEnd = app.exited() === null
    } finally {
        stopped = await app.stop()
        writeFileSync(join(ctx.out, 'app-output-update.log'), app.output())
    }
    return { texts, aliveAtEnd, stoppedOnRequest: stopped.stoppedOnRequest }
}
