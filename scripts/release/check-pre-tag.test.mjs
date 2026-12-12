import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import test from 'node:test'
import { checkReceipt } from './check-pre-tag.mjs'

const identity = { sha: 'a'.repeat(40), tree: 'b'.repeat(40), tag: 'v1.12.4' }
const now = Date.UTC(2026, 11, 12)
const row = {
    preTag: 'PASS',
    requirement: 'test',
    prior: 'none',
    impact: 'affected',
    environment: 'linux',
    evidence: 'run',
    limitations: 'unsigned',
    finalBytes: true,
}
const fixture = () => ({
    ...identity,
    state: 'CRITICAL_PATH_QUALIFIED',
    issuedAt: new Date(now - 1000).toISOString(),
    expiresAt: new Date(now + 1000).toISOString(),
    deferrals: [],
    artifacts: Object.fromEntries(
        'deb appimage msi nsis macArm macIntel web'.split(' ').map((k) => [k, 'a'.repeat(64)]),
    ),
    checks: Object.fromEntries(
        'ci review security D01 D02 D03 D04 D05 D06 D07 D08 D09 D10 D11 D12 D13 D14'
            .split(' ')
            .map((k) => [k, { ...row }]),
    ),
})
test('accepts a current tagless qualification bound to the exact source', () => {
    checkReceipt(fixture(), { ...identity, now })
})
for (const [name, change] of Object.entries({
    missing: (r) => delete r.checks.D08,
    failed: (r) => {
        r.checks.D08.preTag = 'FAIL'
    },
    stale: (r) => {
        r.expiresAt = new Date(now).toISOString()
    },
    wrongSha: (r) => {
        r.sha = 'c'.repeat(40)
    },
    wrongTree: (r) => {
        r.tree = 'c'.repeat(40)
    },
    wrongVersion: (r) => {
        r.tag = 'v1.12.3'
    },
    missingDigest: (r) => delete r.artifacts.appimage,
    missingEvidence: (r) => {
        r.checks.review.evidence = ''
    },
})) {
    test('rejects ' + name, () => {
        const r = fixture()
        change(r)
        assert.throws(() => checkReceipt(r, { ...identity, now }))
    })
}

for (const [command, status, signal] of [
    ['exit 2', 2, null],
    ['kill -TERM $$', null, 'SIGTERM'],
]) {
    test(
        'propagates Git failure without admission: ' + command,
        { skip: process.platform === 'win32' },
        (t) => {
            const dir = mkdtempSync(join(tmpdir(), 'pre-tag-test-'))
            t.after(() => rmSync(dir, { recursive: true, force: true }))
            writeFileSync(
                join(dir, 'git'),
                `#!/bin/sh
case "$1" in
    rev-parse) echo abc ;;
    status) exit 0 ;;
    ls-remote) ${command} ;;
    *) exit 99 ;;
esac
`,
                { mode: 0o700 },
            )
            const script = fileURLToPath(new URL('./check-pre-tag.mjs', import.meta.url))
            const child = spawnSync(process.execPath, [script, 'v1.12.4', 'missing.json'], {
                env: { ...process.env, PATH: dir },
                encoding: 'utf8',
                timeout: 10000,
            })
            assert.ifError(child.error)
            assert.equal(child.signal, signal)
            assert.equal(child.status, status)
            assert.doesNotMatch(child.stdout, /PRE_TAG_GO/)
        },
    )
}
