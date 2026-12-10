import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { writeFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { delimiter, join } from 'node:path'
import { after, test } from 'node:test'
import { fileURLToPath } from 'node:url'

import { UsageError, offeredVersion, parseCli } from './desktop-updater-qualify-cli.mjs'

const dir = mkdtempSync(join(tmpdir(), 'cannaguide-qualify-cli-'))
after(() => rmSync(dir, { recursive: true, force: true }))
const appImage = join(dir, 'App.AppImage')
writeFileSync(appImage, 'not a program')

const valid = [
    '--appimage',
    appImage,
    '--installed',
    '1.12.2',
    '--scenario',
    'omit',
    '--out',
    join(dir, 'out'),
]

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
    assert.throws(() => parseCli(without('--installed')), /--installed/)
    assert.throws(() => parseCli([...valid, '--start-wait-s', '3']), /--start-wait-s/)
    assert.throws(() => parseCli([...valid, '--start-wait-s', 'soon']), /--start-wait-s/)
    assert.throws(
        () =>
            parseCli([
                '--appimage',
                join(dir, 'missing'),
                '--installed',
                '1.12.2',
                '--scenario',
                'omit',
                '--out',
                'x',
            ]),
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

test('a directory is not an AppImage', () => {
    const asDirectory = valid.map((value) => (value === appImage ? dir : value))
    assert.throws(() => parseCli(asDirectory), /--appimage must name an existing file/)
})

test('native qualification refuses an explicitly extracted run', () => {
    assert.throws(
        () => parseCli([...valid, '--require-isolated-network', '--extract-and-run']),
        /native CI requires FUSE/,
    )
})

test('an unwritable evidence location produces a controlled qualification failure', () => {
    const cli = fileURLToPath(new URL('./desktop-updater-qualify.mjs', import.meta.url))
    const args = valid.map((value) => (value === join(dir, 'out') ? join(appImage, 'out') : value))
    const run = spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8', timeout: 5000 })
    assert.equal(run.status, 1)
    assert.match(run.stderr, /\[FAIL\] the qualification did not complete.*ENOTDIR/)
    assert.doesNotMatch(run.stderr, /\n\s+at /)
})

test('a prior verdict is preserved and cannot be reused as the current result', () => {
    const cli = fileURLToPath(new URL('./desktop-updater-qualify.mjs', import.meta.url))
    const out = join(dir, 'out')
    mkdirSync(out)
    const report = join(out, 'report.md')
    writeFileSync(report, 'previous run')
    const run = spawnSync(process.execPath, [cli, ...valid], { encoding: 'utf8', timeout: 5000 })
    assert.equal(run.status, 2)
    assert.match(run.stderr, /usage error: --out must be a new or empty directory/)
    assert.equal(readFileSync(report, 'utf8'), 'previous run')
})

test('failed network diagnostics preserve the original preflight error', () => {
    const cli = fileURLToPath(new URL('./desktop-updater-qualify.mjs', import.meta.url))
    const out = join(dir, 'missing-display')
    const bin = join(dir, 'bin')
    mkdirSync(bin)
    writeFileSync(
        join(bin, 'xdpyinfo'),
        '#!/bin/sh\nmkdir "$UPDATER_TEST_OUT/network-on-failure.json"\nexit 7\n',
        { mode: 0o700 },
    )
    const run = spawnSync(process.execPath, [cli, ...valid.slice(0, -1), out], {
        env: {
            PATH: [bin, process.env.PATH].join(delimiter),
            UPDATER_TEST_OUT: out,
        },
        encoding: 'utf8',
        timeout: 30_000,
    })
    assert.ifError(run.error)
    assert.equal(run.signal, null)
    assert.equal(run.status, 1)
    assert.match(run.stderr, /could not save network diagnostics:.*EISDIR/)
    assert.match(run.stderr, /\[FAIL\] the qualification did not complete --.*xdpyinfo/)
    assert.match(readFileSync(join(out, 'qualification.log'), 'utf8'), /xdpyinfo/)
})

test('the installed version must be a plain x.y.z, and the offered one is the next patch', () => {
    for (const bad of ['v1.12.2', '1.12', '1.12.2-rc1', 'latest', '']) {
        const args = valid.map((value) => (value === '1.12.2' ? bad : value))
        assert.throws(() => parseCli(args), /--installed must be a version like 1.12.2/, bad)
    }
    assert.equal(offeredVersion('1.12.2'), '1.12.3')
    assert.equal(offeredVersion('2.0.9'), '2.0.10')
})
