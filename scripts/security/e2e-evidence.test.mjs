import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { parse } from 'yaml'

import { checkEvidence, summaryOf } from '../check-e2e-evidence.mjs'

const COMMIT = 'a'.repeat(40)
const ALL = [
    ['chromium', 'plants.e2e.ts', 'opens a plant'],
    ['chromium', 'plants.e2e.ts', 'waters a plant'],
    ['chromium', 'voice.e2e.ts', 'only for other browsers'],
    ['mobile-chrome', 'plants.e2e.ts', 'opens a plant'],
    ['firefox', 'plants.e2e.ts', 'opens a plant'],
]
const EXCEPTIONS = [{ project: 'chromium', file: 'voice.e2e.ts', reason: 'Not for this browser.' }]

/** A report as Playwright writes it, with each test in a described group. */
const reportOf = (tests, config = {}) => ({
    config,
    errors: [],
    suites: tests.map(([projectName, file, title, status = 'expected']) => ({
        title: file,
        file,
        suites: [
            { title: 'Plants', file, specs: [{ title, file, tests: [{ projectName, status }] }] },
        ],
    })),
})
const shard = (group, current, tests, commit = COMMIT) => ({
    name: `${group}-${current}.json`,
    report: reportOf(tests, { metadata: { commit, group }, shard: { current, total: 2 } }),
})
const SKIPPED = [...ALL[2], 'skipped']
const good = () => [shard('chromium', 1, [ALL[0], ALL[1]]), shard('chromium', 2, [SKIPPED, ALL[3]])]
const check = (reports, more = {}) =>
    checkEvidence({
        plan: reportOf(ALL),
        reports,
        exceptions: EXCEPTIONS,
        commit: COMMIT,
        projects: ['chromium', 'mobile-chrome'],
        ...more,
    })
const withFirefox = { projects: ['chromium', 'mobile-chrome', 'firefox'] }

test('a complete run passes and says what it covers', () => {
    const result = check(good())
    assert.deepEqual(result.problems, [])
    assert.deepEqual([result.planned, result.passed, result.excused], [4, 3, 1])
    assert.match(summaryOf(result, ['chromium']), /Planned 4, passed 3/)
})

test('a test that passes on a retry passes, but is named', () => {
    const result = check([shard('chromium', 1, [ALL[0], [...ALL[1], 'flaky']]), good()[1]])
    assert.deepEqual(result.problems, [])
    assert.deepEqual(result.flaky, ['[chromium] plants.e2e.ts > Plants > waters a plant'])
})

const BROKEN = [
    ['a missing shard', () => check([good()[0]]), /shards 1 instead of 1, 2/],
    ['no report at all', () => check([]), /opens a plant: missing/],
    [
        'a report for another commit',
        () => check([good()[0], shard('chromium', 2, [SKIPPED, ALL[3]], 'b'.repeat(40))]),
        /made for commit b+, not a+/,
    ],
    [
        'the same shard twice',
        () => check([good()[0], good()[0], good()[1]]),
        /shards 1, 1, 2 instead of 1, 2/,
    ],
    [
        'shards that disagree about their number',
        () => {
            const reports = good()
            reports[1].report.config.shard.total = 3
            return check(reports)
        },
        /chromium: shards disagree, of 2 or of 3/,
    ],
    [
        'a first shard that claims to be the only one',
        () => {
            const reports = good()
            reports[0].report.config.shard.total = 1
            return check(reports)
        },
        /chromium: shards disagree, of 1 or of 2/,
    ],
    [
        'a run in which every test is excused',
        () => {
            const tests = ALL.slice(0, 4).map((test) => [...test, 'skipped'])
            const reports = [shard('chromium', 1, tests), shard('chromium', 2, [])]
            return check(reports, { exceptions: [{ reason: 'Everything is excused.' }] })
        },
        /not one test passed/,
    ],
    [
        'a test that a filter left out',
        () => check([shard('chromium', 1, [ALL[0]]), good()[1]]),
        /waters a plant: missing/,
    ],
    [
        'a skipped test without a reason',
        () => check([shard('chromium', 1, [ALL[0], [...ALL[1], 'skipped']]), good()[1]]),
        /waters a plant: skipped/,
    ],
    [
        'a failed test, also with an exception',
        () => check([good()[0], shard('chromium', 2, [[...ALL[2], 'unexpected'], ALL[3]])]),
        /only for other browsers: failed/,
    ],
    [
        'a failed test in a job that may fail',
        () =>
            check(
                [
                    ...good(),
                    shard('firefox', 1, [[...ALL[4], 'unexpected']]),
                    shard('firefox', 2, []),
                ],
                withFirefox,
            ),
        /\[firefox\] plants.e2e.ts > Plants > opens a plant: failed/,
    ],
    ['a browser that did not run', () => check(good(), withFirefox), /\[firefox\].*missing/],
    [
        'an empty plan',
        () => check(good(), { plan: reportOf([]) }),
        /chromium: the plan has no test for it/,
    ],
    [
        'a test that is not planned',
        () => check(good(), { plan: reportOf(ALL.slice(1)) }),
        /opens a plant: ran, but is not in the plan/,
    ],
    [
        'an exception without a reason',
        () => check(good(), { exceptions: [{ ...EXCEPTIONS[0], reason: ' ' }] }),
        /no reason/,
    ],
    [
        'an exception that is no longer needed',
        () => check(good(), { exceptions: [...EXCEPTIONS, { file: 'old.e2e.ts', reason: 'x' }] }),
        /not needed any more.*old\.e2e\.ts/,
    ],
    [
        'an error outside of a test',
        () => {
            const reports = good()
            reports[0].report.errors = [{ message: 'the web server did not start' }]
            return check(reports)
        },
        /the web server did not start/,
    ],
]
for (const [name, run, expected] of BROKEN) {
    test(`fails on ${name}`, () => assert.match(run().problems.join('\n'), expected))
}

test('the command ends with an error when a report is missing', () => {
    const folder = mkdtempSync(join(tmpdir(), 'e2e-evidence-'))
    try {
        mkdirSync(join(folder, 'reports'))
        writeFileSync(join(folder, 'plan.json'), JSON.stringify(reportOf(ALL)))
        const args = ['scripts/check-e2e-evidence.mjs', '--plan', join(folder, 'plan.json')]
        args.push('--reports', join(folder, 'reports'), '--commit', COMMIT, '--projects', 'firefox')
        const env = { ...process.env, GITHUB_STEP_SUMMARY: '' }
        const { status, stdout } = spawnSync(process.execPath, args, { encoding: 'utf8', env })
        assert.equal(status, 1)
        assert.match(stdout, /NOT complete[\s\S]*\[FAIL\] \[firefox\]/)
    } finally {
        rmSync(folder, { recursive: true, force: true })
    }
})

test('every exception names an existing file, and a reason', () => {
    const files = execFileSync('git', ['ls-files', 'apps/web/tests/e2e/*.e2e.ts'], {
        encoding: 'utf8',
    })
    for (const { file, reason } of JSON.parse(
        readFileSync('scripts/e2e-exceptions.json', 'utf8'),
    )) {
        assert.ok(files.includes(`/${file}\n`), `${file} does not exist`)
        assert.ok(reason.length > 20, file)
    }
})

test('CI makes a report in every browser job and judges it in a required one', () => {
    const { jobs } = parse(readFileSync('.github/workflows/ci.yml', 'utf8'))
    for (const name of ['e2e', 'e2e-cross-browser']) {
        const job = jobs[name]
        assert.equal(job['continue-on-error'], undefined, `${name} may not hide a failure`)
        const upload = job.steps.find((step) => step.with?.name?.startsWith('e2e-report-'))
        assert.equal(upload.if, 'always()')
        assert.equal(upload.with['if-no-files-found'], 'error')
        assert.ok(jobs['e2e-evidence'].needs.includes(name))
    }
    const plan = jobs.build.steps.find((step) => step.run?.includes('--list'))
    assert.doesNotMatch(plan.run, /--grep|--project|--shard/, 'the plan must not be filtered')
    assert.ok(jobs['ci-status'].needs.includes('e2e-evidence'))
})
