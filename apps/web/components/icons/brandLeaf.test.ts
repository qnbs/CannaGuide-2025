// @vitest-environment node
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { inflateSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'
import leaf from './brandLeaf.json'

const ROOT = join(import.meta.dirname, '../../../..')
const PUBLIC = 'apps/web/public'
const TAURI = 'apps/desktop/src-tauri/icons'
const read = (path: string) => readFileSync(join(ROOT, path))

interface Picture {
    width: number
    height: number
    channels: number
    pixels: Uint8Array
}

/** What each PNG row filter predicts from the left, upper and upper-left byte. */
const PREDICTORS: ((left: number, up: number, corner: number) => number)[] = [
    () => 0,
    (left) => left,
    (_left, up) => up,
    (left, up) => (left + up) >> 1,
    (left, up, corner) => {
        const toLeft = Math.abs(up - corner)
        const toUp = Math.abs(left - corner)
        const toCorner = Math.abs(left + up - 2 * corner)
        if (toLeft <= toUp && toLeft <= toCorner) return left
        return toUp <= toCorner ? up : corner
    },
]

const imageData = (file: Buffer) => {
    const data: Buffer[] = []
    for (let at = 8; at < file.length; at += file.readUInt32BE(at) + 12) {
        if (file.toString('latin1', at + 4, at + 8) === 'IDAT')
            data.push(file.subarray(at + 8, at + 8 + file.readUInt32BE(at)))
    }
    return inflateSync(Buffer.concat(data))
}

/** Undoes the row filters. The spare first row and pixel are the zeros the format assumes. */
const unfilter = (raw: Buffer, width: number, height: number, channels: number) => {
    const stride = width * channels
    const span = stride + channels
    const padded = new Uint8Array(span * (height + 1))
    const pixels = new Uint8Array(stride * height)
    for (let y = 0; y < height; y++) {
        const source = y * (stride + 1)
        const predict = PREDICTORS[raw.readUInt8(source)]
        if (!predict) throw new Error('Unknown PNG row filter')
        const start = (y + 1) * span + channels
        for (let x = 0; x < stride; x++) {
            const at = start + x
            const corner = at - span - channels
            const [left, up] = [padded[at - channels], padded[at - span]] as [number, number]
            padded[at] = raw.readUInt8(source + 1 + x) + predict(left, up, padded[corner] as number)
        }
        pixels.set(padded.subarray(start, start + stride), y * stride)
    }
    return pixels
}

/** Decodes the 8-bit RGB and RGBA files that the generator writes. */
const decodePng = (file: Buffer): Picture => {
    expect(file.subarray(1, 4).toString('latin1')).toBe('PNG')
    const [width, height] = [file.readUInt32BE(16), file.readUInt32BE(20)]
    const colourType = file.readUInt8(25)
    expect([file.readUInt8(24), file.readUInt8(28)]).toEqual([8, 0])
    expect([2, 6]).toContain(colourType)
    const channels = colourType === 6 ? 4 : 3
    return { width, height, channels, pixels: unfilter(imageData(file), width, height, channels) }
}

/** Share of the picture that shows the given green, within a small tolerance. */
const share = ({ width, height, channels, pixels }: Picture, hex: string) => {
    const wanted = Number.parseInt(hex.slice(1), 16)
    const near = (value: number | undefined, shift: number) =>
        Math.abs((value ?? 0) - ((wanted >> shift) & 255)) <= 12
    let hits = 0
    for (let at = 0; at < pixels.length; at += channels) {
        const opaque = channels === 3 || (pixels[at + 3] ?? 0) > 200
        if (opaque && near(pixels[at], 16) && near(pixels[at + 1], 8) && near(pixels[at + 2], 0))
            hits++
    }
    return hits / (width * height)
}

const expectLeaf = (picture: Picture, minimum = 0.05) => {
    expect(share(picture, leaf.light)).toBeGreaterThan(minimum)
    expect(share(picture, leaf.dark)).toBeGreaterThan(minimum)
    // The dark ground of the app, not a white or missing one.
    expect(share(picture, leaf.ground)).toBeGreaterThan(0.3)
}

const icoImages = (file: Buffer) =>
    Array.from({ length: file.readUInt16LE(4) }, (_, i) => {
        const entry = 6 + 16 * i
        const offset = file.readUInt32LE(entry + 12)
        return {
            size: file.readUInt8(entry) || 256,
            png: file.subarray(offset, offset + file.readUInt32LE(entry + 8)),
        }
    })

const icnsImages = (file: Buffer) => {
    const images: Buffer[] = []
    for (let at = 8; at < file.length; at += file.readUInt32BE(at + 4))
        images.push(file.subarray(at + 8, at + file.readUInt32BE(at + 4)))
    return images
}

describe('brand icons', () => {
    it.each([
        [`${PUBLIC}/icon-192.png`, 192],
        [`${PUBLIC}/icon-512.png`, 512],
        [`${PUBLIC}/icon-192-maskable.png`, 192],
        [`${PUBLIC}/icon-512-maskable.png`, 512],
        [`${PUBLIC}/apple-touch-icon.png`, 180],
        [`${TAURI}/32x32.png`, 32],
        [`${TAURI}/128x128.png`, 128],
        [`${TAURI}/128x128@2x.png`, 256],
        [`${TAURI}/icon.png`, 512],
    ])('%s shows the leaf at %i px', (path, size) => {
        const picture = decodePng(read(path))
        expect([picture.width, picture.height]).toEqual([size, size])
        expectLeaf(picture)
    })

    it.each([
        [`${PUBLIC}/favicon.ico`, [16, 32, 48]],
        [`${TAURI}/icon.ico`, [16, 24, 32, 48, 64, 256]],
    ])('%s is a real icon file with the leaf in every size', (path, sizes) => {
        const file = read(path)
        expect(file.readUInt32LE(0)).toBe(0x00010000)
        const images = icoImages(file)
        expect(images.map(({ size }) => size)).toEqual(sizes)
        for (const { size, png } of images) {
            const picture = decodePng(png)
            expect(picture.width).toBe(size)
            expectLeaf(picture)
        }
    })

    it('icon.icns is a real macOS icon with the leaf in every size', () => {
        const file = read(`${TAURI}/icon.icns`)
        expect(file.toString('latin1', 0, 4)).toBe('icns')
        expect(file.readUInt32BE(4)).toBe(file.length)
        const pictures = icnsImages(file).map(decodePng)
        expect(pictures.map(({ width }) => width)).toEqual([32, 64, 128, 256, 256, 512, 512, 1024])
        for (const picture of pictures) expectLeaf(picture, 0.04)
    })

    it('og-image.png is a 1200x630 preview with the leaf', () => {
        const picture = decodePng(read(`${PUBLIC}/og-image.png`))
        expect([picture.width, picture.height]).toEqual([1200, 630])
        expectLeaf(picture)
        const page = read('apps/web/index.html').toString()
        expect(page.match(/og-image\.png/g)).toHaveLength(2)
    })

    it.each([
        ['icon.svg', leaf.full],
        [`${PUBLIC}/icon.svg`, leaf.full],
        [`${PUBLIC}/favicon.svg`, leaf.small],
        ['apps/web/index.html', leaf.full],
        [`${PUBLIC}/sw.js`, leaf.full],
    ])('%s carries the current drawing with plain fills', (path, drawing) => {
        const text = read(path).toString()
        for (const { d } of drawing) expect(text).toContain(d)
        expect(text).not.toContain('url(%23')
        expect(text).not.toContain('cannaGuideLeafGradient')
    })
})
