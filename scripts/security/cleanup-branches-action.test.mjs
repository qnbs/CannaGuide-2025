import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

import { parse } from 'yaml'

const ACTION_PATH = resolve(
    dirname(fileURLToPath(import.meta.url)),
    '../../.github/actions/cleanup-branches/action.yml',
)

const REPO = 'qnbs/CannaGuide-2025'
const MAIN_BRANCH = { name: 'main', protected: true, commit: { sha: 'base-sha-main' } }
const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor

const branch = (name, sha) => ({ name, protected: false, commit: { sha } })
const prBase = (opts) =>
    opts.baseRef
        ? { base: { ref: opts.baseRef, sha: opts.baseSha, repo: { full_name: REPO } } }
        : {}

const pr = (number, ref, sha, opts = {}) => ({
    number,
    ...(opts.mergedAt ? { merged_at: opts.mergedAt } : {}),
    head: { ref, sha, repo: { full_name: opts.repo ?? REPO } },
    ...prBase(opts),
})

function loadCleanupScript() {
    const action = parse(readFileSync(ACTION_PATH, 'utf8'))
    const step = (action.runs?.steps ?? []).find((item) => item.with?.script)
    assert.ok(step?.with?.script, 'cleanup-branches action must define a github-script step')
    return new AsyncFunction('github', 'context', 'core', 'process', step.with.script)
}

const DEFAULT_OPTIONS = {
    baseSha: 'base-sha-main',
    branches: [],
    comparisons: {},
    openPrs: [],
    closedPrs: [],
    dryRun: false,
    includeMerged: true,
}

function createMockGithub(cfg, deletedRefs) {
    return {
        paginate: (method, params) => method(params),
        rest: {
            git: {
                getRef: () => Promise.resolve({ data: { object: { sha: cfg.baseSha } } }),
                deleteRef: ({ ref }) => {
                    deletedRefs.push(ref)
                    return Promise.resolve()
                },
            },
            repos: {
                listBranches: () => Promise.resolve(cfg.branches),
                compareCommitsWithBasehead: ({ basehead }) => {
                    const tipSha = basehead.split('...')[1]
                    const result = cfg.comparisons[tipSha] ?? { status: 'ahead', ahead_by: 1 }
                    return Promise.resolve({ data: result })
                },
            },
            pulls: {
                list: ({ state }) =>
                    Promise.resolve(state === 'open' ? cfg.openPrs : cfg.closedPrs),
            },
        },
    }
}

async function runCleanup(options) {
    const cfg = { ...DEFAULT_OPTIONS, ...options }
    const deletedRefs = []
    const infos = []
    const warnings = []
    const failures = []
    const github = createMockGithub(cfg, deletedRefs)
    const context = { repo: { owner: 'qnbs', repo: 'CannaGuide-2025' } }
    const core = {
        info: (msg) => infos.push(msg),
        notice: (msg) => infos.push(msg),
        warning: (msg) => warnings.push(msg),
        setFailed: (msg) => failures.push(msg),
    }
    const env = {
        BASE_BRANCH: 'main',
        DRY_RUN: String(cfg.dryRun),
        INCLUDE_MERGED: String(cfg.includeMerged),
    }

    const script = loadCleanupScript()
    await script(github, context, core, { env })
    return { deletedRefs, infos, warnings, failures }
}

const PRESERVED_SCENARIOS = [
    {
        name: 'reused branch name with unmerged work for an open PR (#1080)',
        input: {
            branches: [MAIN_BRANCH, branch('fix/local-only-model-downloads', 'new-sha-1077')],
            comparisons: { 'new-sha-1077': { status: 'diverged', ahead_by: 3 } },
            openPrs: [pr(1077, 'fix/local-only-model-downloads', 'new-sha-1077')],
            closedPrs: [
                pr(820, 'fix/local-only-model-downloads', 'old-sha-820', {
                    mergedAt: '2026-11-10T12:00:00Z',
                }),
            ],
        },
    },
    {
        name: 'reused branch name with unmerged work before an open PR exists (#1080)',
        input: {
            branches: [MAIN_BRANCH, branch('feat/reused-name', 'new-unmerged-tip')],
            comparisons: { 'new-unmerged-tip': { status: 'ahead', ahead_by: 2 } },
            closedPrs: [
                pr(901, 'feat/reused-name', 'old-merged-tip', {
                    mergedAt: '2026-12-01T10:00:00Z',
                }),
            ],
        },
    },
    {
        name: 'open PR head branch with zero commits ahead of main',
        input: {
            branches: [MAIN_BRANCH, branch('feat/fresh-pr-branch', 'base-sha-main')],
            comparisons: { 'base-sha-main': { status: 'identical', ahead_by: 0 } },
            openPrs: [pr(1090, 'feat/fresh-pr-branch', 'base-sha-main')],
        },
    },
    {
        name: 'base branch of an open stacked PR',
        input: {
            branches: [
                MAIN_BRANCH,
                branch('feat/part-1', 'part-1-sha'),
                branch('feat/part-2', 'part-2-sha'),
            ],
            comparisons: {
                'part-1-sha': { status: 'behind', ahead_by: 0 },
                'part-2-sha': { status: 'ahead', ahead_by: 2 },
            },
            openPrs: [
                pr(1092, 'feat/part-2', 'part-2-sha', {
                    baseRef: 'feat/part-1',
                    baseSha: 'part-1-sha',
                }),
            ],
            closedPrs: [
                pr(1087, 'feat/part-1', 'part-1-sha', { mergedAt: '2026-12-25T00:00:00Z' }),
            ],
        },
    },
]

for (const scenario of PRESERVED_SCENARIOS) {
    test(`keeps ${scenario.name}`, async () => {
        const { deletedRefs, failures } = await runCleanup(scenario.input)
        assert.deepEqual(failures, [])
        assert.deepEqual(deletedRefs, [])
    })
}

test('deletes a merged PR branch when its tip matches the merged PR head and no PR is open', async () => {
    const { deletedRefs, failures } = await runCleanup({
        branches: [
            MAIN_BRANCH,
            branch('feat/squash-merged-branch', 'merged-head-sha'),
            branch('feat/fully-merged-ancestor', 'ancestor-sha'),
        ],
        comparisons: {
            'merged-head-sha': { status: 'diverged', ahead_by: 1 },
            'ancestor-sha': { status: 'behind', ahead_by: 0 },
        },
        openPrs: [
            pr(1091, 'feat/squash-merged-branch', 'fork-sha', {
                repo: 'other-user/CannaGuide-2025',
            }),
        ],
        closedPrs: [
            pr(850, 'feat/squash-merged-branch', 'merged-head-sha', {
                mergedAt: '2026-12-05T10:00:00Z',
            }),
        ],
    })

    assert.deepEqual(failures, [])
    assert.deepEqual(deletedRefs, [
        'heads/feat/fully-merged-ancestor',
        'heads/feat/squash-merged-branch',
    ])
})

test('dry_run reports only genuine candidates and deletes nothing', async () => {
    const { deletedRefs, infos, failures } = await runCleanup({
        dryRun: true,
        branches: [
            MAIN_BRANCH,
            branch('feat/reused-with-new-work', 'new-work-sha'),
            branch('feat/stale-merged', 'stale-sha'),
        ],
        comparisons: {
            'new-work-sha': { status: 'ahead', ahead_by: 1 },
            'stale-sha': { status: 'diverged', ahead_by: 2 },
        },
        closedPrs: [
            pr(700, 'feat/reused-with-new-work', 'old-merged-sha', {
                mergedAt: '2026-11-01T00:00:00Z',
            }),
            pr(701, 'feat/stale-merged', 'stale-sha', {
                mergedAt: '2026-11-02T00:00:00Z',
            }),
        ],
    })

    assert.deepEqual(failures, [])
    assert.deepEqual(deletedRefs, [])
    assert.ok(infos.includes('candidate: feat/stale-merged'))
    assert.ok(!infos.includes('candidate: feat/reused-with-new-work'))
})
