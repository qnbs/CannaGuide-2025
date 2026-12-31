/**
 * How old the source of the code graph is, and how it relates to the current commit.
 *
 * The day always comes from the commit the graph was built from. The day of the report would say
 * "today" for a graph from last spring, and the date of the file is the date of the checkout.
 */
import { spawnSync } from 'node:child_process'

const DAY_MS = 86_400_000
/** What graphify writes itself; a commit of only the report does not make the graph old. */
const OWN_OUTPUT = ':(exclude)graphify-out'

const git = (root, args) => {
    const { error, status, stdout } = spawnSync('git', args, {
        cwd: root,
        encoding: 'utf8',
        env: { ...process.env, TZ: 'UTC' },
    })
    if (error) throw error
    return { status, text: stdout.trim() }
}

/** Rejects 2026-13-30, which has no age, and 2026-02-30, which JavaScript moves to March. */
export function isRealDay(day) {
    const time = Date.parse(`${day}T00:00:00Z`)
    return Number.isFinite(time) && new Date(time).toISOString().startsWith(day)
}

/** The day (UTC) of a commit; throws when this clone does not have it. */
export function dayOfCommit(root, commit) {
    const args = ['show', '-s', '--date=format-local:%Y-%m-%d', '--format=%cd', commit, '--']
    const { status, text } = git(root, args)
    if (status !== 0 || !isRealDay(text)) throw new Error(`commit ${commit} is not in this clone`)
    return text
}

/** Whole days between a day and `now`; negative when the day is still to come. */
export const ageInDays = (day, now = Date.now()) =>
    Math.floor((now - Date.parse(`${day}T00:00:00Z`)) / DAY_MS)

/** A limit in whole days from the command line. */
export function parseDayLimit(text) {
    if (!/^\d{1,5}$/.test(text ?? ''))
        throw new Error('--max-age-days needs a whole number of days')
    return Number(text)
}

/** Why a day does not count as recent, or null when it does. */
export function ageProblem(day, limit, now = Date.now()) {
    const age = ageInDays(day, now)
    if (Number.isNaN(age)) return `${day} is not a day`
    if (age < 0) return `${day} is in the future`
    return age > limit ? `${age} days old, more than ${limit}` : null
}

const isCommitId = (value) => typeof value === 'string' && /^[0-9a-f]{7,40}$/.test(value)

/**
 * Where the commit of the graph stands: `unnamed` when it is no commit id at all, `equal`,
 * `same-source` (only graph output changed since), `behind`, `ahead`, `diverged`, or `unknown`
 * when this clone cannot compare the two.
 */
export function compareToHead(root, commit) {
    if (!isCommitId(commit)) return { state: 'unnamed', ahead: 0, behind: 0 }
    const counts = git(root, ['rev-list', '--left-right', '--count', `${commit}...HEAD`, '--'])
    if (counts.status !== 0) return { state: 'unknown', ahead: 0, behind: 0 }
    const [ahead, behind] = counts.text.split(/\s+/).map(Number)
    return { state: stateOf(root, commit, ahead, behind), ahead, behind }
}

/** `git diff --quiet`: 0 without a difference, 1 with one; any other code is a failure. */
const WITHOUT_CHANGED_SOURCE = new Map([
    [0, 'same-source'],
    [1, null],
])

const sideOf = (ahead, behind) => {
    if (ahead === 0) return 'behind'
    return behind === 0 ? 'ahead' : 'diverged'
}

function stateOf(root, commit, ahead, behind) {
    if (ahead + behind === 0) return 'equal'
    const { status } = git(root, ['diff', '--quiet', commit, 'HEAD', '--', '.', OWN_OUTPUT])
    if (!WITHOUT_CHANGED_SOURCE.has(status)) return 'unknown'
    return WITHOUT_CHANGED_SOURCE.get(status) ?? sideOf(ahead, behind)
}
