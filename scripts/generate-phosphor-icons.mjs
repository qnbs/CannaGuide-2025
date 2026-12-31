#!/usr/bin/env node
/**
 * Copies the drawings of our icons from the original package into phosphorPaths.json.
 *
 * To add an icon, add its name with "from" (the file name at phosphoricons.com) to the JSON file,
 * and "fill": "" if the filled form is needed too. Then:
 *
 *   npm pack @phosphor-icons/core && tar -xzf phosphor-icons-core-*.tgz
 *   node scripts/generate-phosphor-icons.mjs package
 */
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import process from 'node:process'

const OUTPUT = 'apps/web/components/icons/phosphorPaths.json'

const drawingOf = (folder, from, weight) => {
    const name = weight === 'regular' ? from : `${from}-${weight}`
    const svg = readFileSync(join(folder, 'assets', weight, `${name}.svg`), 'utf8')
    const paths = [...svg.matchAll(/ d="([^"]+)"/g)].map(([, path]) => path)
    if (paths.length === 0) throw new Error(`${name}.svg has no path`)
    return paths.join('')
}

const [folder] = process.argv.slice(2)
if (!folder) throw new Error('usage: generate-phosphor-icons.mjs <unpacked @phosphor-icons/core>')
const { version, license } = JSON.parse(readFileSync(join(folder, 'package.json'), 'utf8'))
const { icons } = JSON.parse(readFileSync(OUTPUT, 'utf8'))
const drawn = Object.fromEntries(
    Object.entries(icons).map(([name, { from, fill }]) => [
        name,
        {
            from,
            regular: drawingOf(folder, from, 'regular'),
            ...(fill === undefined ? {} : { fill: drawingOf(folder, from, 'fill') }),
        },
    ]),
)
const [copyright] = /Copyright .*/.exec(readFileSync(join(folder, 'LICENSE'), 'utf8'))
const source = `@phosphor-icons/core ${version}, https://phosphoricons.com`
// PhosphorIcons.test.tsx compares it, so a path changed by hand is noticed.
const sha256 = createHash('sha256').update(JSON.stringify(drawn)).digest('hex')
const content = { source, license, copyright, sha256, icons: drawn }
writeFileSync(OUTPUT, `${JSON.stringify(content, null, 4)}\n`)
console.log(`[OK] ${Object.keys(drawn).length} icons from ${source}`)
