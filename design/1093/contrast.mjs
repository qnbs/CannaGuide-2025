// Contrast of every color pair the sketch uses, for each theme in light and dark (WCAG 2.2 AA).
import console from 'node:console'
import { readFileSync } from 'node:fs'
import { URL } from 'node:url'
const css = readFileSync(new URL('./sketch.css', import.meta.url), 'utf8')
const vars = (selector) => {
    const start = css.indexOf(`\n${selector} {`)
    if (start < 0) throw new Error(`No rule for ${selector}`)
    const block = css.slice(start, css.indexOf('}', start))
    return Object.fromEntries(
        [...block.matchAll(/--([\w-]+):\s*(#[0-9A-Fa-f]{6})\b/g)].map((m) => [m[1], m[2]]),
    )
}
const lum = (hex) => {
    const [r, g, b] = [1, 3, 5]
        .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
        .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const ratio = (a, b) => {
    const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p)
    return (x + 0.05) / (y + 0.05)
}
const PAIRS = [
    ['ink', 'page', 4.5],
    ['ink', 'raised', 4.5],
    ['ink2', 'page', 4.5],
    ['ink2', 'raised', 4.5],
    ['ink2', 'soft', 4.5],
    ['act', 'page', 4.5],
    ['act', 'raised', 4.5],
    ['onact', 'act', 4.5],
    ['tagink', 'tag', 4.5],
    ['warn', 'page', 4.5],
    ['lamp', 'night', 3],
    ['trunk', 'page', 3],
    ['act', 'page', 3],
]
let bad = 0
let checked = 0
for (const theme of ['', 'midnight', 'forest', 'rose'])
    for (const dark of [false, true]) {
        const v = {
            ...vars(':root'),
            ...(theme ? vars(`.${theme}`) : {}),
            ...(dark ? vars('.dark') : {}),
            ...(dark && theme ? vars(`.dark.${theme}`) : {}),
        }
        for (const [a, b, min] of PAIRS) {
            checked++
            const r = ratio(v[a], v[b])
            if (!(r >= min)) {
                bad++
                console.log(
                    `[FAIL] ${theme || 'standard'} ${dark ? 'dark' : 'light'}: ${a} on ${b} ${r.toFixed(2)} < ${min}`,
                )
            }
        }
    }
console.log(`${checked} pairs checked, ${bad} too weak`)
