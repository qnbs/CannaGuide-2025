import { isDeepStrictEqual } from 'node:util'

export const API_ROOT = 'https://api.github.com/repos/qnbs/CannaGuide-2025'

const CUBIC_PULL_URL = 'https://www.cubic.dev/pr/qnbs/CannaGuide-2025/pull/'
const SHA = /^[0-9a-f]{40}$/

function refSnapshot(value) {
    const { ref, sha, repo } = value ?? {}
    return { ref, sha, repoId: repo?.id }
}

export function reviewPullScope(pull) {
    const { id, number, base, head } = pull ?? {}
    return { id, number, base: refSnapshot(base), head: refSnapshot(head) }
}

export function positiveId(value) {
    return Number.isSafeInteger(value) && value > 0
}

function completeRef(value) {
    const { ref, sha, repoId } = value ?? {}
    return (
        [ref, sha].every((field) => typeof field === 'string') &&
        ref.length > 0 &&
        SHA.test(sha) &&
        positiveId(repoId)
    )
}

function completeScope(pull, headSha, pullNumber) {
    return (
        pull?.number === pullNumber &&
        positiveId(pull.id) &&
        completeRef(pull.base) &&
        completeRef(pull.head) &&
        pull.head.sha === headSha
    )
}

function singlePullAssociation({ pull_requests }) {
    if (!Array.isArray(pull_requests) || pull_requests.length !== 1) return null
    return reviewPullScope(pull_requests[0])
}

export function cubicCheckTargetsAnotherPull(run, pullNumber) {
    const target = singlePullAssociation(run)?.number
    return (
        positiveId(target) && target !== pullNumber && run.details_url === CUBIC_PULL_URL + target
    )
}

export function cubicCheckMatchesPull(run, { pullScope, headSha, pullNumber }) {
    if (!completeScope(pullScope, headSha, pullNumber)) return false
    return (
        run.details_url === CUBIC_PULL_URL + pullNumber &&
        isDeepStrictEqual(singlePullAssociation(run), pullScope)
    )
}

export function isReviewBot(user, login) {
    return matches(user, { login, type: 'Bot' })
}

export function isThreadReplyOnly(review, reviewComments, requireReply = false) {
    if (review.state !== 'COMMENTED') return false
    if (typeof review.body === 'string' && review.body.trim() !== '') return false
    const linked = reviewComments.filter((comment) => comment?.pull_request_review_id === review.id)
    if (requireReply && linked.length === 0) return false
    return linked.every((comment) => comment?.in_reply_to_id != null)
}

export function matches(record, fields) {
    return Object.entries(fields).every(([key, value]) => record?.[key] === value)
}
