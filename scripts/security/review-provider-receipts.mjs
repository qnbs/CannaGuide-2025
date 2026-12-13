import {
    API_ROOT,
    cubicCheckMatchesPull,
    cubicCheckTargetsAnotherPull,
    isReviewBot,
    isThreadReplyOnly,
    matches,
    positiveId,
} from './review-evidence-identity.mjs'

export function isPlainObject(value) {
    return Object.prototype.toString.call(value) === '[object Object]'
}

export function timestamp(value) {
    const parsed = Date.parse(value)
    return Number.isFinite(parsed) ? parsed : null
}

function evidenceTime(record, dateField) {
    return timestamp(record[dateField]) ?? timestamp(record.created_at) ?? 0
}

export function compareLatest(a, b, dateField) {
    const timeDifference = evidenceTime(a, dateField) - evidenceTime(b, dateField)
    return timeDifference || Number(a.id ?? 0) - Number(b.id ?? 0)
}

function originalFindings(comments, { headSha, pullNumber }, login) {
    const origin = {
        pull_request_url: `${API_ROOT}/pulls/${pullNumber}`,
        original_commit_id: headSha,
    }
    return comments.filter(
        (comment) =>
            isReviewBot(comment?.user, login) &&
            matches(comment, origin) &&
            comment.in_reply_to_id == null,
    )
}

export const COPILOT_LOGIN = 'copilot-pull-request-reviewer[bot]'
const COPILOT_OVERVIEW = '<!-- ccr-overview-v2 -->'
const COPILOT_UNAVAILABLE =
    /was(?:n't| not) able to review|unable to review|could not review|encountered an error|review skipped|trial has ended/i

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
const CODEANT_TIME = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2})(?:\.(\d{1,6}))?Z?$/
const RISK_HEADING =
    /^\*\*(?:(?:🟢&nbsp; )?Low|(?:🟡&nbsp; )?Medium|(?:🔴&nbsp; )?High) Risk\*\*\r?$/gmu
const RISK_LABEL = /\b(Low|Medium|High) Risk\b/gi
const ASSESSED_COMMIT = /^\*\*Assessed commit:\*\* `([0-9a-f]{12}|[0-9a-f]{40})`\r?$/gm
const CODEANT_LABELS = new Map([
    ['Reviewed your PR', 'full'],
    ['Incremental review completed', 'incremental'],
])

function codeAntTime(value) {
    if (typeof value !== 'string') return NaN
    const match = CODEANT_TIME.exec(value)
    if (!match) return NaN
    const [, seconds, fraction = ''] = match
    const millis = Date.parse(`${seconds}Z`)
    if (!Number.isFinite(millis) || !new Date(millis).toISOString().startsWith(seconds)) return NaN
    return millis + Number(`0.${fraction}`) * 1000
}

function codeAntRuns(body = '') {
    if (body.split(CODEANT_MARKER).length !== 2) return []
    const match = CODEANT_STATUS.exec(body)
    if (!match) return []
    try {
        return JSON.parse(match[1])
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
    return /^[0-9a-f]{12}$/.test(run.run_id) && Number.isFinite(codeAntTime(run.started))
}

function codeAntNitpicksAreClear(body) {
    return (
        /^_No threshold-suppressed suggestions found in the latest review\._$/m.test(body) &&
        !/^#{3,}\s+\d+\./m.test(body)
    )
}

function codeAntRiskMatchesHead(body, headSha) {
    const headings = [...body.matchAll(RISK_HEADING)]
    const levels = new Set(
        Array.from(body.matchAll(RISK_LABEL), ([, level]) => level.toLowerCase()),
    )
    const assessed = [...body.matchAll(ASSESSED_COMMIT)]
    return (
        headings.length === 1 &&
        levels.size === 1 &&
        assessed.length === 1 &&
        headSha.startsWith(assessed[0][1])
    )
}

function updatedDuringWindow({ updated_at }, finished, now) {
    const updated = Date.parse(updated_at)
    return updated >= finished && updated <= now
}

function finishedCodeAntRun(run, now) {
    if (run.done !== true) return null
    const coverage = CODEANT_LABELS.get(run.label)
    if (!coverage) return null
    const finished = codeAntTime(run.finished)
    if (finished < codeAntTime(run.started)) return null
    return finished <= now ? { coverage, finished } : null
}

function codeAntIssueComments(issueComments, pullNumber) {
    const issueUrl = `${API_ROOT}/issues/${pullNumber}`
    const ordered = issueComments
        .filter(
            (comment) =>
                isReviewBot(comment?.user, CODEANT_LOGIN) && comment.issue_url === issueUrl,
        )
        .filter((comment) => typeof comment.body === 'string')
        .sort((a, b) => compareLatest(a, b, 'updated_at'))
    return {
        status: ordered.findLast(({ body }) => body.includes(CODEANT_MARKER)),
        nitpicks: ordered.findLast(({ body }) => body.includes('CodeAnt Nitpicks')),
        risk: ordered.findLast(({ body }) => body.includes('CodeAnt PR Risk')),
    }
}

export function codeAntEvidence({ issueComments, reviewComments }, scope) {
    const { headSha, pullNumber, now } = scope
    const { status, nitpicks, risk } = codeAntIssueComments(issueComments, pullNumber)
    const run = latestCodeAntRun(codeAntRuns(status?.body), headSha)
    if (!run) return { reason: 'missing_or_ambiguous_codeant_head_run' }
    const completed = finishedCodeAntRun(run, now)
    if (!completed) return { reason: 'latest_codeant_run_not_successfully_completed' }
    const { coverage, finished } = completed
    // The marker names this exact run and its fractional completion time. GitHub's
    // status-comment metadata is only precise to the second.
    const finishedSecond = Math.floor(finished / 1000) * 1000
    if (!updatedDuringWindow(status, finishedSecond, now)) {
        return { reason: 'codeant_status_time_does_not_match_run' }
    }
    if (!codeAntReportsMatch({ nitpicks, risk }, { headSha, finished, now })) {
        return { reason: 'codeant_nitpick_or_risk_state_not_clean_for_head' }
    }
    if (originalFindings(reviewComments, scope, CODEANT_LOGIN).length > 0) {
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

function codeAntReportsMatch({ nitpicks, risk }, { headSha, finished, now }) {
    if (!nitpicks || !risk) return false
    if (![nitpicks, risk].every((report) => updatedDuringWindow(report, finished, now)))
        return false
    return codeAntNitpicksAreClear(nitpicks.body) && codeAntRiskMatchesHead(risk.body, headSha)
}

export const CUBIC_APP_ID = 1082092
const CUBIC_APP_SLUG = 'cubic-dev-ai'
const CUBIC_LOGIN = 'cubic-dev-ai[bot]'
const CUBIC_SUMMARY =
    /^AI review completed with ([1-9]\d*) reviews?\. (\d+) issues? found across ([1-9]\d*) files?( \(changes from recent commits\))?\.$/
const CUBIC_DISPOSITION =
    /<!-- cubic:review-summary:start -->\r?\n\*\*All reported issues were addressed\*\* across [1-9]\d* files?(?: \(changes from recent commits\))?\r?\n<!-- cubic:review-summary:end -->/

function cubicReviews({ reviews, reviewComments }, { headSha, pullNumber }) {
    const origin = { pull_request_url: `${API_ROOT}/pulls/${pullNumber}`, commit_id: headSha }
    return reviews
        .filter((review) => isReviewBot(review?.user, CUBIC_LOGIN) && matches(review, origin))
        .filter((review) => !isThreadReplyOnly(review, reviewComments, true))
        .sort((a, b) => a.id - b.id)
}

function cubicFindingsAddressed({ latest, comments, run, issueCount, pullNumber }) {
    if (latest?.state !== 'COMMENTED') return false
    if (!(Date.parse(latest.submitted_at) >= Date.parse(run.started_at))) return false
    if (!CUBIC_DISPOSITION.test(latest.body ?? '')) return false
    const scope = { pullNumber, reviewId: latest.id, headSha: run.head_sha }
    const ids = originalFindings(comments, scope, CUBIC_LOGIN)
        .filter((comment) => comment.pull_request_review_id === scope.reviewId)
        .map(({ id }) => id)
        .filter(Number.isSafeInteger)
    return new Set(ids).size >= issueCount
}

function validCubicCheckIdentity(run) {
    return positiveId(run.id) && timestamp(run.started_at) !== null
}

function latestCubicCheck(checkRuns, { headSha, pullNumber }) {
    const app = { id: CUBIC_APP_ID, slug: CUBIC_APP_SLUG }
    const runs = checkRuns
        .filter((run) => matches(run?.app, app) && run.head_sha === headSha)
        .filter((run) => !cubicCheckTargetsAnotherPull(run, pullNumber))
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
    const completed = Date.parse(run.completed_at)
    return (
        matches(run, { status: 'completed', conclusion: 'success' }) &&
        matches(run.output, { title: 'AI review completed' }) &&
        completed >= Date.parse(run.started_at) &&
        completed <= now
    )
}

function cubicReviewCounts(summaryText) {
    if (typeof summaryText !== 'string') return null
    const summary = CUBIC_SUMMARY.exec(summaryText)
    if (!summary) return null
    const counts = summary.slice(1, 4).map(Number)
    const [reviewCount, issueCount, fileCount] = counts
    if (!counts.every(Number.isSafeInteger)) return null
    return { reviewCount, issueCount, fileCount, coverage: summary[4] ? 'incremental' : 'reported' }
}

const CUBIC_REVIEW_REJECTIONS = new Map([
    ['DISMISSED', 'dismissed_cubic_review'],
    ['PENDING', 'pending_cubic_review'],
])

function cubicReviewRejection(evidence, scope, run, issueCount) {
    const reviews = cubicReviews(evidence, scope)
    const ids = reviews.map(({ id }) => id)
    if (!ids.every(positiveId) || new Set(ids).size !== reviews.length) {
        return 'ambiguous_cubic_review_identity'
    }
    const latest = reviews.at(-1)
    const rejection = CUBIC_REVIEW_REJECTIONS.get(latest?.state)
    if (rejection) return rejection
    if (issueCount === 0) {
        return reviews.every(
            (review) => Date.parse(review.submitted_at) < Date.parse(run.started_at),
        )
            ? null
            : 'cubic_clean_summary_contradicted_by_review'
    }
    return cubicFindingsAddressed({
        latest,
        comments: evidence.reviewComments,
        run,
        issueCount,
        pullNumber: scope.pullNumber,
    })
        ? null
        : 'cubic_findings_not_corroborated_and_dispositioned'
}

export function cubicEvidence(evidence, scope) {
    const { headSha, now } = scope
    const { run, reason } = latestCubicCheck(evidence.checkRuns, scope)
    if (!run) return { reason }
    if (!cubicCheckMatchesPull(run, scope)) return { reason: 'cubic_pull_scope_not_verified' }
    if (!cubicCheckCompleted(run, now)) {
        return { reason: 'latest_cubic_run_not_successfully_completed' }
    }

    const counts = cubicReviewCounts(run.output.summary)
    if (!counts) return { reason: 'cubic_summary_does_not_confirm_reviewed_files' }
    const rejection = cubicReviewRejection(evidence, scope, run, counts.issueCount)
    if (rejection) return { reason: rejection }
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
