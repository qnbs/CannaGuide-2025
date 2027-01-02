// Pictures of the sketch with one headless Chrome. usage: node shots.mjs <out-dir> [all|quick|stem|room]
// Reports every page that is wider than its screen and every button text that is cut off.
import { Buffer } from 'node:buffer'
import { spawn } from 'node:child_process'
import console from 'node:console'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import process from 'node:process'
import { URL } from 'node:url'
const [out, set = 'quick'] = process.argv.slice(2)
mkdirSync(out, { recursive: true })
const page = new URL('./index.html', import.meta.url).href
const profile = mkdtempSync(join(tmpdir(), 'sketch-'))
const chrome = spawn(
    'google-chrome',
    [
        '--headless=new',
        '--disable-gpu',
        '--no-first-run',
        '--allow-file-access-from-files',
        '--remote-debugging-port=0',
        `--user-data-dir=${profile}`,
        'about:blank',
    ],
    { stdio: ['ignore', 'ignore', 'pipe'] },
)
// The profile goes when Chrome has gone, also after an error in this script.
const gone = new Promise((ok) => chrome.once('exit', ok)).then(() =>
    rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }),
)
const fail = async (error) => {
    console.error(error)
    chrome.kill()
    await gone
    process.exit(1)
}
process.on('uncaughtException', fail)
process.on('unhandledRejection', fail)
const wsUrl = await new Promise((ok) => {
    let t = ''
    chrome.stderr.on('data', (d) => {
        t += d
        const m = t.match(/ws:\/\/\S+/)
        if (m) ok(m[0])
    })
})
const port = new URL(wsUrl).port
const target = (await (await globalThis.fetch(`http://127.0.0.1:${port}/json`)).json()).find(
    (x) => x.type === 'page',
)
const ws = new globalThis.WebSocket(target.webSocketDebuggerUrl)
await new Promise((ok) => (ws.onopen = ok))
let id = 0
const waiting = new Map()
let loaded = () => {}
ws.onmessage = (e) => {
    const m = JSON.parse(e.data)
    if (m.id) {
        const answer = waiting.get(m.id)
        if (typeof answer === 'function') answer(m)
        waiting.delete(m.id)
    } else if (m.method === 'Page.loadEventFired') loaded()
}
const send = (method, params = {}) =>
    new Promise((ok) => {
        waiting.set(++id, (m) => ok(m.result))
        ws.send(JSON.stringify({ id, method, params }))
    })
await send('Page.enable')
const jobs = []
const add = (view, w, lang, mode, theme = 'standard', state = 'day') =>
    jobs.push({ view, w, lang, mode, theme, state })
if (set === 'stem') {
    for (const v of ['log', 'stem'])
        for (const w of [390, 1280])
            for (const l of ['de', 'en']) for (const m of ['light', 'dark']) add(v, w, l, m)
    for (const w of [360, 768])
        for (const l of ['de', 'fr']) for (const v of ['log', 'stem']) add(v, w, l, 'light')
    for (const th of ['midnight', 'forest', 'rose'])
        for (const m of ['light', 'dark']) for (const v of ['log', 'stem']) add(v, 390, 'de', m, th)
    for (const s of ['empty', 'quiet', 'tapped', 'long', 'done'])
        add('log', 360, 'de', 'light', 'standard', s)
} else if (set === 'room') {
    for (const s of ['day', '3d'])
        for (const w of [390, 1280])
            for (const l of ['de', 'en'])
                for (const m of ['light', 'dark']) add('room', w, l, m, 'standard', s)
    for (const s of ['day', '3d', 'fail'])
        for (const l of ['de', 'fr']) add('room', 360, l, 'light', 'standard', s)
    for (const w of [390, 1280]) add('room', w, 'de', 'dark', 'standard', 'full')
    for (const th of ['midnight', 'forest', 'rose'])
        for (const m of ['light', 'dark']) add('room', 390, 'de', m, th, '3d')
} else if (set === 'quick') {
    for (const v of ['plant', 'packet', 'calc', 'today']) add(v, 360, 'de', 'light')
    add('calc', 390, 'en', 'dark')
    add('plant', 390, 'de', 'dark', 'midnight')
    add('plant', 1280, 'de', 'light')
} else {
    for (const v of ['today', 'plant', 'packet', 'list', 'calc'])
        for (const w of [390, 1280])
            for (const l of ['de', 'en']) for (const m of ['light', 'dark']) add(v, w, l, m)
    for (const w of [360, 768])
        for (const v of ['today', 'plant', 'packet', 'list', 'calc', 'alt'])
            add(v, w, 'de', 'light')
    for (const t of ['midnight', 'forest', 'rose'])
        for (const m of ['light', 'dark']) add('plant', 390, 'de', m, t)
    for (const m of ['light', 'dark']) {
        add('phases', 1280, 'de', m)
        add('alt', 390, 'de', m)
        add('alt', 1280, 'en', m)
    }
}
let bad = 0
for (const j of jobs) {
    await send('Emulation.setDeviceMetricsOverride', {
        width: j.w,
        height: j.w < 700 ? 844 : 900,
        deviceScaleFactor: 1,
        mobile: j.w < 700,
    })
    const ready = new Promise((ok) => (loaded = ok))
    await send('Page.navigate', {
        url: `${page}?view=${j.view}&lang=${j.lang}&mode=${j.mode}&theme=${j.theme}&state=${j.state}`,
    })
    await ready
    const { result } = await send('Runtime.evaluate', {
        awaitPromise: true,
        returnByValue: true,
        expression: `document.fonts.ready.then(() => { const cut = [...document.querySelectorAll('button')].filter((b) => b.scrollWidth > b.clientWidth + 1 && !b.closest('.bench')).map((b) => b.textContent.trim().slice(0, 30)); return { h: document.documentElement.scrollHeight, w: document.documentElement.scrollWidth, font: document.fonts.check('17px Atkinson') && document.fonts.check('20px Lexend'), cut } })`,
    })
    const r = result.value
    const name = [
        j.view,
        j.w,
        j.lang,
        j.mode,
        j.theme === 'standard' ? '' : j.theme,
        j.state === 'day' ? '' : j.state,
    ]
        .filter(Boolean)
        .join('-')
    if (r.w > j.w || r.cut.length || !r.font) {
        bad++
        console.log(`[WARN] ${name}: width ${r.w}, cut ${JSON.stringify(r.cut)}, fonts ${r.font}`)
    }
    // Below 900 px two pictures: the screen as it is, with its fixed bars, and the whole page,
    // where the bars stand at the end so that they do not cover the middle of a long picture.
    if (j.w < 900) {
        const screen = await send('Page.captureScreenshot', { format: 'png' })
        writeFileSync(join(out, `${name}-screen.png`), Buffer.from(screen.data, 'base64'))
        const flat = await send('Runtime.evaluate', {
            returnByValue: true,
            expression: `for (const bar of document.querySelectorAll('nav, .add')) bar.style.position = 'static'; document.documentElement.scrollHeight`,
        })
        r.h = flat.result.value
    }
    const { data } = await send('Page.captureScreenshot', {
        format: 'png',
        captureBeyondViewport: true,
        clip: { x: 0, y: 0, width: j.w, height: Math.min(r.h, 2600), scale: 1 },
    })
    writeFileSync(join(out, `${name}.png`), Buffer.from(data, 'base64'))
}
console.log(`${jobs.length} pictures, ${bad} with a finding`)
ws.close()
chrome.kill()
await gone
