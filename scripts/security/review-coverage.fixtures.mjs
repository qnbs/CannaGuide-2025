export const HEAD = 'a'.repeat(40)

export function review(
    login,
    state = 'COMMENTED',
    commit = HEAD,
    { submitted = '2026-11-16T10:00:00Z', pullNumber = 857 } = {},
) {
    return {
        id: 100,
        pull_request_url: `https://api.github.com/repos/qnbs/CannaGuide-2025/pulls/${pullNumber}`,
        user: { login, type: 'Bot' },
        state,
        body: 'Reviewed.',
        commit_id: commit,
        submitted_at: submitted,
    }
}

export function receipt({
    login = 'chatgpt-codex-connector[bot]',
    type = 'Bot',
    commit = HEAD,
    status = 'completed',
    hasAnyFindings = false,
    hasUnresolvedFindings = false,
    createdAt = '2026-11-16T10:00:00Z',
    pullNumber = 857,
} = {}) {
    const state = {
        code_review: {
            commit_sha: commit,
            has_any_findings: hasAnyFindings,
            has_unresolved_findings: hasUnresolvedFindings,
            status,
        },
    }
    return {
        id: 200,
        issue_url: `https://api.github.com/repos/qnbs/CannaGuide-2025/issues/${pullNumber}`,
        user: { login, type },
        created_at: createdAt,
        body: `<!-- codex-pull-request-review-summary -->\n<!-- codex-review-state:v1 ${JSON.stringify(state)} -->`,
    }
}
