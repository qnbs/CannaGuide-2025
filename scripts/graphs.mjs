#!/usr/bin/env node
/**
 * One command for both code graphs (docs/context-engine.md).
 *
 *   node ./scripts/graphs.mjs update    graphify graph, short report, and the CodeGraph index
 *   node ./scripts/graphs.mjs report    only the short report, from the local graph.json
 *   node ./scripts/graphs.mjs status    age of the source of the report; --max-age-days N fails above
 *
 * CodeGraph runs with telemetry and its update check off, and only `--version`, `init` and `sync`
 * are used here. `codegraph upgrade` and `codegraph install` rewrite the agent files of the whole
 * machine (~/.claude/CLAUDE.md, ~/.codex/config.toml), so this script never calls them.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import process from 'node:process'

import { ageInDays, ageProblem, dayOfCommit, parseDayLimit } from './graph-freshness.mjs'
import { readReportHeader, renderReport, withoutOwnOutput } from './graph-report.mjs'
import { uvRunWithPins } from './graphify-pins.mjs'
import { endLike, isInstalled, runChild } from './run-child.mjs'

const ROOT = path.resolve(import.meta.dirname, '..')
const GRAPH = path.join(ROOT, 'graphify-out', 'graph.json')
const REPORT = path.join(ROOT, 'graphify-out', 'GRAPH_REPORT.md')
const CHILD = {
    cwd: ROOT,
    env: {
        ...process.env,
        CODEGRAPH_TELEMETRY: '0',
        CODEGRAPH_NO_UPDATE_CHECK: '1',
        DO_NOT_TRACK: '1',
    },
}

function report() {
    const graph = withoutOwnOutput(JSON.parse(readFileSync(GRAPH, 'utf8')))
    writeFileSync(REPORT, renderReport(graph, dayOfCommit(ROOT, graph.built_at_commit)))
    console.log(`[OK] ${path.relative(ROOT, REPORT)} from ${graph.nodes.length} nodes`)
}

function update() {
    runChild('uv', [...uvRunWithPins(), 'python', '-m', 'graphify', 'update', '.'], CHILD)
    report()
    if (!isInstalled('codegraph', CHILD)) {
        console.log('[SKIP] codegraph is not installed; it is optional.')
        return
    }
    const known = existsSync(path.join(ROOT, '.codegraph', 'codegraph.db'))
    runChild('codegraph', known ? ['sync', '.'] : ['init', '--local-only', '--yes', '.'], CHILD)
}

function status(args) {
    const header = readReportHeader(readFileSync(REPORT, 'utf8'))
    if (!header)
        throw new Error(
            'GRAPH_REPORT.md has no commit and day; run: node ./scripts/graphs.mjs report',
        )
    const flag = args.indexOf('--max-age-days')
    const limit = flag === -1 ? Number.POSITIVE_INFINITY : parseDayLimit(args[flag + 1])
    const problem = ageProblem(header.day, limit)
    if (problem)
        throw new Error(`${header.commit}: ${problem}; run: node ./scripts/graphs.mjs update`)
    console.log(
        `Report built from ${header.commit} of ${header.day}, ${ageInDays(header.day)} days ago`,
    )
}

const COMMANDS = new Map([
    ['update', update],
    ['report', report],
    ['status', status],
])

const [name, ...rest] = process.argv.slice(2)
const command = COMMANDS.get(name)
if (command) {
    try {
        command(rest)
    } catch (error) {
        endLike(error)
    }
} else {
    console.error(`Usage: node ./scripts/graphs.mjs ${[...COMMANDS.keys()].join('|')}`)
    process.exitCode = 2
}
