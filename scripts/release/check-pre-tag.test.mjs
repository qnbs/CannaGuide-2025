import assert from 'node:assert/strict'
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
