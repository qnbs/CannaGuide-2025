import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

import {
    classifyDelta,
    eligibleChangedFiles,
    evaluate,
    exitStatus,
    main,
} from './code-health-delta.mjs'

// Shapes recorded from `cs delta <base> --output-format json --include-metadata`
// (CodeScene CLI 1.0.58) on a scratch repository.
const ISSUES = JSON.stringify({
    metadata: {
        status: 'issues-found',
        'total-modified-file-count': 4,
        'code-health-eligible-file-count': 3,
        'checked-file-count': 3,
    },
    results: [
        {
            name: 'a.ts',
            findings: [
                {
                    category: 'Complex Method',
                    'change-type': 'introduced',
                    'change-details': [
                        {
                            'change-type': 'introduced',
                            description: 'probe has a cyclomatic complexity of 9, threshold = 9',
                            locations: [{ 'start-line': 2, function: 'probe' }],
                        },
                    ],
                },
                {
                    category: 'Bumpy Road Ahead',
                    'change-type': 'unchanged',
                    'change-details': [
                        {
                            'change-type': 'degraded',
                            description: 'probe increases from 2 to 3 logical blocks',
                            locations: [{ 'start-line': 2, function: 'probe' }],
                        },
                    ],
                },
            ],
        },
        {
            name: 'gone.ts',
            findings: [{ category: 'Bumpy Road Ahead', 'change-type': 'fixed' }],
        },
    ],
})
const CLEAN = JSON.stringify({
    metadata: { status: 'no-issues-found', 'checked-file-count': 1 },
    results: [],
})

const fakeRun =
    (result, calls = []) =>
    (command, args, input) => {
        calls.push({ command, args, input })
        return { status: 0, stdout: '', stderr: '', ...result }
    }

test('only added, modified and renamed source files are analyzed', () => {
    const nameStatus = [
        'M\tapps/web/services/a.ts',
        'A\tapps/web/components/B.tsx',
        'R087\tapps/web/old.ts\tapps/web/new.ts',
        'D\tapps/web/removed.ts',
        'M\tapps/desktop/src-tauri/src/lib.rs',
        'M\tscripts/release/x.mjs',
        'M\tREADME.md',
        'M\tapps/web/locales/de/common.ts',
        'M\tapps/web/types/global.d.ts',
        'A\tapps/web/dist/assets/index.js',
        '',
    ].join('\n')
    assert.deepEqual(eligibleChangedFiles(nameStatus), [
        'apps/web/services/a.ts',
        'apps/web/components/B.tsx',
        'apps/web/new.ts',
        'apps/desktop/src-tauri/src/lib.rs',
        'scripts/release/x.mjs',
    ])
})

test('introduced and degraded findings are regressions; fixed ones are improvements', () => {
    const delta = classifyDelta(ISSUES)
    assert.equal(delta.status, 'issues-found')
    assert.deepEqual(
        delta.regressions.map((r) => [r.file, r.line, r.function, r.change, r.category]),
        [
            ['a.ts', 2, 'probe', 'introduced', 'Complex Method'],
            ['a.ts', 2, 'probe', 'degraded', 'Bumpy Road Ahead'],
        ],
    )
    assert.equal(delta.improvements, 1)
    assert.deepEqual(classifyDelta(CLEAN), {
        status: 'no-issues-found',
        regressions: [],
        improvements: 0,
    })
})

test('output the classifier does not understand is an error, never an empty pass', () => {
    for (const stdout of [
        '',
        'not json',
        '[]',
        JSON.stringify({ results: [] }),
        JSON.stringify({
            metadata: { status: 'no-issues-found' },
            results: JSON.parse(ISSUES).results,
        }),
    ]) {
        assert.throws(() => classifyDelta(stdout), undefined, JSON.stringify(stdout))
    }
})

test('the delta runs against the merge base with the changed files on stdin', () => {
    const calls = []
    const report = evaluate({
        base: 'f'.repeat(40),
        files: ['apps/web/a.ts', 'apps/web/b.ts'],
        run: fakeRun({ stdout: CLEAN }, calls),
    })
    assert.equal(report.outcome, 'OK')
    assert.equal(calls.length, 1)
    assert.deepEqual(calls[0].args, [
        'delta',
        'f'.repeat(40),
        '--file-list',
        '-',
        '--output-format',
        'json',
        '--include-metadata',
    ])
    assert.equal(calls[0].input, 'apps/web/a.ts\napps/web/b.ts\n')
    // Never a staged-only delta: at pre-push time nothing is staged.
    assert.ok(!calls[0].args.includes('--staged'))
})

test('every outcome is explicit: OK, WARN, SKIP and ERROR', () => {
    const files = ['apps/web/a.ts']
    const base = 'f'.repeat(40)
    assert.equal(evaluate({ base, files, run: fakeRun({ stdout: CLEAN }) }).outcome, 'OK')

    const warn = evaluate({ base, files, run: fakeRun({ stdout: ISSUES }) })
    assert.equal(warn.outcome, 'WARN')
    assert.match(warn.message, /2 new or worsened/)
    assert.match(warn.message, /a\.ts:2 probe -- introduced Complex Method/)

    const missing = evaluate({
        base,
        files,
        run: fakeRun({
            status: null,
            error: Object.assign(new Error('spawn cs ENOENT'), { code: 'ENOENT' }),
        }),
    })
    assert.equal(missing.outcome, 'SKIP')
    assert.match(missing.message, /NOT checked/)

    assert.equal(evaluate({ base, files: [], run: fakeRun({}) }).outcome, 'SKIP')

    for (const result of [
        { status: 1, stderr: 'license expired' },
        { status: null, error: new Error('spawnSync cs ETIMEDOUT') },
        { status: 0, stdout: '' },
        { status: 0, stdout: '{"oops":' },
    ]) {
        const report = evaluate({ base, files, run: fakeRun(result) })
        assert.equal(report.outcome, 'ERROR', JSON.stringify(result))
    }
})

test('advisory mode never fails the push; --enforce fails WARN and ERROR, never SKIP', () => {
    for (const outcome of ['OK', 'WARN', 'SKIP', 'ERROR'])
        assert.equal(exitStatus(outcome, false), 0, outcome)
    assert.equal(exitStatus('OK', true), 0)
    assert.equal(exitStatus('SKIP', true), 0)
    assert.equal(exitStatus('WARN', true), 1)
    assert.equal(exitStatus('ERROR', true), 1)
})

test('an unknown argument is a usage error, not a silent pass', (t) => {
    t.mock.method(console, 'error', () => {})
    assert.equal(main(['--staged']), 2)
    assert.equal(main(['--base']), 2)
    assert.equal(main(['--base', '--enforce']), 2)
    assert.equal(main(['main']), 2)
})

test('pre-push runs the delta as its last step, advisory (without --enforce)', () => {
    const hook = readFileSync(new URL('../git-hooks/run-hook.mjs', import.meta.url), 'utf8')
    const prePush = hook.slice(hook.indexOf("if (hookName === 'pre-push')"))
    const block = prePush.slice(0, prePush.indexOf('\n    }\n'))
    const steps = [...block.matchAll(/runNodeScript\('([^']+)', (\[[^\]]*\])/g)]
    assert.deepEqual(steps.at(-1).slice(1), ['scripts/quality/code-health-delta.mjs', '[]'])
    assert.ok(steps.length >= 4, 'the existing pre-push steps are still there')
})

test('a module-level finding names the file without an invented line or function', () => {
    const moduleLevel = JSON.stringify({
        metadata: { status: 'issues-found' },
        results: [
            {
                name: 'scripts/x.mjs',
                findings: [
                    {
                        category: 'Overall Code Complexity',
                        'change-type': 'introduced',
                        'change-details': [
                            {
                                'change-type': 'introduced',
                                description:
                                    'mean cyclomatic complexity of 4.40 across 10 functions',
                            },
                        ],
                    },
                ],
            },
        ],
    })
    const report = evaluate({
        base: 'f'.repeat(40),
        files: ['scripts/x.mjs'],
        run: fakeRun({ stdout: moduleLevel }),
    })
    assert.equal(report.outcome, 'WARN')
    assert.match(
        report.message,
        /\n {2}scripts\/x\.mjs -- introduced Overall Code Complexity: mean/,
    )
    assert.doesNotMatch(report.message, /:\?|undefined/)
})
