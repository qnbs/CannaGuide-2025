import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { test } from 'node:test'

import { evaluateReviewCoverage } from './review-coverage-policy.mjs'
import { HEAD, receipt, review } from './review-coverage.fixtures.mjs'

const ROOT = path.resolve(import.meta.dirname, '../..')
const runbook = readFileSync(path.join(ROOT, 'docs/PR-REVIEW-LOOP.md'), 'utf8')
const OTHER = 'b'.repeat(40)
const NOW = '2026-11-16T12:00:00.000Z'
const HIGH_FILES = ['docs/PR-REVIEW-LOOP.md']

const PR = 996
const API = 'https://api.github.com/repos/qnbs/CannaGuide-2025'
const COPILOT = 'copilot-pull-request-reviewer[bot]'
const CODEANT = 'codeant-ai[bot]'
const CUBIC = 'cubic-dev-ai[bot]'
const REPO_ID = 1045634279
const PR_ID = 12345678
const BASE_SHA = 'c'.repeat(40)

const pullScope = {
    id: PR_ID,
    number: PR,
    base: { ref: 'main', sha: BASE_SHA, repoId: REPO_ID },
    head: { ref: 'ci/review-provider-evidence', sha: HEAD, repoId: REPO_ID },
}

function pullAssociation() {
    const { id, number, base, head } = pullScope
    const apiRef = ({ ref, sha, repoId }) => ({ ref, sha, repo: { id: repoId } })
    return { id, number, base: apiRef(base), head: apiRef(head) }
}

function evaluateOnPull(overrides = {}) {
    return evaluateReviewCoverage({
        pullNumber: PR,
        headSha: HEAD,
        pullScope,
        recheckedHeadSha: HEAD,
        changedFiles: HIGH_FILES,
        reviews: [],
        issueComments: [],
        reviewComments: [],
        now: NOW,
        ...overrides,
    })
}

function copilotReview({
    login = COPILOT,
    type = 'Bot',
    state = 'COMMENTED',
    commit = HEAD,
    body = '<!-- ccr-overview-v2 -->\n\n### Approval recommended\n\nNo active review issues were identified.',
    pullNumber = PR,
    id = 400,
} = {}) {
    return {
        id,
        pull_request_url: `${API}/pulls/${pullNumber}`,
        user: { login, type },
        state,
        body,
        commit_id: commit,
        submitted_at: '2026-11-16T10:00:00Z',
    }
}

function codeAntStatus({
    commit = HEAD,
    done = true,
    label = 'Reviewed your PR',
    finished = '2026-11-16T10:05:00.000000',
    started = '2026-11-16T10:00:00.000000',
    runId = 'aabbccddeeff',
    login = CODEANT,
    type = 'Bot',
    pullNumber = PR,
    extraRuns = [],
    body = null,
} = {}) {
    const runs = [
        {
            run_id: runId,
            label,
            commit,
            started,
            finished: done ? finished : null,
            done,
        },
        ...extraRuns,
    ]
    return {
        id: 300,
        issue_url: `${API}/issues/${pullNumber}`,
        user: { login, type },
        created_at: '2026-11-16T09:00:00Z',
        updated_at: '2026-11-16T10:05:00Z',
        body:
            body ??
            `## CodeAnt Review Status\n\n<!-- codeant-review-status:${JSON.stringify(runs)} -->`,
    }
}

function codeAntReports({
    commit = HEAD,
    pullNumber = PR,
    updated = '2026-11-16T10:06:00Z',
    nitpicks = '_No threshold-suppressed suggestions found in the latest review._',
} = {}) {
    const comment = {
        issue_url: `${API}/issues/${pullNumber}`,
        user: { login: CODEANT, type: 'Bot' },
        created_at: '2026-11-16T09:00:00Z',
        updated_at: updated,
    }
    return [
        { ...comment, id: 301, body: `## CodeAnt Nitpicks\n\n${nitpicks}` },
        {
            ...comment,
            id: 302,
            body: `## CodeAnt PR Risk\n\n**Low Risk**\n\n**Assessed commit:** \`${commit.slice(0, 12)}\``,
        },
    ]
}

function cubicRun({
    id = 1,
    commit = HEAD,
    appId = 1082092,
    slug = 'cubic-dev-ai',
    status = 'completed',
    conclusion = 'success',
    title = 'AI review completed',
    summary = 'AI review completed with 1 review. 0 issues found across 3 files (changes from recent commits).',
    started = '2026-11-16T10:00:00Z',
    completed = '2026-11-16T10:02:00Z',
    pulls = [pullAssociation()],
    url = `https://www.cubic.dev/pr/qnbs/CannaGuide-2025/pull/${PR}`,
} = {}) {
    return {
        id,
        app: { id: appId, slug },
        head_sha: commit,
        pull_requests: pulls,
        details_url: url,
        status,
        conclusion,
        started_at: started,
        completed_at: completed,
        output: { title, summary },
    }
}

const providers = (result) => result.qualifiedReviewers.map(({ provider }) => provider)

// Complete provider bodies captured from public exact-head reviews: clean #988 review
// PRR_kwDOPlMc588AAAABdSJcHA and finding-bearing #996 review PRR_kwDOPlMc588AAAABdc1bXA.
// The local review records below rebind them to this suite's trusted identity, PR and head so the
// formal path is exercised.
const COPILOT_CLEAN_OVERVIEW = [
    '<!-- ccr-overview-v2 -->',
    '',
    '### \u{1F7E2} Approval recommended',
    '',
    'No active review issues were identified for the dependency updates and accompanying DOMPurify compatibility fix.',
    '',
    '**No open issues** \u{1F389}',
    '',
    '<details>',
    '<summary><strong>1 file not reviewed</strong></summary>',
    '',
    '<ul>',
    '<li><strong><code>pnpm-lock.yaml</code></strong>: Generated file</li>',
    '</ul>',
    '</details>',
    '',
    '<details>',
    '<summary><strong>What changed in this PR</strong></summary>',
    '',
    'Updates web, tooling, and desktop dependencies to restore dependency audit gates without changing audit thresholds or adding exceptions. Supersedes Dependabot #980 by including the required DOMPurify compatibility fix.',
    '',
    '**Changes:**',
    '- Updates five dependencies with major-bounded JavaScript overrides.',
    '- Handles nullable DOMPurify fragments safely and adds a regression test.',
    '- Documents security updates and incidental lockfile changes.',
    '',
    '| File | Description |',
    '| ---- | ----------- |',
    '| `pnpm-workspace.yaml` | Raises security floors and adds bounded overrides. |',
    '| `pnpm-lock.yaml` | Records updated JavaScript dependency resolutions. |',
    '| `CHANGELOG.md` | Documents fixes, remaining advisories, and Cargo resolution changes. |',
    '| `apps/\u200bweb/\u200bservices/\u200blocal-ai/\u200bfallback/\u200bstrainImageSvgUtils.ts` | Returns empty text for null sanitized fragments. |',
    '| `apps/\u200bweb/\u200bservices/\u200blocal-ai/\u200bfallback/\u200bstrainImageSvgUtils.test.ts` | Adds null-fragment regression coverage. |',
    '| `apps/\u200bweb/\u200bpackage.json` | Updates DOMPurify to 3.5.1. |',
    '| `apps/\u200bdesktop/\u200bsrc-tauri/\u200bCargo.lock` | Updates serde_json and reuses the existing syn 2 dependency. |',
    '</details>',
    '',
    '<sub>Review effort: Balanced</sub>',
].join('\n')

const COPILOT_FINDING_OVERVIEW = [
    '<!-- ccr-overview-v2 -->',
    '',
    '### \u{1F7E1} Changes recommended',
    '',
    'The smoke check can pass without a rendered recovery notice, and CI omits regression tests for profile safety, mutation detection, and restore failures.',
    '',
    '<details open>',
    '<summary><strong>2 open issues</strong></summary>',
    '',
    '- <picture><source media="(prefers-color-scheme: dark)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-dark.svg"><source media="(prefers-color-scheme: light)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-light.svg"><img src="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-light.png" alt="Medium severity" width="62" height="18" align="texttop"></picture> [Run both desktop smoke regression tests in CI](https://github.com/qnbs/CannaGuide-2025/pull/996#discussion_r4865448871) \u{00B7} New',
    '- <picture><source media="(prefers-color-scheme: dark)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-dark.svg"><source media="(prefers-color-scheme: light)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-light.svg"><img src="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-light.png" alt="Medium severity" width="62" height="18" align="texttop"></picture> [Verify the recovery notice is actually rendered](https://github.com/qnbs/CannaGuide-2025/pull/996#discussion_r4865448912) \u{00B7} New',
    '</details>',
    '',
    '<details>',
    '<summary><strong>What changed in this PR</strong></summary>',
    '',
    'Adds packaged Linux smoke checks for the WebKitGTK profile-format boundary behind #987, building on the unreadable-storage handling and split Linux builds.',
    '',
    '**Changes:**',
    '- Checks safe rejection by the older runtime and in-place upgrade by the newer runtime using synthetic profiles.',
    '- Adds data-preservation checks, failure-path tests and bounded option validation.',
    '- Wires bundle-specific expectations into CI and documents qualification limits.',
    '',
    '| File | Description |',
    '| ---- | ----------- |',
    '| `scripts/\u200bdesktop-smoke.test.mjs` | Tests invalid and excessive option values. |',
    '| `scripts/\u200bdesktop-smoke.mjs` | Integrates profile scenarios and bounds numeric options. |',
    '| `scripts/\u200bdesktop-smoke-newer-profile.test.mjs` | Tests scenario outcomes and failure handling. |',
    '| `scripts/\u200bdesktop-smoke-newer-profile.mjs` | Orchestrates profile compatibility checks. |',
    '| `scripts/\u200bdesktop-smoke-idb.test.mjs` | Tests fixture conversion, integrity and safety guards. |',
    '| `scripts/\u200bdesktop-smoke-idb.mjs` | Adds guarded profile conversion and database comparisons. |',
    '| `scripts/\u200bdesktop-smoke-ci.test.mjs` | Tests profile-option restrictions. |',
    '| `scripts/\u200bdesktop-smoke-ci.mjs` | Validates and forwards bundle expectations. |',
    '| `scripts/\u200bdesktop-build-workflow.test.mjs` | Checks matrix expectations and argument wiring. |',
    '| `docs/\u200brelease-process.md` | Describes packaged profile qualification. |',
    '| `docs/\u200bdistribution.md` | Clarifies synthetic CI coverage limits. |',
    '| `CHANGELOG.md` | Records the new compatibility checks. |',
    '| `.github/\u200bworkflows/\u200bdesktop-build.yml` | Enables bundle-specific profile scenarios. |',
    '</details>',
    '',
    '<sub>Review effort: Balanced</sub>',
].join('\n')

test('complete Copilot clean and finding-bearing provider overviews count as formal reviews', () => {
    const clean = evaluateOnPull({ reviews: [copilotReview({ body: COPILOT_CLEAN_OVERVIEW })] })
    assert.deepEqual(providers(clean), ['Copilot'])
    assert.equal(clean.qualifiedReviewers[0].source, 'github_pull_request_review')

    const findings = evaluateOnPull({
        reviews: [copilotReview({ body: COPILOT_FINDING_OVERVIEW })],
    })
    assert.deepEqual(providers(findings), ['Copilot'])
    assert.equal(findings.formalReviewers[0].state, 'COMMENTED')
    // A substantive review contributes coverage; its two findings still need disposition.
    assert.equal(findings.satisfied, true)
})

test('Copilot success headings require meaningful overview text, not a token or placeholder', () => {
    for (const summary of [
        'x',
        '!',
        '   ',
        'TODO',
        'TBD',
        'N/A',
        'lorem ipsum',
        'foo bar',
        'example text',
        '[placeholder]',
    ]) {
        const body = `<!-- ccr-overview-v2 -->\n\n### Approval recommended\n\n${summary}`
        const result = evaluateOnPull({ reviews: [copilotReview({ body })] })
        assert.deepEqual(result.qualifiedReviewers, [], summary)
    }

    for (const summary of ['Looks good.', '**Looks good** for this head.']) {
        const body = `<!-- ccr-overview-v2 -->\n\n### Approval recommended\n\n${summary}`
        assert.deepEqual(
            providers(evaluateOnPull({ reviews: [copilotReview({ body })] })),
            ['Copilot'],
            summary,
        )
    }
})

test('a Copilot review with its overview on the exact head counts once, with or without findings', () => {
    const clean = evaluateOnPull({ reviews: [copilotReview()] })
    assert.deepEqual(providers(clean), ['Copilot'])
    assert.equal(clean.qualifiedReviewers[0].source, 'github_pull_request_review')
    assert.equal(clean.satisfied, true)
    const findings = copilotReview({
        id: 401,
        state: 'CHANGES_REQUESTED',
        body: '<!-- ccr-overview-v2 -->\n\n### \u{1F534} Changes requested\n\nThe retry path drops the last result when the upstream API encountered an error.\n\n**1 open issue**',
    })
    const original = {
        id: 500,
        pull_request_review_id: 401,
        pull_request_url: `${API}/pulls/${PR}`,
        original_commit_id: HEAD,
        user: { login: COPILOT, type: 'Bot' },
        body: 'Preserve the previous result when a retry fails.',
    }
    const second = evaluateOnPull({
        reviews: [copilotReview(), findings],
        reviewComments: [original],
    })
    assert.deepEqual(providers(second), ['Copilot'])
    assert.deepEqual(second.formalReviewers, [
        { provider: 'Copilot', login: COPILOT, state: 'CHANGES_REQUESTED' },
    ])
    // Review coverage is separate from finding disposition and the operator's thread check.
    assert.equal(second.satisfied, true)
    const quorum = evaluateOnPull({
        reviews: [findings],
        issueComments: [receipt({ pullNumber: PR })],
        reviewComments: [original],
    })
    assert.equal(quorum.satisfied, true)
    assert.equal(quorum.formalReviewers[0].state, 'CHANGES_REQUESTED')
})

test('Copilot error-handling prose does not look like a provider inability notice', () => {
    const body =
        '<!-- ccr-overview-v2 -->\n\n### Approval recommended\n\nAdds retry handling when the upstream API encountered an error.'
    assert.deepEqual(providers(evaluateOnPull({ reviews: [copilotReview({ body })] })), ['Copilot'])
    const contradictory = body + "\n\nCopilot wasn't able to review any files in this pull request."
    assert.deepEqual(
        providers(evaluateOnPull({ reviews: [copilotReview({ body: contradictory })] })),
        [],
    )

    for (const summary of [
        'Could not review this pull request until its saved head was checked; the collector now rejects the stale record and requires a fresh exact-head read.',
        'Review skipped was a stale status for the earlier head; this run completed at the exact current head.',
    ]) {
        const prose = `<!-- ccr-overview-v2 -->\n\n### Approval recommended\n\n${summary}`
        assert.deepEqual(
            providers(evaluateOnPull({ reviews: [copilotReview({ body: prose })] })),
            ['Copilot'],
            summary,
        )
    }

    const standaloneSkip = body + '\n\nReview skipped.'
    assert.deepEqual(
        providers(evaluateOnPull({ reviews: [copilotReview({ body: standaloneSkip })] })),
        [],
    )
})

test('a Copilot object that says nothing was reviewed, or has another body shape, does not count', () => {
    for (const body of [
        '',
        'Reviewed.',
        "Copilot wasn't able to review any files in this pull request.",
        "<!-- ccr-overview-v2 -->\n\nCopilot wasn't able to review any files in this pull request.",
        '<!-- ccr-overview-v2 -->\n\nCopilot encountered an error and could not finish.',
        '<!-- ccr-overview-v2 -->\n\n### Approval recommended\n\nCopilot encountered an error and could not finish.',
        '<!-- ccr-overview-v2 -->\n\n### Approval recommended\n\nReview skipped.',
        '<!-- ccr-overview-v2 -->\n<!-- ccr-overview-v2 -->\n\nApproval recommended.',
    ]) {
        assert.deepEqual(
            evaluateOnPull({ reviews: [copilotReview({ body })] }).qualifiedReviewers,
            [],
        )
    }
})

test('Copilot evidence needs the bot, the exact head, this pull and a completed state', () => {
    for (const review of [
        copilotReview({ type: 'User' }),
        copilotReview({ login: 'Copilot' }),
        copilotReview({ commit: OTHER }),
        copilotReview({ pullNumber: 5 }),
        copilotReview({ state: 'PENDING' }),
    ]) {
        assert.deepEqual(evaluateOnPull({ reviews: [review] }).qualifiedReviewers, [])
    }
})

test('a dismissed Copilot review is a dismissal, not a missing review', () => {
    const result = evaluateOnPull({
        reviews: [copilotReview(), copilotReview({ id: 401, state: 'DISMISSED' })],
    })
    assert.deepEqual(result.qualifiedReviewers, [])
    assert.equal(result.providerEvidence.Copilot, 'dismissed_review')
})

test('a later pending Copilot review supersedes a completed review and reports its state', () => {
    const result = evaluateOnPull({
        reviews: [copilotReview(), copilotReview({ id: 401, state: 'PENDING' })],
    })
    assert.deepEqual(providers(result), [])
    assert.equal(result.providerEvidence.Copilot, 'pending_review')
})

test('a later blank Copilot review with only thread replies leaves the previous overview current', () => {
    const latest = copilotReview({ id: 401, body: '' })
    const reply = { pull_request_review_id: 401, in_reply_to_id: 10 }
    const result = evaluateOnPull({
        reviews: [copilotReview(), latest],
        reviewComments: [reply],
    })
    assert.deepEqual(providers(result), ['Copilot'])
    const original = evaluateOnPull({
        reviews: [copilotReview(), latest],
        reviewComments: [{ pull_request_review_id: 401 }],
    })
    assert.deepEqual(providers(original), [])
    const uncorroborated = evaluateOnPull({ reviews: [copilotReview(), latest] })
    assert.deepEqual(providers(uncorroborated), [])
})

test('a later Copilot failure or marker without substantive content supersedes a clean review', () => {
    for (const body of [
        "<!-- ccr-overview-v2 -->\n\nCopilot wasn't able to review any files.",
        '<!-- ccr-overview-v2 -->\n\n### Approval recommended',
    ]) {
        const result = evaluateOnPull({
            reviews: [copilotReview(), copilotReview({ id: 401, body })],
        })
        assert.deepEqual(providers(result), [])
    }
})

test('PR #857 keeps its pre-change set: a Copilot review does not count there', () => {
    const result = evaluateReviewCoverage({
        pullNumber: 857,
        headSha: HEAD,
        recheckedHeadSha: HEAD,
        changedFiles: HIGH_FILES,
        reviews: [copilotReview({ pullNumber: 857 }), review('coderabbitai[bot]')],
        issueComments: [],
        now: NOW,
    })
    assert.deepEqual(providers(result), ['CodeRabbit'])
    assert.equal(result.providerEvidence.Copilot, 'outside_transition_provider_rules')
})

test('a bot review that only says its trial ended is no review (Greptile, PR 996)', () => {
    const notice = copilotReview({
        login: 'greptile-apps[bot]',
        body: 'Your trial has ended. [Reactivate Greptile](https://app.greptile.com/-/switch-tenant) to resume code reviews.',
    })
    assert.deepEqual(evaluateOnPull({ reviews: [notice] }).qualifiedReviewers, [])
})

test('a Copilot trial-ended notice cannot qualify even with a recognized overview shape', () => {
    const notice = copilotReview({
        body: '<!-- ccr-overview-v2 -->\n\n### Approval recommended\n\nYour trial has ended.',
    })
    const result = evaluateOnPull({ reviews: [notice] })
    assert.deepEqual(providers(result), [])
    assert.equal(
        result.providerEvidence.Copilot,
        'review_without_successful_overview_or_completion',
    )
})

test('a finished CodeAnt run for the exact head in its status comment counts as CodeAnt', () => {
    for (const label of ['Reviewed your PR', 'Incremental review completed']) {
        const result = evaluateOnPull({
            issueComments: [codeAntStatus({ label }), ...codeAntReports()],
        })
        assert.deepEqual(providers(result), ['CodeAnt'])
        assert.equal(result.qualifiedReviewers[0].source, 'codeant_review_status')
    }
    const withOlder = evaluateOnPull({
        issueComments: [
            codeAntStatus({
                extraRuns: [
                    {
                        run_id: '111111111111',
                        label: 'Reviewed your PR',
                        commit: OTHER,
                        started: '2026-11-15T10:00:00.000000',
                        finished: '2026-11-15T10:05:00.000000',
                        done: true,
                    },
                ],
            }),
            ...codeAntReports(),
        ],
    })
    assert.deepEqual(providers(withOlder), ['CodeAnt'])
})

test('a CodeAnt run that is not finished, not for this head or not a completion does not count', () => {
    const olderOnly = codeAntStatus({ commit: OTHER })
    const running = codeAntStatus({ done: false, label: 'Reviewing your PR...' })
    const failed = codeAntStatus({ label: 'Review failed' })
    const noFinish = codeAntStatus({ finished: '' })
    const olderDoneNewerRunning = codeAntStatus({
        commit: OTHER,
        extraRuns: [
            {
                run_id: '222222222222',
                label: 'Reviewing your PR...',
                commit: HEAD,
                started: '2026-11-16T10:06:00.000000',
                finished: null,
                done: false,
            },
        ],
    })
    for (const comment of [olderOnly, running, failed, noFinish, olderDoneNewerRunning]) {
        assert.deepEqual(
            evaluateOnPull({ issueComments: [comment, ...codeAntReports()] }).qualifiedReviewers,
            [],
        )
    }
})

test('a CodeAnt status comment must come from the bot, on this pull, with one valid marker', () => {
    const valid = codeAntStatus().body
    const marker = valid.slice(valid.indexOf('<!-- codeant-review-status:'))
    for (const comment of [
        codeAntStatus({ type: 'User' }),
        codeAntStatus({ login: 'qnbs', type: 'User' }),
        codeAntStatus({ pullNumber: 5 }),
        codeAntStatus({ body: `${valid}\n${marker}` }),
        codeAntStatus({ body: '<!-- codeant-review-status:[not json] -->' }),
        codeAntStatus({ body: '<!-- codeant-review-status:{"commit":"x"} -->' }),
        codeAntStatus({ body: `The head ${HEAD} was reviewed.` }),
    ]) {
        assert.deepEqual(
            evaluateOnPull({ issueComments: [comment, ...codeAntReports()] }).qualifiedReviewers,
            [],
        )
    }
})

test('CodeAnt never falls back through a newer or ambiguous exact-head run', () => {
    const later = {
        run_id: 'cf87a5012b42',
        commit: HEAD,
        started: '2026-11-16T10:06:00.000000',
        finished: null,
        done: false,
        label: 'Reviewing your PR\u2026',
    }
    for (const run of [
        later,
        { ...later, run_id: 'aabbccddeeff' },
        { ...later, started: 'bogus' },
    ]) {
        const result = evaluateOnPull({
            issueComments: [codeAntStatus({ extraRuns: [run] }), ...codeAntReports()],
        })
        assert.deepEqual(providers(result), [])
    }
})

test('CodeAnt clean coverage needs the current risk assessment and clear nitpick state', () => {
    for (const reports of [
        [],
        codeAntReports({ commit: OTHER }),
        codeAntReports({ updated: '2026-11-16T09:59:00Z' }),
        codeAntReports({ nitpicks: '#### 1. A remaining finding' }),
    ]) {
        const result = evaluateOnPull({ issueComments: [codeAntStatus(), ...reports] })
        assert.equal(
            result.providerEvidence.CodeAnt,
            'codeant_nitpick_or_risk_state_not_clean_for_head',
        )
        assert.deepEqual(providers(result), [])
    }
})

test('CodeAnt rejects a risk report that quotes a conflicting classification', () => {
    const [nitpicks, risk] = codeAntReports()
    const conflicting = {
        ...risk,
        body: risk.body.replace(
            '**Low Risk**',
            '**\u{1F534}&nbsp; High Risk**\n\n> The earlier review classified this as Low Risk.',
        ),
    }
    const result = evaluateOnPull({ issueComments: [codeAntStatus(), nitpicks, conflicting] })
    assert.deepEqual(providers(result), [])
})

test('CodeAnt recognizes all three exact risk headings independently of review completion', () => {
    const [nitpicks, risk] = codeAntReports()
    for (const heading of [
        '\u{1F7E2}&nbsp; Low Risk',
        '\u{1F7E1}&nbsp; Medium Risk',
        '\u{1F534}&nbsp; High Risk',
    ]) {
        const report = { ...risk, body: risk.body.replace('**Low Risk**', `**${heading}**`) }
        const result = evaluateOnPull({ issueComments: [codeAntStatus(), nitpicks, report] })
        assert.deepEqual(providers(result), ['CodeAnt'])
    }
    const prose = { ...risk, body: risk.body.replace('**Low Risk**', 'This was Low Risk.') }
    assert.deepEqual(
        providers(evaluateOnPull({ issueComments: [codeAntStatus(), nitpicks, prose] })),
        [],
    )
})

test('CodeAnt rejects the previous second\u2019s clean nitpicks even when the head has not changed', () => {
    const [nitpicks, risk] = codeAntReports({ updated: '2026-11-16T10:08:00Z' })
    const status = {
        ...codeAntStatus({
            extraRuns: [
                {
                    run_id: 'cf87a5012b42',
                    commit: HEAD,
                    started: '2026-11-16T10:05:01.000000',
                    finished: '2026-11-16T10:07:00.489712',
                    done: true,
                    label: 'Reviewed your PR',
                },
            ],
        }),
        updated_at: '2026-11-16T10:07:00Z',
    }
    const stale = { ...nitpicks, updated_at: '2026-11-16T10:06:59Z' }
    const blocked = evaluateOnPull({ issueComments: [status, stale, risk] })
    assert.deepEqual(providers(blocked), [])
    const fresh = evaluateOnPull({ issueComments: [status, nitpicks, risk] })
    assert.equal(fresh.qualifiedReviewers[0].runId, 'cf87a5012b42')
})

test('CodeAnt compares all report updates at GitHub precision for a corroborated run', () => {
    const finish = '2026-12-13T10:06:44.775030'
    const sameSecond = '2026-12-13T10:06:44Z'
    const run = {
        started: '2026-12-13T09:58:36.377742',
        finished: finish,
        runId: '5b68f347c85e',
    }
    const [nitpicks, risk] = codeAntReports({ updated: sameSecond })
    const status = { ...codeAntStatus(run), updated_at: sameSecond }
    const reports = [status, nitpicks, risk]
    const qualify = (issueComments, now = '2026-12-13T10:08:00Z') =>
        evaluateOnPull({
            issueComments,
            now,
        })
    assert.equal(qualify(reports).qualifiedReviewers[0]?.runId, run.runId)
    for (const updated_at of [
        '2026-12-13T10:06:43Z',
        '2026-12-13T10:08:01Z',
        '2026-12-13T10:06:44+00:00',
        'not a timestamp',
    ]) {
        for (const [index, report] of reports.entries()) {
            assert.deepEqual(providers(qualify(reports.with(index, { ...report, updated_at }))), [])
        }
    }
    assert.deepEqual(providers(qualify(reports, '2026-12-13T10:06:44.500Z')), [])
    assert.deepEqual(
        providers(
            qualify([
                { ...status, updated_at: '2026-12-13T10:06:45Z' },
                { ...nitpicks, updated_at: '2026-12-13T10:06:41Z' },
                { ...risk, updated_at: '2026-12-13T10:07:01Z' },
            ]),
        ),
        [],
    )
    for (const commit of [HEAD, OTHER]) {
        const competing = {
            run_id: '111111111111',
            commit,
            started: '2026-12-13T09:58:35Z',
            finished: '2026-12-13T10:06:44.125000',
            label: 'Reviewed your PR',
            done: true,
        }
        const ambiguous = {
            ...codeAntStatus({ ...run, extraRuns: [competing] }),
            updated_at: sameSecond,
        }
        assert.deepEqual(providers(qualify([ambiguous, nitpicks, risk])), [])
    }
    const shortRun = {
        ...codeAntStatus({ ...run, started: '2026-12-13T10:06:44.100000' }),
        updated_at: sameSecond,
    }
    assert.deepEqual(providers(qualify([shortRun, nitpicks, risk])), [])
})

test('a CodeAnt status receipt never double counts a formal CodeAnt review or hides its dismissal', () => {
    const formal = review(CODEANT, 'COMMENTED', HEAD, { pullNumber: PR })
    const both = evaluateOnPull({
        reviews: [formal],
        issueComments: [codeAntStatus(), ...codeAntReports()],
    })
    assert.deepEqual(providers(both), ['CodeAnt'])
    assert.equal(both.qualifiedReviewers[0].source, 'github_pull_request_review')
    const dismissed = review(CODEANT, 'DISMISSED', HEAD, { pullNumber: PR })
    const blocked = evaluateOnPull({
        reviews: [dismissed],
        issueComments: [codeAntStatus(), ...codeAntReports()],
    })
    assert.deepEqual(blocked.qualifiedReviewers, [])
})

test('a CodeAnt status receipt does not turn an exact-head inline finding into a clean pass', () => {
    const comment = {
        user: { login: CODEANT, type: 'Bot' },
        pull_request_url: `${API}/pulls/${PR}`,
        original_commit_id: HEAD,
    }
    const issueComments = [codeAntStatus(), ...codeAntReports()]
    const current = evaluateOnPull({ issueComments, reviewComments: [comment] })
    assert.deepEqual(providers(current), [])
    assert.equal(current.providerEvidence.CodeAnt, 'codeant_clean_pass_has_exact_head_findings')
    const previous = evaluateOnPull({
        issueComments,
        reviewComments: [{ ...comment, original_commit_id: OTHER }],
    })
    assert.deepEqual(providers(previous), ['CodeAnt'])
})

test('a successful cubic check run with its completion summary counts as cubic', () => {
    const clean = evaluateOnPull({ checkRuns: [cubicRun()] })
    assert.deepEqual(providers(clean), ['cubic'])
    assert.equal(clean.qualifiedReviewers[0].source, 'check_run_summary')
    const withFindings = evaluateOnPull({
        checkRuns: [
            cubicRun({
                summary: 'AI review completed with 1 review. 4 issues found across 1 file.',
            }),
        ],
    })
    assert.deepEqual(providers(withFindings), [])
    assert.equal(
        withFindings.providerEvidence.cubic,
        'cubic_findings_not_corroborated_and_dispositioned',
    )
})

test('Cubic cannot supply quorum coverage across pulls sharing a commit or stale scope', () => {
    const correct = pullAssociation()
    const other = { ...correct, number: PR - 1, id: PR_ID - 1 }
    const scopes = [
        [],
        [other],
        [correct, other],
        [{ ...correct, id: PR_ID - 1 }],
        [{ ...correct, base: { ...correct.base, ref: 'release' } }],
        [{ ...correct, base: { ...correct.base, sha: OTHER } }],
        [{ ...correct, base: { ...correct.base, repo: { id: REPO_ID - 1 } } }],
        [{ ...correct, head: { ...correct.head, ref: 'different-source' } }],
        [{ ...correct, head: { ...correct.head, repo: { id: REPO_ID - 1 } } }],
        [{ ...correct, head: { ...correct.head, sha: OTHER } }],
    ]
    for (const pulls of scopes) {
        const result = evaluateOnPull({
            reviews: [copilotReview()],
            checkRuns: [cubicRun({ pulls })],
        })
        assert.deepEqual(providers(result), ['Copilot'])
        const alone = evaluateOnPull({ checkRuns: [cubicRun({ pulls })] })
        assert.deepEqual(providers(alone), [])
        assert.equal(alone.satisfied, false)
    }
    const wrongUrl = cubicRun({ url: 'https://www.cubic.dev/pr/qnbs/CannaGuide-2025/pull/42' })
    assert.deepEqual(providers(evaluateOnPull({ checkRuns: [wrongUrl] })), [])
    assert.deepEqual(
        providers(evaluateOnPull({ pullScope: undefined, checkRuns: [cubicRun()] })),
        [],
    )
    const complete = evaluateOnPull({ reviews: [copilotReview()], checkRuns: [cubicRun()] })
    assert.deepEqual(providers(complete), ['Copilot', 'cubic'])
    assert.equal(complete.satisfied, true)
})

test('a later Cubic check for another PR does not supersede this PR, but conflicting scope does', () => {
    const url = `https://www.cubic.dev/pr/qnbs/CannaGuide-2025/pull/${PR - 1}`
    const unrelated = cubicRun({
        id: 2,
        url,
        pulls: [{ ...pullAssociation(), number: PR - 1, id: PR_ID - 1 }],
        started: '2026-11-16T10:06:00Z',
        status: 'queued',
    })
    const ambiguous = { ...unrelated, pull_requests: [pullAssociation()] }
    const unbound = { ...unrelated, pull_requests: [] }
    const coverage = (latest) => evaluateOnPull({ checkRuns: [cubicRun(), latest] })
    assert.deepEqual(providers(coverage(unrelated)), ['cubic'])
    assert.equal(coverage(ambiguous).providerEvidence.cubic, 'cubic_pull_scope_not_verified')
    assert.deepEqual(providers(coverage(ambiguous)), [])
    assert.deepEqual(providers(coverage(unbound)), [])
})

test('Cubic findings need an exact-head disposition and matching original review comments', () => {
    const review = {
        ...copilotReview({ login: 'cubic-dev-ai[bot]', id: 860 }),
        submitted_at: '2026-11-16T10:03:00Z',
        body: '<!-- cubic:review-summary:start -->\n**All reported issues were addressed** across 1 file\n<!-- cubic:review-summary:end -->',
    }
    const inline = {
        id: 861,
        user: { login: 'cubic-dev-ai[bot]', type: 'Bot' },
        original_commit_id: HEAD,
        pull_request_review_id: 860,
        pull_request_url: `${API}/pulls/${PR}`,
    }
    const check = cubicRun({
        summary: 'AI review completed with 1 review. 1 issue found across 1 file.',
    })
    const qualified = (r, c) =>
        providers(evaluateOnPull({ checkRuns: [check], reviews: [r], reviewComments: [c] }))
    assert.deepEqual(qualified(review, inline), ['cubic'])
    assert.deepEqual(qualified({ ...review, body: '1 issue found' }, inline), [])
    assert.deepEqual(qualified({ ...review, state: 'DISMISSED' }, inline), [])
    assert.deepEqual(qualified(review, { ...inline, original_commit_id: OTHER }), [])
    assert.deepEqual(qualified(review, { ...inline, in_reply_to_id: 100 }), [])
    const replyReview = { ...review, id: 862, body: '', submitted_at: '2026-11-16T10:04:00Z' }
    const reply = {
        ...inline,
        id: 863,
        in_reply_to_id: inline.id,
        pull_request_review_id: replyReview.id,
    }
    const withLaterReview = (later) =>
        evaluateOnPull({
            checkRuns: [check],
            reviews: [review, later],
            reviewComments: [inline, reply],
        })
    assert.deepEqual(providers(withLaterReview(replyReview)), ['cubic'])
    assert.equal(
        withLaterReview({ ...replyReview, id: review.id, body: 'Review failed.' }).providerEvidence
            .cubic,
        'ambiguous_cubic_review_identity',
    )
    for (const later of [
        { ...replyReview, state: 'DISMISSED' },
        { ...replyReview, state: 'PENDING', submitted_at: null },
        { ...replyReview, body: 'Review failed.' },
    ]) {
        assert.deepEqual(providers(withLaterReview(later)), [])
    }
})

test('Cubic clean summaries reject same-run original findings and permit superseded findings', () => {
    const run = cubicRun()
    const review = copilotReview({ login: CUBIC, id: 860, body: '**1 issue found**' })
    const finding = {
        id: 861,
        user: { login: CUBIC, type: 'Bot' },
        original_commit_id: HEAD,
        pull_request_review_id: review.id,
        pull_request_url: `${API}/pulls/${PR}`,
    }
    const result = (review, comments) =>
        evaluateOnPull({
            checkRuns: [run],
            reviews: [review],
            reviewComments: comments,
        })
    const current = result(review, [finding])
    assert.deepEqual(providers(current), [])
    assert.equal(current.providerEvidence.cubic, 'cubic_clean_summary_contradicted_by_review')
    const superseded = { ...review, submitted_at: '2026-11-16T09:00:00Z' }
    assert.deepEqual(providers(result(superseded, [finding])), ['cubic'])
    const failed = { ...review, body: 'Review failed.' }
    assert.deepEqual(providers(result(failed, [])), [])
})

test('the historical #1022 and #996 CodeAnt runs have stale nitpick evidence', () => {
    for (const entry of [
        {
            pullNumber: 1022,
            commit: '7661360787067e1afec02d523dfa312fb68102f4',
            run_id: '15415337a033',
            started: '2026-12-12T17:44:32.097244',
            finished: '2026-12-12T17:49:43.256032',
            statusUpdated: '2026-12-12T17:49:43Z',
            updated: '2026-12-12T17:49:55Z',
            nitpicksUpdated: '2026-12-12T17:30:49Z',
            label: 'Reviewed your PR',
        },
        {
            pullNumber: 996,
            commit: '41ea23dca8882fdf2b4f5231fe5199e15603ee2d',
            run_id: 'dda74d7a7bd1',
            started: '2026-12-10T00:43:31.450925',
            finished: '2026-12-10T00:44:09.908834',
            statusUpdated: '2026-12-10T00:44:10Z',
            updated: '2026-12-10T00:44:26Z',
            nitpicksUpdated: '2026-12-09T23:02:03Z',
            label: 'Incremental review completed',
        },
    ]) {
        const { pullNumber, statusUpdated, nitpicksUpdated, ...run } = entry
        const status = codeAntStatus({
            pullNumber,
            body: `<!-- codeant-review-status:${JSON.stringify([{ ...run, done: true }])} -->`,
        })
        const [nitpicks, risk] = codeAntReports(entry)
        const result = evaluateOnPull({
            headSha: run.commit,
            recheckedHeadSha: run.commit,
            pullNumber,
            now: '2026-12-12T18:00:00Z',
            issueComments: [
                { ...status, updated_at: statusUpdated },
                { ...nitpicks, updated_at: nitpicksUpdated },
                risk,
            ],
        })
        assert.deepEqual(providers(result), [])
        assert.equal(
            result.providerEvidence.CodeAnt,
            'codeant_nitpick_or_risk_state_not_clean_for_head',
        )
        assert.equal(result.satisfied, false)
    }
})

test('the historical #1022 Cubic check cannot prove the scope of its incremental review', () => {
    const head = '7661360787067e1afec02d523dfa312fb68102f4'
    const cubic = cubicRun({
        id: 150732093353,
        commit: head,
        started: '2026-12-12T17:43:43Z',
        completed: '2026-12-12T17:44:34Z',
        summary:
            'AI review completed with 1 review. 0 issues found across 2 files (changes from recent commits).',
        url: 'https://www.cubic.dev/pr/qnbs/CannaGuide-2025/pull/1022',
        pulls: [],
    })
    const result = evaluateOnPull({
        headSha: head,
        recheckedHeadSha: head,
        pullNumber: 1022,
        pullScope: {
            ...pullScope,
            id: 5792840387,
            number: 1022,
            base: { ...pullScope.base, sha: 'a6ad2626ae6dab07b98876f1adb89fd6cb41a256' },
            head: { ...pullScope.head, ref: 'docs/current-desktop-release', sha: head },
        },
        checkRuns: [cubic],
        now: '2026-12-12T18:00:00Z',
    })
    assert.deepEqual(providers(result), [])
    assert.equal(result.providerEvidence.cubic, 'cubic_pull_scope_not_verified')
})

test('a cubic check run that is another app, another head, unfinished or without a review summary does not count', () => {
    for (const run of [
        cubicRun({ appId: 15368, slug: 'github-actions' }),
        cubicRun({ slug: 'cubic-dev-ai-clone' }),
        cubicRun({ commit: OTHER }),
        cubicRun({ status: 'in_progress', conclusion: null }),
        cubicRun({ conclusion: 'failure' }),
        cubicRun({ conclusion: 'neutral' }),
        cubicRun({ title: 'AI review skipped' }),
        cubicRun({ summary: 'AI review completed' }),
        cubicRun({ summary: 'AI review completed with 0 reviews. 0 issues found across 0 files.' }),
        cubicRun({ summary: 'AI review completed with 1 review. 0 issues found across 0 files.' }),
        cubicRun({ summary: 'review finished, nothing to report' }),
        cubicRun({ completed: null }),
    ]) {
        assert.deepEqual(evaluateOnPull({ checkRuns: [run] }).qualifiedReviewers, [])
    }
    assert.deepEqual(evaluateOnPull({}).qualifiedReviewers, [])
    assert.deepEqual(evaluateOnPull({ checkRuns: 'cubic' }).qualifiedReviewers, [])
})

test('the latest cubic run for the head decides: a newer running or failed run supersedes a finished one', () => {
    const older = cubicRun({ id: 1 })
    const running = cubicRun({
        id: 2,
        status: 'in_progress',
        conclusion: null,
        started: '2026-11-16T10:10:00Z',
        completed: null,
    })
    assert.deepEqual(evaluateOnPull({ checkRuns: [older, running] }).qualifiedReviewers, [])
    assert.deepEqual(evaluateOnPull({ checkRuns: [running, older] }).qualifiedReviewers, [])
    const newerDone = cubicRun({
        id: 3,
        started: '2026-11-16T10:20:00Z',
        completed: '2026-11-16T10:21:00Z',
    })
    assert.deepEqual(providers(evaluateOnPull({ checkRuns: [running, older, newerDone] })), [
        'cubic',
    ])
})

test('one qualified provider satisfies a high-risk pull without CodeRabbit', () => {
    const cubic = cubicRun()
    const codeAnt = codeAntStatus()
    assert.equal(evaluateOnPull({ checkRuns: [cubic] }).satisfied, true)
    const issueComments = [codeAnt, ...codeAntReports()]
    assert.equal(evaluateOnPull({ issueComments }).satisfied, true)
    const pair = evaluateOnPull({ checkRuns: [cubic], issueComments })
    assert.equal(pair.satisfied, true)
    assert.deepEqual(providers(pair).sort(), ['CodeAnt', 'cubic'])
    const copilotAndCubic = evaluateOnPull({ checkRuns: [cubic], reviews: [copilotReview()] })
    assert.equal(copilotAndCubic.satisfied, true)
    const copilotAndCodex = evaluateOnPull({
        reviews: [copilotReview()],
        issueComments: [receipt({ pullNumber: PR })],
    })
    assert.equal(copilotAndCodex.satisfied, true)
})

test('the same evidence for another head never satisfies the gate', () => {
    const result = evaluateOnPull({
        checkRuns: [cubicRun({ commit: OTHER })],
        issueComments: [codeAntStatus({ commit: OTHER })],
        reviews: [copilotReview({ commit: OTHER })],
    })
    assert.deepEqual(result.qualifiedReviewers, [])
    assert.equal(result.satisfied, false)
})

test('the runbook names Copilot, cubic and the CodeAnt status receipt with their evidence rules', () => {
    for (const phrase of [
        'copilot-pull-request-reviewer[bot]',
        'Changes recommended',
        'one-token',
        'cubic-dev-ai',
        'codeant-review-status',
        'check run',
    ]) {
        assert.ok(runbook.includes(phrase), `missing ${phrase}`)
    }
})
