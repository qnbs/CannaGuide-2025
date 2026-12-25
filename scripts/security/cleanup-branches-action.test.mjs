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

const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor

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

test('keeps a reused branch name carrying unmerged work for an open PR (#1080)', async () => {
    const { deletedRefs, failures } = await runCleanup({
        branches: [
            { name: 'main', protected: true, commit: { sha: 'base-sha-main' } },
            {
                name: 'fix/local-only-model-downloads',
                protected: false,
                commit: { sha: 'new-unmerged-sha-1077' },
            },
        ],
        comparisons: {
            'new-unmerged-sha-1077': { status: 'diverged', ahead_by: 3 },
        },
        openPrs: [
            {
                number: 1077,
                head: {
                    ref: 'fix/local-only-model-downloads',
                    sha: 'new-unmerged-sha-1077',
                    repo: { full_name: 'qnbs/CannaGuide-2025' },
                },
            },
        ],
        closedPrs: [
            {
                number: 820,
                merged_at: '2026-11-10T12:00:00Z',
                head: {
                    ref: 'fix/local-only-model-downloads',
                    sha: 'old-merged-sha-820',
                    repo: { full_name: 'qnbs/CannaGuide-2025' },
                },
            },
        ],
    })

    assert.deepEqual(failures, [])
    assert.deepEqual(deletedRefs, [])
})

test('keeps a reused branch name with unmerged work even before an open PR exists (#1080)', async () => {
    const { deletedRefs, failures } = await runCleanup({
        branches: [
            { name: 'main', protected: true, commit: { sha: 'base-sha-main' } },
            {
                name: 'feat/reused-name',
                protected: false,
                commit: { sha: 'new-unmerged-tip' },
            },
        ],
        comparisons: {
            'new-unmerged-tip': { status: 'ahead', ahead_by: 2 },
        },
        openPrs: [],
        closedPrs: [
            {
                number: 901,
                merged_at: '2026-12-01T10:00:00Z',
                head: {
                    ref: 'feat/reused-name',
                    sha: 'old-merged-tip',
                    repo: { full_name: 'qnbs/CannaGuide-2025' },
                },
            },
        ],
    })

    assert.deepEqual(failures, [])
    assert.deepEqual(deletedRefs, [])
})

test('keeps an open PR head branch even when it has no commits ahead of main', async () => {
    const { deletedRefs, failures } = await runCleanup({
        branches: [
            { name: 'main', protected: true, commit: { sha: 'base-sha-main' } },
            {
                name: 'feat/fresh-pr-branch',
                protected: false,
                commit: { sha: 'base-sha-main' },
            },
        ],
        comparisons: {
            'base-sha-main': { status: 'identical', ahead_by: 0 },
        },
        openPrs: [
            {
                number: 1090,
                head: {
                    ref: 'feat/fresh-pr-branch',
                    sha: 'base-sha-main',
                    repo: { full_name: 'qnbs/CannaGuide-2025' },
                },
            },
        ],
        closedPrs: [],
    })

    assert.deepEqual(failures, [])
    assert.deepEqual(deletedRefs, [])
})

test('deletes a merged PR branch when its tip matches the merged PR head and no PR is open', async () => {
    const { deletedRefs, failures } = await runCleanup({
        branches: [
            { name: 'main', protected: true, commit: { sha: 'base-sha-main' } },
            {
                name: 'feat/squash-merged-branch',
                protected: false,
                commit: { sha: 'merged-head-sha' },
            },
            {
                name: 'feat/fully-merged-ancestor',
                protected: false,
                commit: { sha: 'ancestor-sha' },
            },
        ],
        comparisons: {
            'merged-head-sha': { status: 'diverged', ahead_by: 1 },
            'ancestor-sha': { status: 'behind', ahead_by: 0 },
        },
        openPrs: [
            {
                number: 1091,
                head: {
                    ref: 'feat/squash-merged-branch',
                    sha: 'fork-sha',
                    repo: { full_name: 'other-user/CannaGuide-2025' },
                },
            },
        ],
        closedPrs: [
            {
                number: 850,
                merged_at: '2026-12-05T10:00:00Z',
                head: {
                    ref: 'feat/squash-merged-branch',
                    sha: 'merged-head-sha',
                    repo: { full_name: 'qnbs/CannaGuide-2025' },
                },
            },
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
            { name: 'main', protected: true, commit: { sha: 'base-sha-main' } },
            {
                name: 'feat/reused-with-new-work',
                protected: false,
                commit: { sha: 'new-work-sha' },
            },
            {
                name: 'feat/stale-merged',
                protected: false,
                commit: { sha: 'stale-sha' },
            },
        ],
        comparisons: {
            'new-work-sha': { status: 'ahead', ahead_by: 1 },
            'stale-sha': { status: 'diverged', ahead_by: 2 },
        },
        closedPrs: [
            {
                number: 700,
                merged_at: '2026-11-01T00:00:00Z',
                head: {
                    ref: 'feat/reused-with-new-work',
                    sha: 'old-merged-sha',
                    repo: { full_name: 'qnbs/CannaGuide-2025' },
                },
            },
            {
                number: 701,
                merged_at: '2026-11-02T00:00:00Z',
                head: {
                    ref: 'feat/stale-merged',
                    sha: 'stale-sha',
                    repo: { full_name: 'qnbs/CannaGuide-2025' },
                },
            },
        ],
    })

    assert.deepEqual(failures, [])
    assert.deepEqual(deletedRefs, [])
    assert.ok(infos.includes('candidate: feat/stale-merged'))
    assert.ok(!infos.includes('candidate: feat/reused-with-new-work'))
})

test('keeps a branch that is the base of an open stacked PR', async () => {
    const { deletedRefs, failures } = await runCleanup({
        branches: [
            { name: 'main', protected: true, commit: { sha: 'base-sha-main' } },
            {
                name: 'feat/part-1',
                protected: false,
                commit: { sha: 'part-1-sha' },
            },
            {
                name: 'feat/part-2',
                protected: false,
                commit: { sha: 'part-2-sha' },
            },
        ],
        comparisons: {
            'part-1-sha': { status: 'behind', ahead_by: 0 },
            'part-2-sha': { status: 'ahead', ahead_by: 2 },
        },
        openPrs: [
            {
                number: 1092,
                head: {
                    ref: 'feat/part-2',
                    sha: 'part-2-sha',
                    repo: { full_name: 'qnbs/CannaGuide-2025' },
                },
                base: {
                    ref: 'feat/part-1',
                    sha: 'part-1-sha',
                    repo: { full_name: 'qnbs/CannaGuide-2025' },
                },
            },
        ],
        closedPrs: [
            {
                number: 1087,
                merged_at: '2026-12-25T00:00:00Z',
                head: {
                    ref: 'feat/part-1',
                    sha: 'part-1-sha',
                    repo: { full_name: 'qnbs/CannaGuide-2025' },
                },
            },
        ],
    })

    assert.deepEqual(failures, [])
    assert.deepEqual(deletedRefs, [])
})
