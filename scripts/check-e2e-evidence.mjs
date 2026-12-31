#!/usr/bin/env node
/**
 * Proves that every browser test that should have run did run, on this commit.
 *
 * A green job only says that Playwright found nothing wrong in what it was asked to run. A filter
 * that matches too much, a missing shard or an empty test list are green as well. So this compares
 * two independent things: the plan, which is every test of the browsers that have to run, listed
 * without a filter, and the reports of the shards. Whatever is planned and did not pass needs an
 * entry with a reason in e2e-exceptions.json, and an entry that is no longer needed fails too.
 *
 * usage: node scripts/check-e2e-evidence.mjs --plan plan.json --reports <folder>
 *            --commit <sha> --projects chromium,mobile-chrome
 */
import { appendFileSync, readdirSync, readFileSync } from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'

const EXCEPTIONS = resolve(dirname(fileURLToPath(import.meta.url)), 'e2e-exceptions.json')
const PASSED = new Set(['expected', 'flaky'])
/** A browser that did not run at all would otherwise fill the page. */
const SHOWN = 40

/** All tests of a Playwright JSON report, one entry per test and project. */
export function testsOf(report) {
    const visit = (suite, titles) => [
        ...(suite.specs ?? []).flatMap((spec) =>
            spec.tests.map((test) => ({
                project: test.projectName,
                file: basename(spec.file),
                title: [...titles, spec.title].join(' > '),
                status: test.status,
            })),
        ),
        ...(suite.suites ?? []).flatMap((child) => visit(child, [...titles, child.title])),
    ]
    // The outermost suite is the file itself.
    return (report.suites ?? []).flatMap((file) => visit(file, []))
}

const keyOf = ({ project, file, title }) => `[${project}] ${file} > ${title}`

/** An exception may name a project, a file and a part of the title; each one it names must match. */
const covers = ({ project, file, title = '' }, test) =>
    [project ?? test.project, file ?? test.file].join() === [test.project, test.file].join() &&
    test.title.includes(title)

const problemsOfReport = ({ name, report: { errors = [] }, commit: found }, commit) => [
    ...(found === commit ? [] : [`${name}: made for commit ${found}, not ${commit}`]),
    ...errors.map(({ message }) => `${name}: ${message}`),
]

const problemsOfGroup = ([group, reports]) => {
    const present = reports.map(({ shard }) => shard.current).toSorted((a, b) => a - b)
    const totals = [...new Set(reports.map(({ shard }) => shard.total))]
    if (totals.length > 1) return [`${group}: shards disagree, of ${totals.join(' or of ')}`]
    const wanted = Array.from({ length: totals[0] }, (_, i) => i + 1)
    if (present.join() === wanted.join()) return []
    return [`${group}: shards ${present.join(', ')} instead of ${wanted.join(', ')}`]
}

/** What playwright.config.ts and the command line wrote into a report. */
const withOrigin = ({ name, report }) => {
    const { metadata, shard } = { ...report.config }
    const { commit = 'unknown', group = 'unnamed' } = { ...metadata }
    return { name, report, commit, group, shard: shard ?? { current: 1, total: 1 } }
}

/** Each group of projects has to deliver all its shards, once each, for this commit. */
function problemsOfShards(reports, commit) {
    const known = reports.map(withOrigin)
    const groups = Object.entries(Object.groupBy(known, ({ group }) => group))
    return [
        ...known.flatMap((report) => problemsOfReport(report, commit)),
        ...groups.flatMap(problemsOfGroup),
    ]
}

/** Every result by test; a test in two reports means that the shards overlap. */
function resultsOf(reports) {
    const results = new Map()
    const problems = []
    for (const { name, report } of reports) {
        for (const test of testsOf(report)) {
            const key = keyOf(test)
            if (results.has(key)) problems.push(`${key}: reported twice, again in ${name}`)
            results.set(key, test.status)
        }
    }
    return { results, problems }
}

const problemsOfPlan = (planned, projects) =>
    projects
        .filter((project) => !planned.some((test) => test.project === project))
        .map((project) => `${project}: the plan has no test for it`)

/** Judges each planned test; what did not pass has to be an exception, a failure never is. */
function judge(planned, results, exceptions) {
    const open = planned
        .map((test) => ({
            key: keyOf(test),
            status: results.get(keyOf(test)) ?? 'missing',
            exception: exceptions.find((entry) => covers(entry, test)),
        }))
        .filter(({ status }) => !PASSED.has(status))
    const isExcused = ({ status, exception }) => Boolean(exception) && status !== 'unexpected'
    return {
        problems: open
            .filter((test) => !isExcused(test))
            .map(({ key, status }) => `${key}: ${status === 'unexpected' ? 'failed' : status}`),
        excused: open.filter(isExcused),
        used: new Set(open.map(({ exception }) => exception)),
    }
}

/** An exception for a browser that did not have to run this time says nothing about its use. */
const problemsOfExceptions = (exceptions, used, planned) => [
    ...exceptions
        .filter(({ reason }) => !reason?.trim())
        .map((entry) => `no reason: ${JSON.stringify(entry)}`),
    ...exceptions
        .filter((entry) => !used.has(entry))
        .filter(
            (entry) => !entry.project || planned.some(({ project }) => project === entry.project),
        )
        .map((entry) => `not needed any more, remove it: ${JSON.stringify(entry)}`),
]

export function checkEvidence({ plan, reports, exceptions, commit, projects }) {
    const planned = testsOf(plan).filter(({ project }) => projects.includes(project))
    const { results, problems: doubled } = resultsOf(reports)
    const { problems, excused, used } = judge(planned, results, exceptions)
    const known = new Set(planned.map(keyOf))
    const unknown = [...results.keys()].filter((key) => !known.has(key))
    const passed = [...results.values()].filter((status) => PASSED.has(status)).length
    return {
        problems: [
            ...(passed > 0 ? [] : ['not one test passed']),
            ...problemsOfPlan(planned, projects),
            ...problemsOfShards(reports, commit),
            ...doubled,
            ...unknown.map((key) => `${key}: ran, but is not in the plan`),
            ...problems,
            ...problemsOfExceptions(exceptions, used, planned),
        ],
        planned: planned.length,
        passed,
        flaky: [...results].filter(([, status]) => status === 'flaky').map(([key]) => key),
        excused: excused.length,
    }
}

/** The result as Markdown, for the log and for the summary of the run. */
export function summaryOf({ problems, planned, passed, flaky, excused }, projects) {
    return [
        `### Browser tests: ${problems.length === 0 ? 'complete' : 'NOT complete'}`,
        '',
        `Browsers: ${projects.join(', ')}. Planned ${planned}, passed ${passed}, not run for a stated reason ${excused}.`,
        ...flaky.map((key) => `- passed only on a retry: ${key}`),
        ...problems.slice(0, SHOWN).map((problem) => `- [FAIL] ${problem}`),
        ...(problems.length > SHOWN ? [`- and ${problems.length - SHOWN} more`] : []),
        '',
    ].join('\n')
}

const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'))

function main() {
    const { values } = parseArgs({
        options: {
            plan: { type: 'string' },
            reports: { type: 'string' },
            commit: { type: 'string' },
            projects: { type: 'string' },
        },
    })
    for (const name of ['plan', 'reports', 'commit', 'projects'])
        if (!values[name]) throw new Error(`--${name} is missing`)
    const projects = values.projects.split(',')
    const reports = readdirSync(values.reports, { recursive: true })
        .filter((name) => name.endsWith('.json'))
        .map((name) => ({ name, report: readJson(join(values.reports, name)) }))
    const result = checkEvidence({
        plan: readJson(values.plan),
        reports,
        exceptions: readJson(EXCEPTIONS),
        commit: values.commit,
        projects,
    })
    const summary = summaryOf(result, projects)
    console.log(summary)
    if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary)
    if (result.problems.length > 0) process.exitCode = 1
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) main()
