import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { chmodSync, copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { libc6Floor, qualify } from './desktop-deb-guard.mjs'

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..')
const SCRIPT = resolve(REPO_ROOT, 'apps/desktop/src-tauri/deb-preinstall.sh')
const hasDpkg = ['dpkg', 'dpkg-deb', 'dpkg-query'].every(
    (tool) => spawnSync(tool, ['--version']).status === 0,
)

/** A candidate shaped like the Tauri bundle: one executable, a `preinst`, a libc6 floor. */
const buildCandidate = (dir, { depends = 'libc6 (>= 2.39)', preinst = SCRIPT, mode = 0o755 }) => {
    const tree = join(dir, 'candidate-tree')
    mkdirSync(join(tree, 'usr/bin'), { recursive: true })
    writeFileSync(join(tree, 'usr/bin/cannaguide-test'), '#!/bin/sh\necho candidate\n', {
        mode: 0o755,
    })
    mkdirSync(join(tree, 'DEBIAN'))
    writeFileSync(
        join(tree, 'DEBIAN/control'),
        [
            'Package: cannaguide-test',
            'Version: 9.9.9',
            'Architecture: amd64',
            'Maintainer: Test <noreply@invalid>',
            `Depends: ${depends}`,
            'Description: guard test candidate',
            '',
        ].join('\n'),
    )
    if (preinst) {
        copyFileSync(preinst, join(tree, 'DEBIAN/preinst'))
        chmodSync(join(tree, 'DEBIAN/preinst'), mode)
    }
    const deb = join(dir, 'candidate.deb')
    const built = spawnSync('dpkg-deb', ['--root-owner-group', '--build', tree, deb], {
        encoding: 'utf8',
    })
    assert.equal(built.status, 0, built.stderr)
    return deb
}

const scratch = (t) => {
    const dir = mkdtempSync(join(tmpdir(), 'cannaguide-deb-guard-test-'))
    t.after(() => rmSync(dir, { recursive: true, force: true }))
    return dir
}

test('the libc6 floor is read from a Depends line', () => {
    assert.deepEqual(libc6Floor('libc6 (>= 2.39), libwebkit2gtk-4.1-0'), [2, 39])
    assert.deepEqual(libc6Floor('libgtk-3-0, libc6 (>= 2.34)'), [2, 34])
    assert.equal(libc6Floor('libgtk-3-0'), null)
    assert.equal(libc6Floor(undefined), null)
})

test('a package built with the guard passes every package-level check', { skip: !hasDpkg }, (t) => {
    const deb = buildCandidate(scratch(t), {})
    const { checks } = qualify({ deb, script: SCRIPT })
    const failed = checks.filter(({ ok }) => !ok)
    assert.deepEqual(failed, [])
    assert.ok(checks.length >= 25, 'the matrix ran, not just the metadata checks')
})

test('a package without the pre-install hook fails', { skip: !hasDpkg }, (t) => {
    const deb = buildCandidate(scratch(t), { preinst: null })
    const { checks } = qualify({ deb, script: SCRIPT })
    assert.ok(checks.some(({ name, ok }) => /carries a preinst/.test(name) && !ok))
})

test(
    'a package whose hook is not executable or differs from the source fails',
    { skip: !hasDpkg },
    (t) => {
        const dir = scratch(t)
        const weak = join(dir, 'weak.sh')
        writeFileSync(weak, '#!/bin/sh\nexit 0\n')
        const deb = buildCandidate(dir, { preinst: weak })
        const { checks } = qualify({ deb, script: SCRIPT })
        assert.ok(checks.some(({ name, ok }) => /byte-identical/.test(name) && !ok))
    },
)

test('a package with the wrong libc6 floor fails', { skip: !hasDpkg }, (t) => {
    const deb = buildCandidate(scratch(t), { depends: 'libc6 (>= 2.34)' })
    const { checks } = qualify({ deb, script: SCRIPT })
    assert.ok(checks.some(({ name, ok }) => /Depends declares/.test(name) && !ok))
})
