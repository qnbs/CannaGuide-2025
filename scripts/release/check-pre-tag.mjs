/** Operational admission for a reviewed receipt. Never creates a tag or grants publication. */
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { desktopVersionProblems, readDesktopVersions } from './check-desktop-version.mjs'

const text = (s) => typeof s === 'string' && s.trim().length > 0
const sha256 = (s) => typeof s === 'string' && /^[a-f0-9]{64}$/.test(s)

export function checkReceipt(receipt, { sha, tree, tag, now }) {
    assert.equal(receipt.state, 'CRITICAL_PATH_QUALIFIED')
    assert.equal(receipt.sha, sha)
    assert.equal(receipt.tree, tree)
    assert.equal(receipt.tag, tag)
    for (const date of [receipt.issuedAt, receipt.expiresAt]) {
        assert.ok(text(date) && new Date(date).toISOString() === date, 'use UTC ISO timestamps')
    }
    const issued = Date.parse(receipt.issuedAt)
    const expires = Date.parse(receipt.expiresAt)
    assert.ok(issued <= now && now < expires && expires - issued <= 86_400_000, 'stale receipt')
    for (const asset of ['deb', 'appimage', 'msi', 'nsis', 'macArm', 'macIntel', 'web']) {
        assert.ok(sha256(receipt.artifacts[asset]), asset)
    }
    assert.ok(Array.isArray(receipt.deferrals) && receipt.deferrals.every(text), 'deferrals')
    const required = [
        'ci',
        'review',
        'security',
        ...Array.from({ length: 14 }, (_, i) => 'D' + String(i + 1).padStart(2, '0')),
    ]
    assert.deepEqual(Object.keys(receipt.checks).sort(), required.sort())
    for (const [id, row] of Object.entries(receipt.checks)) {
        assert.equal(row.preTag, 'PASS', id)
        for (const key of [
            'requirement',
            'prior',
            'impact',
            'environment',
            'evidence',
            'limitations',
        ]) {
            assert.ok(text(row[key]), id + ' ' + key)
        }
        assert.equal(typeof row.finalBytes, 'boolean', id)
    }
}

function git(...args) {
    try {
        return execFileSync('git', args, { encoding: 'utf8' }).trim()
    } catch (error) {
        if (error.signal) {
            process.kill(process.pid, error.signal)
        } else if (Number.isInteger(error.status) && error.status > 0) {
            process.exit(error.status)
        }
        // Spawn errors and signals without a terminating default must also fail closed.
        throw error
    }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
    const [tag, file] = process.argv.slice(2)
    assert.match(tag ?? '', /^v\d+\.\d+\.\d+$/)
    const sha = git('rev-parse', 'HEAD')
    assert.equal(git('status', '--porcelain'), '', 'dirty checkout')
    assert.equal(git('ls-remote', '--exit-code', 'origin', 'refs/heads/main').split(/\s/)[0], sha)
    assert.equal(git('ls-remote', 'origin', 'refs/tags/' + tag), '', 'remote tag exists')
    assert.equal(git('tag', '--list', tag), '', 'local tag exists')
    assert.deepEqual(desktopVersionProblems(readDesktopVersions(process.cwd()), tag), [])
    checkReceipt(JSON.parse(readFileSync(file, 'utf8')), {
        sha,
        tree: git('rev-parse', 'HEAD^{tree}'),
        tag,
        now: Date.now(),
    })
    console.log('PRE_TAG_GO', tag, sha)
}
