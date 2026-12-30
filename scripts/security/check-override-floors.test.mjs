import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import process from 'node:process'
import { test } from 'node:test'

const SCRIPT = resolve('scripts/security/check-override-floors.mjs')

// The open floors that the script still tolerates. The list is part of every fixture, because
// an entry that is missing from the workspace is itself a failure.
const LEGACY = [
    "tmp: '>=0.2.6'",
    "lodash: '>=4.18.0'",
    "protobufjs: '>=8.2.0'",
    "uuid: '>=11.1.1'",
    "esbuild: '>=0.25.0'",
    "ws: '>=8.20.1'",
]

const run = (override, lockEntry) => {
    const root = mkdtempSync(join(tmpdir(), 'override-floors-'))
    try {
        const overrides = [...LEGACY, override].map((line) => `  ${line}`).join('\n')
        mkdirSync(join(root, '.github'))
        writeFileSync(join(root, '.github/dependabot.yml'), 'version: 2\n')
        writeFileSync(join(root, 'pnpm-workspace.yaml'), `overrides:\n${overrides}\n`)
        writeFileSync(
            join(root, 'pnpm-lock.yaml'),
            `overrides:\n${overrides}\n\npackages:\n\n  ${lockEntry}:\n    resolution: {}\n`,
        )
        return spawnSync(process.execPath, [SCRIPT], { cwd: root, encoding: 'utf8' })
    } finally {
        rmSync(root, { recursive: true, force: true })
    }
}

test('finds a scoped package, which pnpm writes in quotes', () => {
    const result = run("'@babel/core@7': '>=7.29.6 <8'", "'@babel/core@7.29.7'")
    assert.equal(result.status, 0, result.stdout)
    assert.match(result.stdout, /Resolved package names: +1\b/u)
})

test('reports a scoped pin whose major is gone', () => {
    const result = run("'@babel/core@7': '>=7.29.6 <8'", "'@babel/core@8.1.9'")
    assert.equal(result.status, 1)
    assert.match(result.stdout, /@babel\/core@7: orphaned pin.*\(resolved: 8\.1\.9\)/u)
})

test('reads the version without the closing quote and the peer suffix', () => {
    const result = run("'@scope/tool@2': '>=2.1.0 <3'", "'@scope/tool@3.0.0(react@19.2.0)'")
    assert.match(result.stdout, /\(resolved: 3\.0\.0\)/u)
})

test('still finds a package without a scope', () => {
    const result = run("js-yaml@4: '>=4.3.2 <5'", 'js-yaml@4.3.2')
    assert.equal(result.status, 0, result.stdout)
})

test('rejects a new floor without an upper bound', () => {
    const result = run("'@babel/core': '>=7.29.6'", "'@babel/core@7.29.7'")
    assert.equal(result.status, 1)
    assert.match(result.stdout, /@babel\/core: '>=7\.29\.6' has no upper bound/u)
})
