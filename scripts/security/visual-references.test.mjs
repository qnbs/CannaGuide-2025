import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'

import { DEVICES, pictureOf, themesOf, viewsOf } from '../../apps/web/tests/visual/cases.ts'

const ROOT = 'apps/web/tests/visual/references'
const sizeOf = (png) => ({ width: png.readUInt32BE(16), height: png.readUInt32BE(20) })

// Two views with the same picture were how nine wrong references stayed unnoticed for months:
// they were named after one calculator and showed another one (GH #1099).
test('there is one reference per view, none is left over and no two are the same', () => {
    const names = new Map()
    for (const [device, size] of Object.entries(DEVICES)) {
        const expected = themesOf(device).flatMap((theme) =>
            viewsOf(theme).map((view) => pictureOf(theme, view)),
        )
        assert.deepEqual(readdirSync(join(ROOT, device)).toSorted(), expected.toSorted(), device)
        for (const name of expected) {
            const png = readFileSync(join(ROOT, device, name))
            assert.deepEqual(sizeOf(png), size, name)
            const hash = createHash('sha256').update(png).digest('hex')
            assert.equal(names.get(hash), undefined, `${name} is the same as ${names.get(hash)}`)
            names.set(hash, name)
        }
    }
})
