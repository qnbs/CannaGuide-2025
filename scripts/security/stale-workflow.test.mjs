import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'

import { parse } from 'yaml'

const DIR = '.github/workflows'
const staleSteps = readdirSync(DIR)
    .filter((name) => /\.ya?ml$/.test(name))
    .flatMap((name) => {
        const workflow = parse(readFileSync(`${DIR}/${name}`, 'utf8'))
        return Object.values(workflow.jobs ?? {})
            .flatMap((job) => job.steps ?? [])
            .filter((step) => step.uses?.toLowerCase().startsWith('actions/stale@'))
            .map((step) => ({ name, inputs: step.with ?? {} }))
    })

// Reviewed defects can sit unchanged for weeks. On 2026-12-21 the automation closed two
// open audits (#735, #736) as not planned, and more confirmed bugs were already marked.
test('stale automation never marks or closes issues', () => {
    assert.ok(staleSteps.length > 0, 'no actions/stale step found; the scan proves nothing')
    for (const { name, inputs } of staleSteps) {
        assert.equal(inputs['days-before-issue-stale'], -1, name)
        assert.equal(inputs['days-before-issue-close'], -1, name)
    }
})
