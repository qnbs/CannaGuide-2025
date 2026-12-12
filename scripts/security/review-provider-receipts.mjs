export const API_ROOT = 'https://api.github.com/repos/qnbs/CannaGuide-2025'

export function isPlainObject(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value)
}

export function timestamp(value) {
    const parsed = Date.parse(value ?? '')
    return Number.isFinite(parsed) ? parsed : null
}

export function compareLatest(a, b, dateField) {
    const timeA = timestamp(a[dateField]) ?? timestamp(a.created_at) ?? 0
    const timeB = timestamp(b[dateField]) ?? timestamp(b.created_at) ?? 0
    if (timeA !== timeB) return timeA - timeB
    return Number(a.id ?? 0) - Number(b.id ?? 0)
}

export function isReviewBot(user, login) {
    return user?.login === login && user?.type === 'Bot'
}

export const COPILOT_LOGIN = 'copilot-pull-request-reviewer[bot]'
const COPILOT_OVERVIEW = '<!-- ccr-overview-v2 -->'
const COPILOT_UNAVAILABLE =
    /was(?:n't| not) able to review|unable to review|could not review|encountered an error|review skipped/i

export function copilotReviewed(review) {
    const body = review.body
    return (
        typeof body === 'string' &&
        body.trimStart().startsWith(COPILOT_OVERVIEW) &&
        body.split(COPILOT_OVERVIEW).length === 2 &&
        /^(?:### [^\r\n]*(?:Approval recommended|Changes requested)|\*\*What changed in this PR\*\*)[ \t]*\r?\n\r?\n[^\s<#*]/im.test(
            body,
        ) &&
        !COPILOT_UNAVAILABLE.test(body)
    )
}

export const CODEANT_LOGIN = 'codeant-ai[bot]'
const CODEANT_MARKER = '<!-- codeant-review-status:'
const CODEANT_STATUS = /<!-- codeant-review-status:(\[[^\r\n]*\]) -->/
const CODEANT_LABELS = new Map([
    ['Reviewed your PR', 'full'],
    ['Incremental review completed', 'incremental'],
])

function codeAntTime(value) {
    if (
        typeof value !== 'string' ||
        !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?Z?$/.test(value)
    ) {
        return null
    }
    const parsed = timestamp(value.endsWith('Z') ? value : `${value}Z`)
    return parsed !== null && new Date(parsed).toISOString().slice(0, 19) === value.slice(0, 19)
        ? parsed
        : null
}

function latestComment(comments, marker) {
    return comments
        .filter(({ body }) => body.includes(marker))
        .sort((a, b) => compareLatest(a, b, 'updated_at'))
        .at(-1)
}

function codeAntRuns(body) {
    if (typeof body !== 'string' || body.split(CODEANT_MARKER).length !== 2) return []
    try {
        const runs = JSON.parse(CODEANT_STATUS.exec(body)?.[1] ?? '')
        return Array.isArray(runs) ? runs : []
    } catch {
        return []
    }
}

function latestCodeAntRun(runs, headSha) {
    const relevant = runs.filter((run) => run?.commit === headSha)
    if (!relevant.every(validCodeAntRunIdentity)) return null
    if (new Set(relevant.map((run) => run.run_id)).size !== relevant.length) return null
    const ordered = relevant.sort((a, b) => codeAntTime(a.started) - codeAntTime(b.started))
    const latest = ordered.at(-1)
    const previous = ordered.at(-2)
    return previous && codeAntTime(previous.started) === codeAntTime(latest.started) ? null : latest
}

function validCodeAntRunIdentity(run) {
    if (typeof run.run_id !== 'string') return false
    return /^[0-9a-f]{12}$/.test(run.run_id) && codeAntTime(run.started) !== null
}

function codeAntNitpicksAreClear(comment) {
    const body = comment?.body ?? ''
    return (
        /^_No threshold-suppressed suggestions found in the latest review\._$/m.test(body) &&
        !/^#{3,}\s+\d+\./m.test(body)
    )
}

function codeAntRiskMatchesHead(risk, headSha) {
    const assessed = risk?.body.match(/^\*\*Assessed commit:\*\* `([0-9a-f]{12}|[0-9a-f]{40})`$/gm)
    return (
        assessed?.length === 1 &&
        headSha.startsWith(assessed[0].split('`')[1]) &&
        /\bLow Risk\b/.test(risk.body)
    )
}

function updatedAfterCompletion(comment, finished, now) {
    const updated = timestamp(comment?.updated_at)
    return updated !== null && updated >= Math.floor(finished / 1000) * 1000 && updated <= now
}

function codeAntReportsAreClean(comments, headSha, finished, now) {
    const nitpicks = latestComment(comments, 'CodeAnt Nitpicks')
    const risk = latestComment(comments, 'CodeAnt PR Risk')
    return (
        codeAntNitpicksAreClear(nitpicks) &&
        codeAntRiskMatchesHead(risk, headSha) &&
        updatedAfterCompletion(risk, finished, now)
    )
}

function finishedCodeAntRun(run, now) {
    if (run.done !== true) return null
    const coverage = CODEANT_LABELS.get(run.label)
    if (!coverage) return null
    const finished = codeAntTime(run.finished)
    if (finished === null || finished < codeAntTime(run.started)) return null
    return finished <= now ? { coverage, finished } : null
}

function isCodeAntFinding(comment, { headSha, pullNumber }) {
    if (!isReviewBot(comment?.user, CODEANT_LOGIN)) return false
    if (comment.pull_request_url !== `${API_ROOT}/pulls/${pullNumber}`) return false
    return comment.original_commit_id === headSha && comment.in_reply_to_id == null
}

function codeAntIssueComments(issueComments, pullNumber) {
    const issueUrl = `${API_ROOT}/issues/${pullNumber}`
    return issueComments.filter((comment) => {
        if (!isReviewBot(comment?.user, CODEANT_LOGIN)) return false
        return comment.issue_url === issueUrl && typeof comment.body === 'string'
    })
}

export function codeAntEvidence({ issueComments, reviewComments }, { headSha, pullNumber, now }) {
    const comments = codeAntIssueComments(issueComments, pullNumber)
    const status = latestComment(comments, CODEANT_MARKER)
    const run = latestCodeAntRun(codeAntRuns(status?.body), headSha)
    if (!run) return { reason: 'missing_or_ambiguous_codeant_head_run' }
    const completed = finishedCodeAntRun(run, now)
    if (!completed) return { reason: 'latest_codeant_run_not_successfully_completed' }
    const { coverage, finished } = completed
    if (!updatedAfterCompletion(status, finished, now)) {
        return { reason: 'codeant_status_time_does_not_match_run' }
    }
    if (!codeAntReportsAreClean(comments, headSha, finished, now)) {
        return { reason: 'codeant_nitpick_or_risk_state_not_clean_for_head' }
    }
    if (reviewComments.some((comment) => isCodeAntFinding(comment, { headSha, pullNumber }))) {
        return { reason: 'codeant_clean_pass_has_exact_head_findings' }
    }
    return {
        receipt: {
            provider: 'CodeAnt',
            login: CODEANT_LOGIN,
            commitSha: headSha,
            createdAt: new Date(finished).toISOString(),
            runId: run.run_id,
            coverage,
            source: 'codeant_review_status',
        },
    }
}

export const CUBIC_APP_ID = 1082092
const CUBIC_APP_SLUG = 'cubic-dev-ai'
const CUBIC_LOGIN = 'cubic-dev-ai[bot]'
const CUBIC_SUMMARY =
    /^AI review completed with (\d+) reviews?\. (\d+) issues? found across (\d+) files?( \(changes from recent commits\))?\.$/
const CUBIC_DISPOSITION =
    /<!-- cubic:review-summary:start -->\r?\n\*\*All reported issues were addressed\*\* across [1-9]\d* files?(?: \(changes from recent commits\))?\r?\n<!-- cubic:review-summary:end -->/

function latestCubicReview(reviews, headSha, pullNumber) {
    return reviews
        .filter(
            (review) =>
                isReviewBot(review?.user, CUBIC_LOGIN) &&
                review.pull_request_url === `${API_ROOT}/pulls/${pullNumber}` &&
                review.commit_id === headSha,
        )
        .sort((a, b) => compareLatest(a, b, 'submitted_at'))
        .at(-1)
}

function cubicFindingsAddressed({ latest, comments, run, issueCount, pullNumber }) {
    if (latest?.state !== 'COMMENTED') return false
    if ((timestamp(latest.submitted_at) ?? -1) < timestamp(run.started_at)) return false
    if (!CUBIC_DISPOSITION.test(latest.body ?? '')) return false
    const scope = { pullNumber, reviewId: latest.id, headSha: run.head_sha }
    const corroborated = comments.filter((comment) => isCubicFinding(comment, scope))
    return new Set(corroborated.map(({ id }) => id)).size >= issueCount
}

function isCubicFinding(comment, { pullNumber, reviewId, headSha }) {
    if (!isReviewBot(comment?.user, CUBIC_LOGIN)) return false
    if (comment.pull_request_url !== `${API_ROOT}/pulls/${pullNumber}`) return false
    if (comment.pull_request_review_id !== reviewId) return false
    if (comment.original_commit_id !== headSha || comment.in_reply_to_id != null) return false
    return Number.isSafeInteger(comment.id)
}

function validCubicCheckIdentity(run) {
    if (!Number.isSafeInteger(run.id) || run.id < 1) return false
    return timestamp(run.started_at) !== null
}

function latestCubicCheck(checkRuns, headSha) {
    const runs = checkRuns.filter(
        (run) =>
            run?.app?.id === CUBIC_APP_ID &&
            run.app.slug === CUBIC_APP_SLUG &&
            run.head_sha === headSha,
    )
    if (runs.length === 0) return { reason: 'no_trusted_cubic_check_on_head' }
    if (!runs.every(validCubicCheckIdentity)) {
        return { reason: 'cubic_run_identity_or_start_missing' }
    }
    if (new Set(runs.map(({ id }) => id)).size !== runs.length) {
        return { reason: 'ambiguous_cubic_run_identity' }
    }
    return { run: runs.sort((a, b) => compareLatest(a, b, 'started_at')).at(-1) }
}

function cubicCheckCompleted(run, now) {
    const completed = timestamp(run.completed_at)
    return (
        run.status === 'completed' &&
        run.conclusion === 'success' &&
        run.output?.title === 'AI review completed' &&
        completed !== null &&
        completed >= timestamp(run.started_at) &&
        completed <= now
    )
}

function cubicReviewCounts(summaryText) {
    if (typeof summaryText !== 'string') return null
    const summary = CUBIC_SUMMARY.exec(summaryText)
    if (!summary) return null
    const counts = summary.slice(1, 4).map(Number)
    const [reviewCount, issueCount, fileCount] = counts
    if (!counts.every(Number.isSafeInteger) || reviewCount < 1 || fileCount < 1) return null
    return { reviewCount, issueCount, fileCount, coverage: summary[4] ? 'incremental' : 'reported' }
}

export function cubicEvidence(
    { checkRuns, reviews, reviewComments },
    { headSha, pullNumber, now },
) {
    const { run, reason } = latestCubicCheck(checkRuns, headSha)
    if (!run) return { reason }
    if (!cubicCheckCompleted(run, now)) {
        return { reason: 'latest_cubic_run_not_successfully_completed' }
    }

    const counts = cubicReviewCounts(run.output.summary)
    if (!counts) return { reason: 'cubic_summary_does_not_confirm_reviewed_files' }
    const { issueCount } = counts
    const review = latestCubicReview(reviews, headSha, pullNumber)
    if (review?.state === 'DISMISSED') return { reason: 'dismissed_cubic_review' }
    if (
        issueCount > 0 &&
        !cubicFindingsAddressed({
            latest: review,
            comments: reviewComments,
            run,
            issueCount,
            pullNumber,
        })
    ) {
        return { reason: 'cubic_findings_not_corroborated_and_dispositioned' }
    }
    return {
        receipt: {
            provider: 'cubic',
            login: CUBIC_LOGIN,
            commitSha: headSha,
            createdAt: run.completed_at,
            runId: run.id,
            ...counts,
            source: 'check_run_summary',
        },
    }
}
