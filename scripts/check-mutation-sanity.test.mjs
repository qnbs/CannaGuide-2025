import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

import { assessReport } from './check-mutation-sanity.mjs'

const reportOf = (counts) => ({
    files: {
        'a.ts': {
            mutants: Object.entries(counts).flatMap(([status, n]) =>
                Array.from({ length: n }, () => ({ status })),
            ),
        },
    },
})

test('the broken run of 2026-12-20 is reported as a tool failure', () => {
    const result = assessReport(reportOf({ Killed: 25, Survived: 2289, NoCoverage: 450 }))
    assert.equal(result.plausible, false)
})

test('weak but working tests are not a tool failure', () => {
    const result = assessReport(reportOf({ Killed: 40, Timeout: 5, Survived: 55 }))
    assert.equal(result.score, 45)
    assert.equal(result.plausible, true)
})

test('a report without valid mutants proves nothing', () => {
    assert.equal(assessReport(reportOf({ CompileError: 3, Ignored: 2 })).plausible, false)
    assert.equal(assessReport({}).plausible, false)
})

test('a missing report fails the check', () => {
    const run = spawnSync(process.execPath, ['scripts/check-mutation-sanity.mjs', 'no-such.json'])
    assert.equal(run.status, 1)
    assert.match(String(run.stderr), /tool failure/)
})

test('the workflow writes the JSON report and checks it even when Stryker fails', () => {
    const config = JSON.parse(readFileSync('stryker.conf.json', 'utf8'))
    assert.ok(config.reporters.includes('json'))
    const workflow = readFileSync('.github/workflows/mutation-testing.yml', 'utf8')
    // Runs after a failed Stryker step too; only a skipped step or a cancelled run is excluded.
    assert.match(workflow, /- name: Run Stryker\n\s+id: stryker\n/)
    assert.match(
        workflow,
        /if: \$\{\{ !cancelled\(\) && steps\.stryker\.outcome != 'skipped' \}\}\n\s+run: node scripts\/check-mutation-sanity\.mjs reports\/mutation\/mutation\.json/,
    )
})
