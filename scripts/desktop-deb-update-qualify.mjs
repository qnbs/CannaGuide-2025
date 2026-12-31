#!/usr/bin/env node
/**
 * A real in-app DEB update with the genuine authorization prompt (gates D01, D02, D04, D05
 * in docs/release-process.md). An installed, published predecessor finds the unmodified
 * signed feed of a candidate, downloads its DEB and installs it through pkexec.
 *
 *   desktop-deb-update-qualify.mjs --candidate <desktop-release dir> --installed 1.12.5 \
 *     --expect update|refuse --out <dir>
 *
 * `update`: the candidate runs here. The app must restart into it with the saved data.
 * `refuse`: this system is too old. Cancelled once, then authorized and refused by the
 * package's own guard; the predecessor must stay installed, keep its data and still save.
 *
 * Runs as an unprivileged user with a password (QUALIFY_PASSWORD) in a login session with a
 * polkit agent, on a disposable machine only. Only the app's proxy leads to the candidate.
 */
import { execFileSync, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
    chmodSync,
    copyFileSync,
    createReadStream,
    existsSync,
    mkdirSync,
    mkdtempSync,
    readdirSync,
    readFileSync,
    rmSync,
    statSync,
    writeFileSync,
} from 'node:fs'
import { createServer as createHttpsServer } from 'node:https'
import { connect, createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { parseArgs } from 'node:util'

import { FEED_PATH, generateTlsMaterial } from './desktop-updater-feed.mjs'
import {
    appEnvironment,
    createProbe,
    createProfile,
    createWindowWaiter,
    launchApp,
    onboard,
    releaseDir,
    sleep,
    snapshotProfile,
    waitFor,
} from './desktop-updater-harness.mjs'

const APP = '/usr/bin/cannaguide-desktop'
const HOST = 'github.com'
const START_MS = 90_000
const AUTH_WINDOW = 'Authenticat'
// The first entry of the strain list: always rendered, in every version tested.
const STRAIN = '1024'
const OFFLINE_STRAIN = '24k Gold'

if (process.env.RUNNER_ENVIRONMENT !== 'github-hosted') {
    throw new Error('this test replaces installed packages: GitHub-hosted runners only')
}

const { values: options } = parseArgs({
    options: {
        candidate: { type: 'string' },
        installed: { type: 'string' },
        expect: { type: 'string' },
        out: { type: 'string' },
    },
})
const feed = JSON.parse(readFileSync(join(options.candidate, 'latest.json'), 'utf8'))
const debUrl = new URL(feed.platforms['linux-x86_64-deb'].url)
mkdirSync(options.out, { recursive: true })

const results = []
const check = (name, passed, detail) => {
    results.push({ name, passed: Boolean(passed), detail })
    console.log(`[${passed ? 'PASS' : 'FAIL'}] ${name} -- ${JSON.stringify(detail)}`)
}
const log = (line) => console.log(`${new Date().toISOString()} ${line}`)
const need = (value, message) => {
    if (!value) throw new Error(message)
    return value
}

// --- the candidate's feed, behind a proxy that knows no other host ---------------------

const listen = (server) =>
    new Promise((done) => server.listen(0, '127.0.0.1', () => done(server.address().port)))

function createProxy(port, requests) {
    return createServer((client) => {
        client.on('error', () => client.destroy())
        client.once('data', (head) => {
            const target = head.toString('latin1').split('\r\n')[0]
            if (!target.startsWith(`CONNECT ${HOST}:443 `)) {
                requests.push({ path: target, served: false })
                client.end('HTTP/1.1 403 Forbidden\r\n\r\n')
                return
            }
            const upstream = connect(port, '127.0.0.1', () => {
                client.write('HTTP/1.1 200 Connection Established\r\n\r\n')
                client.pipe(upstream).pipe(client)
            })
            upstream.on('error', () => client.destroy())
        })
    })
}

async function serveCandidate(work) {
    const tls = generateTlsMaterial(work, HOST)
    const requests = []
    const files = new Map([[FEED_PATH, 'latest.json']])
    for (const { url } of Object.values(feed.platforms)) {
        files.set(new URL(url).pathname, url.split('/').at(-1))
    }
    const server = createHttpsServer(
        { key: readFileSync(tls.key), cert: readFileSync(tls.cert) },
        (request, response) => {
            const name = files.get(request.url)
            requests.push({ path: request.url, served: Boolean(name) })
            if (name) createReadStream(join(options.candidate, name)).pipe(response)
            else response.writeHead(404).end()
        },
    )
    const proxy = createProxy(await listen(server), requests)
    const proxyUrl = `http://127.0.0.1:${await listen(proxy)}`
    const close = () => {
        proxy.close()
        server.close()
    }
    return { ca: tls.ca, proxyUrl, requests, close }
}

// --- the installed package and the running app -----------------------------------------

const read = (command, ...args) => execFileSync(command, args, { encoding: 'utf8' })
const packageName = read('dpkg', '-S', APP).split(':')[0]
const installedPackage = () =>
    read('dpkg-query', '-W', '-f', '${db:Status-Status} ${Version}', packageName)
const isInstalled = (version) =>
    installedPackage() === `installed ${version}` && read('dpkg', '--audit') === ''

const packageFiles = () => {
    const hash = createHash('sha256')
    for (const file of read('dpkg', '-L', packageName).trim().split('\n')) {
        const content = statSync(file).isFile() ? readFileSync(file) : 'directory'
        hash.update(`${file}\0`).update(content)
    }
    return hash.digest('hex')
}

function appUser(pid) {
    try {
        if (readFileSync(`/proc/${pid}/cmdline`, 'utf8').split('\0')[0] !== APP) return []
        return [Number(/^Uid:\s+(\d+)/m.exec(readFileSync(`/proc/${pid}/status`, 'utf8'))[1])]
    } catch {
        return [] // The process ended while it was read.
    }
}
/** Real user ids of the running app processes. */
const appUsers = () =>
    readdirSync('/proc')
        .filter((name) => /^\d+$/.test(name))
        .flatMap(appUser)
const runsUnprivileged = () => {
    const users = appUsers()
    return users.length > 0 && users.every((uid) => uid === process.getuid())
}

// --- the authorization prompt ----------------------------------------------------------

const xdotool = (...args) => spawnSync('xdotool', args, { encoding: 'utf8' }).stdout.trim()
const authWindow = () => xdotool('search', '--onlyvisible', '--name', AUTH_WINDOW).split('\n')[0]
const screenshot = (name) =>
    spawnSync('import', ['-window', 'root', join(options.out, `${name}.png`)])

/** Waits for the prompt and answers it (no password: cancels); returns its window title. */
async function answerPrompt(name, password) {
    const id = need(await waitFor(authWindow, 60_000, 500), `no authorization prompt: ${name}`)
    await sleep(1500)
    const title = xdotool('getwindowname', id)
    screenshot(`prompt-${name}`)
    xdotool('windowfocus', '--sync', id)
    if (password) xdotool('type', '--delay', '60', password)
    xdotool('key', password ? 'Return' : 'Escape')
    const closed = await waitFor(() => authWindow() !== id, 60_000, 500)
    need(closed, `the prompt did not close: ${name}`)
    log(`prompt ${name}: "${title}" ${password ? 'authorized' : 'cancelled'}`)
    return title
}

// --- driving the app -------------------------------------------------------------------

function createRun(served) {
    const profile = createProfile()
    const probe = createProbe()
    const env = appEnvironment({
        profile,
        proxyUrl: served.proxyUrl,
        ca: served.ca,
        trustCa: true,
        extractAndRun: false,
    })
    env.CANNAGUIDE_SMOKE_HOLD = '1'
    if (process.env.XDG_SESSION_ID) env.XDG_SESSION_ID = process.env.XDG_SESSION_ID
    return { profile, probe, env, served, waitForWindow: createWindowWaiter(probe, START_MS) }
}

/** Presses a button by its exact name, also below the fold. */
const press = (run, name, role = 'push button') => {
    const { acted } = run.probe.act(`^${role}$`, `^${name}$`, { any: true })
    log(`press ${name}: ${Boolean(acted)}`)
    return acted
}
/** Waits for a text anywhere in the window: the update card is below the fold. */
const waitText = (run, pattern, ms) =>
    waitFor(() => {
        const texts = (run.probe.dump().nodes ?? []).flatMap(({ name, text }) => [name, text])
        return texts.find((text) => pattern.test(text))
    }, ms)
const countNamed = (run, name) =>
    (run.probe.dump().nodes ?? []).filter((node) => node.name === name).length

async function start(run, phase, program = APP) {
    const report = join(run.profile, `${phase}.json`)
    const app = launchApp(program, { ...run.env, CANNAGUIDE_SMOKE_REPORT: report })
    await run.waitForWindow(app)
    need(await waitFor(() => existsSync(report), START_MS), `no startup report: ${phase}`)
    return { app, report, phase }
}
const readReport = ({ report }) => readFileSync(report, 'utf8')

/** Quits through the app's own handshake and checks that it saved first. */
async function quit(started) {
    const ack = `${started.report}.quit-ack`
    writeFileSync(`${started.report}.quit`, '')
    const ended = () => started.app.exited() && appUsers().length === 0
    await waitFor(() => existsSync(ack) && ended(), 40_000, 250)
    const saved = existsSync(ack) && JSON.parse(readFileSync(ack, 'utf8')).saved === true
    writeFileSync(join(options.out, `${started.phase}.log`), started.app.output())
    await started.app.stop()
    check(`${started.phase} start: saved on quit`, saved, 'quit handshake')
}

// The user's own record: one favourite strain.
async function openStrains(run) {
    press(run, 'I understand')
    await sleep(1500)
    need(press(run, 'Strains'), 'no way to the strain list')
    const listed = await waitFor(() => countNamed(run, STRAIN) > 0, 40_000)
    need(listed, 'the strain list did not appear')
}
const isFavourite = (run, strain) => countNamed(run, `Remove ${strain} from favorites`) === 1
async function markFavourite(run, strain) {
    need(press(run, `Add ${strain} to favorites`), 'no favourite button')
    await waitFor(() => isFavourite(run, strain), 15_000)
    check(`a favourite was set: ${strain}`, isFavourite(run, strain), strain)
    await sleep(4000)
}

async function downloadUpdate(run) {
    press(run, 'I understand')
    await sleep(1500)
    press(run, 'Settings')
    await sleep(3000)
    press(run, 'About', 'page tab')
    await sleep(3000)
    if (!(await waitText(run, /^Download update$/, 30_000))) press(run, 'Check for updates')
    need(await waitText(run, /^Download update$/, 40_000), 'the update was not offered')
    need(press(run, 'Download update'), 'the download did not start')
    const verified = /downloaded and its signature is verified/
    need(await waitText(run, verified, 120_000), 'the signed download was not accepted')
    check('the app verified the signed candidate', true, feed.version)
}

// --- the two outcomes ------------------------------------------------------------------

async function expectUpdate(run, started) {
    rmSync(started.report)
    need(press(run, 'Install and restart'), 'the install did not start')
    const title = await answerPrompt('update', process.env.QUALIFY_PASSWORD)
    need(await waitFor(() => existsSync(started.report), 180_000), 'the new version never started')
    await waitFor(() => run.probe.texts().length >= 5, START_MS)
    screenshot('after-update')
    const report = readReport(started)
    check('the system asked for authorization', /authenticat/i.test(title), title)
    check('the app restarted into the candidate', report.includes(`"${feed.version}"`), report)
    check('the candidate is fully installed', isInstalled(feed.version), installedPackage())
    check('the app does not run elevated', runsUnprivileged(), appUsers())
}

async function attemptInstall(run, name, password, filesBefore) {
    need(press(run, 'Install and restart'), `the install did not start: ${name}`)
    const prompts = [await answerPrompt(`${name}-1`, password)]
    // The updater asks once more through zenity when pkexec did not install.
    if (await waitFor(authWindow, 15_000, 500)) {
        prompts.push(await answerPrompt(`${name}-2`, null))
    }
    const message = await waitText(run, /^The update failed: /, 60_000)
    await sleep(10_000)
    const quiet = !authWindow() && prompts.length <= 2
    const untouched = isInstalled(options.installed) && packageFiles() === filesBefore
    check(`${name}: the app says it failed`, message, message)
    check(`${name}: no prompt loop`, quiet, prompts)
    check(`${name}: the app lives and is not elevated`, runsUnprivileged(), appUsers())
    check(`${name}: the old package is untouched`, untouched, installedPackage())
}

async function expectRefusal(run) {
    const filesBefore = packageFiles()
    await attemptInstall(run, 'cancel', null, filesBefore)
    await attemptInstall(run, 'refusal', process.env.QUALIFY_PASSWORD, filesBefore)
}

function checkRecords(before, after) {
    const count = (list) => list.map(({ name, keys }) => [name, keys.length])
    const kept = before.keys.every(({ name, keys }) => {
        const now = after.keys.find((entry) => entry.name === name)
        return now && now.keys.length >= keys.length
    })
    const detail = { before: count(before.keys), after: count(after.keys), error: after.error }
    check('every database kept its records', before.keys.length > 0 && kept, detail)
}

function checkRequests(requests) {
    const known = requests.every(({ path }) => path === FEED_PATH || path === debUrl.pathname)
    const downloads = requests.filter(({ path }) => path === debUrl.pathname).length
    check('only the feed and one DEB were fetched', known && downloads === 1, requests)
}

// Ubuntu 22.04's older AT-SPI names WebKitGTK's heading role differently.
const HEADING_ROLES = ['heading', 'document frame']
/** The headings of the open view: they change only when another view is really shown. */
const headings = (run) =>
    (run.probe.dump().nodes ?? [])
        .filter(({ role }) => HEADING_ROLES.includes(role))
        .map(({ name, text }) => name || text)
        .filter(Boolean)
        .join(' | ')

/** Offline: the saved favourites are back, navigation works and a new favourite is saved. */
async function offlineStart(run, phase, expected, program = APP) {
    const started = await start(run, phase, program)
    const report = readReport(started)
    check(`${phase} start, offline: saved data loaded`, report.includes('"snapshot"'), report)
    let before = await waitFor(() => headings(run), 30_000)
    for (const view of ['Knowledge', 'Equipment']) {
        press(run, view)
        const changed = () => headings(run) !== before && headings(run)
        const shown = await waitFor(changed, 30_000)
        screenshot(`${phase}-${view}`)
        const tree = JSON.stringify(run.probe.dump(), null, 1)
        writeFileSync(join(options.out, `${phase}-${view}.json`), tree)
        check(`${phase} start, offline: ${view} opens`, shown, { before, shown })
        before = shown || before
    }
    await openStrains(run)
    const kept = expected.filter((strain) => isFavourite(run, strain))
    screenshot(`${phase}-start`)
    check(`${phase} start, offline: favourites kept`, kept.length === expected.length, kept)
    if (!expected.includes(OFFLINE_STRAIN)) await markFavourite(run, OFFLINE_STRAIN)
    await quit(started)
}

/** D06 and D08: the AppImage as a user installs it, on the DEB's profile, then the DEB again. */
async function alternatePackages(run) {
    const name = readdirSync(options.candidate).find((file) => file.endsWith('.AppImage.bin'))
    const appImage = join(run.profile, name.replace(/\.bin$/, ''))
    copyFileSync(join(options.candidate, name), appImage)
    chmodSync(appImage, 0o755)
    const mounts = () => readFileSync('/proc/mounts', 'utf8').split('\n')
    const both = [STRAIN, OFFLINE_STRAIN]
    let mounted = ''
    const watch = setInterval(() => {
        mounted ||= mounts().find((line) => /\.mount_.*fuse/.test(line)) ?? ''
    }, 500)
    await offlineStart(run, 'appimage', both, appImage)
    clearInterval(watch)
    check('the AppImage ran through its FUSE mount', mounted, mounted)
    check('the AppImage left the DEB alone', isInstalled(feed.version), installedPackage())
    await offlineStart(run, 'deb-again', both)
}

async function runPhases(run) {
    check('the predecessor is installed', isInstalled(options.installed), installedPackage())
    const first = await start(run, 'first')
    log(`onboarding: ${JSON.stringify(await onboard(run.probe, log))}`)
    await openStrains(run)
    await markFavourite(run, STRAIN)
    await quit(first)
    const before = snapshotProfile(run.profile)

    const second = await start(run, 'second')
    await downloadUpdate(run)
    if (options.expect === 'update') await expectUpdate(run, second)
    else await expectRefusal(run)
    await quit(second)

    // From here on nothing answers: no feed, no proxy, and the job blocks every other route.
    run.served.close()
    await offlineStart(run, 'third', [STRAIN])
    await offlineStart(run, 'fourth', [STRAIN, OFFLINE_STRAIN])
    if (options.expect === 'update') await alternatePackages(run)
    checkRecords(before, snapshotProfile(run.profile))
    checkRequests(run.served.requests)
}

const work = mkdtempSync(join(tmpdir(), 'deb-update-'))
const run = createRun(await serveCandidate(work))
try {
    await runPhases(run)
} catch (error) {
    screenshot('failure')
    writeFileSync(join(options.out, 'tree.json'), JSON.stringify(run.probe.dump(), null, 1))
    check('the run completed', false, error.message)
} finally {
    releaseDir(run.profile)
    rmSync(work, { recursive: true, force: true })
}
const deb = readFileSync(join(options.candidate, debUrl.pathname.split('/').at(-1)))
const evidence = {
    at: new Date().toISOString(),
    expect: options.expect,
    installed: options.installed,
    candidate: feed.version,
    debSha256: createHash('sha256').update(deb).digest('hex'),
    results,
}
writeFileSync(join(options.out, 'results.json'), JSON.stringify(evidence, null, 2))
process.exit(results.every(({ passed }) => passed) ? 0 : 1)
