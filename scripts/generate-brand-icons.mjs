#!/usr/bin/env node
// Makes every logo file from apps/web/components/icons/brandLeaf.json:
//   node scripts/generate-brand-icons.mjs && pnpm exec prettier --write apps/web/index.html
// Run it after changing the drawing and commit the result. brandLeaf.test.ts checks the
// committed files. sharp comes with the workspace install (see pnpm-workspace.yaml). The
// share image uses an installed sans-serif font, so its text can differ between machines.
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const PUBLIC = 'apps/web/public'
const TAURI = 'apps/desktop/src-tauri/icons'
const leaf = JSON.parse(readFileSync(join(ROOT, 'apps/web/components/icons/brandLeaf.json')))

const paths = (drawing) =>
    leaf[drawing].map(({ fill, d }) => `<path fill="${leaf[fill]}" d="${d}"/>`).join('')

const svg = (body, width = 100, height = 100, attributes = '') =>
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}"${attributes}>${body}</svg>`

/** The leaf on a white ground; `scale` leaves the margin the platform crops or expects. */
const onWhite = (scale, ground = '<rect width="100" height="100" fill="#fff"/>') => {
    const offset = (100 - 100 * scale) / 2
    return svg(
        `${ground}<g transform="translate(${offset} ${offset}) scale(${scale})">${paths('full')}</g>`,
    )
}

const png = (source, size) =>
    sharp(Buffer.from(source), { density: Math.min(72 * (size / 100) * 4, 2400) })
        .resize(size, size)
        .ensureAlpha()
        .png({ compressionLevel: 9 })
        .toBuffer()

/** Small sizes get the simpler drawing. */
const leafPng = (size) => png(svg(paths(size <= 24 ? 'small' : 'full')), size)

const ico = async (sizes) => {
    const images = await Promise.all(sizes.map(leafPng))
    const header = Buffer.alloc(6 + 16 * sizes.length)
    header.writeUInt16LE(1, 2)
    header.writeUInt16LE(sizes.length, 4)
    let offset = header.length
    images.forEach((image, index) => {
        const entry = 6 + 16 * index
        header.writeUInt8(sizes[index] % 256, entry)
        header.writeUInt8(sizes[index] % 256, entry + 1)
        header.writeUInt16LE(1, entry + 4)
        header.writeUInt16LE(32, entry + 6)
        header.writeUInt32LE(image.length, entry + 8)
        header.writeUInt32LE(offset, entry + 12)
        offset += image.length
    })
    return Buffer.concat([header, ...images])
}

const ICNS_TYPES = { ic11: 32, ic12: 64, ic07: 128, ic08: 256, ic13: 256, ic09: 512, ic14: 512 }

const icns = async (source) => {
    const chunks = []
    for (const [type, size] of Object.entries({ ...ICNS_TYPES, ic10: 1024 })) {
        const image = await png(source, size)
        const head = Buffer.alloc(8)
        head.write(type, 'latin1')
        head.writeUInt32BE(image.length + 8, 4)
        chunks.push(head, image)
    }
    const body = Buffer.concat(chunks)
    const head = Buffer.alloc(8)
    head.write('icns', 'latin1')
    head.writeUInt32BE(body.length + 8, 4)
    return Buffer.concat([head, body])
}

const shareImage = () => {
    const font = 'font-family="Noto Sans, DejaVu Sans, sans-serif"'
    const body =
        '<rect width="1200" height="630" fill="#fff"/>' +
        `<g transform="translate(70 95) scale(4.4)">${paths('full')}</g>` +
        `<text x="560" y="300" ${font} font-weight="700" font-size="92" fill="#123F2C">CannaGuide</text>` +
        `<text x="564" y="372" ${font} font-size="38" fill="#33483D">Plan, track and learn to grow,</text>` +
        `<text x="564" y="424" ${font} font-size="38" fill="#33483D">on your own device.</text>`
    return sharp(Buffer.from(svg(body, 1200, 630)))
        .resize(1200, 630)
        .removeAlpha()
        .png({ compressionLevel: 9 })
        .toBuffer()
}

const write = (path, content) => {
    writeFileSync(join(ROOT, path), content)
    console.log(`[OK] ${path}`)
}

/** Replaces the drawing between the brand-leaf comments of a page. */
const inline = (path, attributes, indent) => {
    const page = readFileSync(join(ROOT, path), 'utf8')
    const marked = /(<!-- brand-leaf -->)[\s\S]*?(<!-- \/brand-leaf -->)/
    if (!marked.test(page)) throw new Error(`No brand-leaf comments in ${path}`)
    const drawing = svg(paths('full'), 100, 100, attributes).replaceAll('/>', '></path>')
    write(path, page.replace(marked, `$1\n${indent}${drawing}\n${indent}$2`))
}

const icon = `${svg(paths('full'))}\n`
write('icon.svg', icon)
write(`${PUBLIC}/icon.svg`, icon)
write(`${PUBLIC}/favicon.svg`, `${svg(paths('small'))}\n`)
write(`${PUBLIC}/favicon.ico`, await ico([16, 32, 48]))
write(`${PUBLIC}/icon-192.png`, await leafPng(192))
write(`${PUBLIC}/icon-512.png`, await leafPng(512))
write(`${PUBLIC}/icon-192-maskable.png`, await png(onWhite(0.62), 192))
write(`${PUBLIC}/icon-512-maskable.png`, await png(onWhite(0.62), 512))
write(`${PUBLIC}/apple-touch-icon.png`, await png(onWhite(0.76), 180))
write(`${PUBLIC}/og-image.png`, await shareImage())

write(`${TAURI}/32x32.png`, await leafPng(32))
write(`${TAURI}/128x128.png`, await leafPng(128))
write(`${TAURI}/128x128@2x.png`, await leafPng(256))
write(`${TAURI}/icon.png`, await leafPng(512))
write(`${TAURI}/icon.ico`, await ico([16, 24, 32, 48, 64, 256]))
const macTile = '<rect x="10" y="10" width="80" height="80" rx="18" fill="#fff"/>'
write(`${TAURI}/icon.icns`, await icns(onWhite(0.7, macTile)))

inline(
    'apps/web/index.html',
    ' aria-hidden="true" style="width: 6rem; height: 6rem; animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite"',
    '                ',
)
inline(`${PUBLIC}/sw.js`, ' aria-hidden="true"', '  ')
