import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, writeFileSync, mkdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { test } from 'node:test'

import { isInstalled } from '../run-child.mjs'
import {
    ageInDays,
    ageProblem,
    compareToHead,
    dayOfCommit,
    parseDayLimit,
} from '../graph-freshness.mjs'
import { areaOf, readReportHeader, renderReport } from '../graph-report.mjs'

const ROOT = path.resolve(import.meta.dirname, '../..')
const read = (rel) => readFileSync(path.join(ROOT, rel), 'utf8')

const node = (id, file, label = id) => ({
    id,
    label,
    source_file: file,
    community: 1,
    community_name: 'one',
})
const link = (source, target, relation) => ({ source, target, relation })
const GRAPH = {
    built_at_commit: '0123456789abcdef0123456789abcdef01234567',
    nodes: [
        node('store', 'apps/web/stores/store.ts'),
        node('useStore', 'apps/web/stores/store.ts', 'useStore()'),
        node('a', 'apps/web/components/a.tsx'),
        node('b', 'apps/web/components/b.tsx'),
        node('t', 'apps/web/stores/store.test.ts'),
        node('react', 'apps/web/package.json'),
    ],
    links: [
        link('a', 'store', 'imports_from'),
        link('a', 'store', 'imports'),
        link('b', 'store', 'imports_from'),
        link('t', 'store', 'imports_from'),
        link('a', 'react', 'imports_from'),
        link('a', 'useStore', 'calls'),
    ],
}

test('counts distinct own files, without tests and packages', () => {
    const text = renderReport(GRAPH, '2026-12-30')
    assert.match(text, /\| `apps\/web\/stores\/store\.ts` \| 2 \|/)
    assert.match(text, /\| `useStore\(\)` \| `apps\/web\/stores\/store\.ts` \| 1 \|/)
    assert.match(text, /\| `apps\/web\/components` \| 2 \| apps\/web\/stores \(2\) \|/)
    assert.doesNotMatch(text, /package\.json|store\.test/)
})

test('the header gives commit and day back, and other text gives nothing', () => {
    const header = readReportHeader(renderReport(GRAPH, '2026-12-30'))
    assert.deepEqual(header, { commit: GRAPH.built_at_commit, day: '2026-12-30' })
    assert.equal(readReportHeader('# Graph Report - CannaGuide-2025  (2026-07-13)'), null)
})

test('a day that does not exist is no header', () => {
    for (const day of ['2026-13-30', '2026-02-30', '2026-00-10'])
        assert.equal(readReportHeader(renderReport(GRAPH, day)), null, day)
    assert.ok(readReportHeader(renderReport(GRAPH, '2028-02-29')))
})

test('saved answers of graphify do not count', () => {
    const saved = node('note', 'graphify-out/memory/answer.md')
    const graph = {
        ...GRAPH,
        nodes: [...GRAPH.nodes, saved],
        links: [...GRAPH.links, link('note', 'store', 'references')],
    }
    assert.equal(renderReport(graph, '2026-12-30'), renderReport(GRAPH, '2026-12-30'))
})

test('reads the links under both names, and says when there are none', () => {
    const { links, ...rest } = GRAPH
    const text = renderReport(GRAPH, '2026-12-30')
    assert.equal(renderReport({ ...rest, edges: links }, '2026-12-30'), text)
    assert.throws(() => renderReport(rest, '2026-12-30'), /neither links nor edges/)
})

const endOf = (code) => {
    const url = new URL('../run-child.mjs', import.meta.url).href
    const script = `import { endLike, runChild } from '${url}'
try { runChild(process.execPath, ['-e', ${JSON.stringify(code)}]) } catch (error) { endLike(error) }`
    return spawnSync(process.execPath, ['--input-type=module', '-e', script], { encoding: 'utf8' })
}

test('a failed child passes on its exit code or its signal', () => {
    assert.equal(endOf('process.exit(7)').status, 7)
    assert.equal(
        endOf("process.kill(process.pid, 'SIGTERM'); setTimeout(() => {}, 9e3)").signal,
        'SIGTERM',
    )
    assert.equal(endOf('').status, 0)
})

test('only a missing program counts as not installed', () => {
    assert.equal(isInstalled('cannaguide-no-such-program'), false)
    assert.equal(isInstalled(process.execPath), true)
    // `false --version` starts and fails: that is a problem to show, not an absent program.
    assert.throws(() => isInstalled('false'), /ended with code 1/)
})

const at = (day) => Date.parse(`${day}T12:00:00Z`)

test('a day is too old one day after the limit, and never when it is to come', () => {
    assert.equal(ageInDays('2026-07-13', at('2026-12-30')), 170)
    assert.equal(ageInDays('2026-07-13', Date.parse('2026-07-13T23:00:00Z')), 0)
    assert.equal(ageProblem('2026-11-15', 45, at('2026-12-30')), null)
    assert.match(ageProblem('2026-11-14', 45, at('2026-12-30')), /46 days old, more than 45/)
    assert.match(ageProblem('2027-12-30', 45, at('2026-12-30')), /in the future/)
    assert.match(ageProblem('2026-13-30', 45, at('2026-12-30')), /not a day/)
})

test('only whole days are a limit', () => {
    assert.equal(parseDayLimit('45'), 45)
    for (const text of [undefined, '', '-1', '4.5', 'x', 'Infinity', 'NaN'])
        assert.throws(() => parseDayLimit(text), /whole number/, String(text))
    const args = ['scripts/graphs.mjs', 'status', '--max-age-days']
    const run = spawnSync(process.execPath, args, { cwd: ROOT, encoding: 'utf8' })
    assert.equal(run.status, 1)
    assert.match(run.stderr, /whole number/)
})

/** A small repository; `commit` writes one file and gives back the new commit. */
function repository(t) {
    const root = mkdtempSync(path.join(tmpdir(), 'graph-freshness-'))
    t.after(() => rmSync(root, { recursive: true, force: true }))
    const git = (...args) => {
        const env = {
            ...process.env,
            GIT_CONFIG_GLOBAL: '/dev/null',
            GIT_CONFIG_NOSYSTEM: '1',
            GIT_COMMITTER_DATE: '2026-07-13T23:30:00-0500',
        }
        const who = ['-c', 'user.name=t', '-c', 'user.email=t@example.invalid']
        const run = spawnSync('git', [...who, ...args], { cwd: root, encoding: 'utf8', env })
        assert.equal(run.status, 0, run.stderr)
        return run.stdout.trim()
    }
    git('init', '-q', '-b', 'main')
    mkdirSync(path.join(root, 'graphify-out'))
    const commit = (file, text) => {
        writeFileSync(path.join(root, file), text)
        git('add', file)
        git('commit', '-q', '-m', text)
        return git('rev-parse', 'HEAD')
    }
    return { root, git, commit }
}

test('tells equal, report-only, behind, ahead, diverged and unknown apart', (t) => {
    const { root, git, commit } = repository(t)
    const stateOf = (graphCommit) => compareToHead(root, graphCommit).state
    const first = commit('a.ts', 'one')
    assert.equal(stateOf(first), 'equal')
    commit('graphify-out/GRAPH_REPORT.md', 'report')
    assert.equal(stateOf(first), 'same-source')
    const second = commit('a.ts', 'two')
    assert.deepEqual(compareToHead(root, first), { state: 'behind', ahead: 0, behind: 2 })
    git('checkout', '-q', '-b', 'side', first)
    assert.equal(stateOf(second), 'ahead')
    commit('b.ts', 'other')
    assert.equal(stateOf(second), 'diverged')
    assert.equal(stateOf('0'.repeat(40)), 'unknown')
    for (const text of [undefined, null, '', 'main', '--all', 7])
        assert.equal(stateOf(text), 'unnamed', String(text))
})

test('a commit whose files are missing counts as unknown, not as changed source', (t) => {
    const { root, git, commit } = repository(t)
    const first = commit('a.ts', 'one')
    const tree = git('rev-parse', `${first}^{tree}`)
    commit('a.ts', 'two')
    assert.equal(compareToHead(root, first).state, 'behind')
    // The commit itself stays, as in a clone that has the history without all of its files.
    rmSync(path.join(root, '.git', 'objects', tree.slice(0, 2), tree.slice(2)))
    assert.deepEqual(compareToHead(root, first), { state: 'unknown', ahead: 0, behind: 1 })
})

test('an old graph stays old when its report is written again', (t) => {
    const { root, commit } = repository(t)
    // 23:30 in New York is already the next day in UTC.
    const day = dayOfCommit(root, commit('a.ts', 'one'))
    assert.equal(day, '2026-07-14')
    const header = readReportHeader(renderReport(GRAPH, day))
    assert.match(ageProblem(header.day, 45, at('2026-12-30')), /169 days old/)
    assert.throws(() => dayOfCommit(root, '0'.repeat(40)), /not in this clone/)
})

test('a name with a vertical line stays in its column', () => {
    const nodes = GRAPH.nodes.map((entry) => ({ ...entry, label: `${entry.label}|null` }))
    const rows = renderReport({ ...GRAPH, nodes }, '2026-07-14').split('\n')
    const names = rows.filter((row) => row.includes('null`'))
    assert.ok(names.length > 0)
    for (const row of names) assert.equal(row.split(/(?<!\\)\|/).length, 5, row)
})

test('folders are cut below the app or package', () => {
    assert.equal(areaOf('apps/web/services/local-ai/core/localAI.ts'), 'apps/web/services/local-ai')
    assert.equal(areaOf('packages/ai-core/src/domain/plant.ts'), 'packages/ai-core/src/domain')
    assert.equal(areaOf('scripts/security/x.mjs'), 'scripts/security')
})

test('the committed report has the short form', () => {
    const text = read('graphify-out/GRAPH_REPORT.md')
    assert.ok(readReportHeader(text), 'no commit and day in the committed report')
    assert.ok(text.length < 40_000, 'the native graphify report was committed')
})

test('no script calls the CodeGraph commands that rewrite global agent files', () => {
    const source = read('scripts/graphs.mjs').replace(/\/\*[\s\S]*?\*\//g, '')
    assert.doesNotMatch(source, /['"](?:upgrade|install|uninstall)['"]/)
    assert.match(source, /CODEGRAPH_TELEMETRY: '0'/)
})
