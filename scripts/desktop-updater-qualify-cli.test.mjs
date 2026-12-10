import assert from 'node:assert/strict'
import { writeFileSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'

import { UsageError, parseCli } from './desktop-updater-qualify-cli.mjs'

const dir = mkdtempSync(join(tmpdir(), 'cannaguide-qualify-cli-'))
after(() => rmSync(dir, { recursive: true, force: true }))
const appImage = join(dir, 'App.AppImage')
writeFileSync(appImage, 'not a program')

const valid = ['--appimage', appImage, '--scenario', 'omit', '--out', join(dir, 'out')]

test('valid arguments give the options with the wait in milliseconds', () => {
    const options = parseCli(valid)
    assert.equal(options.scenario, 'omit')
    assert.equal(options.startWaitMs, 120_000)
    assert.equal(options['extract-and-run'], false)
})

test('each wrong argument is a usage error that names the problem', () => {
    const without = (flag) =>
        valid.filter((_, index, all) => all[index] !== flag && all[index - 1] !== flag)
    assert.throws(() => parseCli(without('--appimage')), /--appimage/)
    assert.throws(() => parseCli(without('--out')), /--out/)
    assert.throws(() => parseCli(without('--scenario')), /--scenario/)
    assert.throws(() => parseCli([...valid, '--start-wait-s', '3']), /--start-wait-s/)
    assert.throws(() => parseCli([...valid, '--start-wait-s', 'soon']), /--start-wait-s/)
    assert.throws(
        () => parseCli(['--appimage', join(dir, 'missing'), '--scenario', 'omit', '--out', 'x']),
        UsageError,
    )
})

test('an unknown scenario or flag is refused, never defaulted', () => {
    assert.throws(
        () => parseCli(valid.map((value) => (value === 'omit' ? 'older' : value))),
        /--scenario must be one of omit, control, omit-no-ca/,
    )
    assert.throws(() => parseCli([...valid, '--unknown']))
})
