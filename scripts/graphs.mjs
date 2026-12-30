#!/usr/bin/env node
/**
 * One command for both code graphs (docs/context-engine.md).
 *
 *   node ./scripts/graphs.mjs update    graphify graph, short report, and the CodeGraph index
 *   node ./scripts/graphs.mjs report    only the short report, from the local graph.json
 *   node ./scripts/graphs.mjs status    age of the committed report; --max-age-days N fails above
 *
 * CodeGraph runs with telemetry and its update check off, and only `init`, `sync` and `status`
 * are used here. `codegraph upgrade` and `codegraph install` rewrite the agent files of the whole
 * machine (~/.claude/CLAUDE.md, ~/.codex/config.toml), so this script never calls them.
 */
import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import process from 'node:process'

import { readReportHeader, renderReport, reportAgeDays } from './graph-report.mjs'
import { uvRunWithPins } from './graphify-pins.mjs'

const ROOT = path.resolve(import.meta.dirname, '..')
const GRAPH = path.join(ROOT, 'graphify-out', 'graph.json')
const REPORT = path.join(ROOT, 'graphify-out', 'GRAPH_REPORT.md')
const QUIET = { CODEGRAPH_TELEMETRY: '0', CODEGRAPH_NO_UPDATE_CHECK: '1', DO_NOT_TRACK: '1' }

const run = (command, args) => {
    const { error, status } = spawnSync(command, args, {
        cwd: ROOT,
        env: { ...process.env, ...QUIET },
        stdio: 'inherit',
    })
    if (error) throw error
    if (status !== 0) throw new Error(`${command} ${args.join(' ')} ended with ${status}`)
}

const isInstalled = (command) =>
    spawnSync(command, ['--version'], { env: { ...process.env, ...QUIET } }).status === 0

function report() {
    const graph = JSON.parse(readFileSync(GRAPH, 'utf8'))
    writeFileSync(REPORT, renderReport(graph, new Date().toISOString().slice(0, 10)))
    console.log(`[OK] ${path.relative(ROOT, REPORT)} from ${graph.nodes.length} nodes`)
}

function update() {
    run('uv', [...uvRunWithPins(), 'python', '-m', 'graphify', 'update', '.'])
    report()
    if (!isInstalled('codegraph')) {
        console.log('[SKIP] codegraph is not installed; it is optional.')
        return
    }
    const known = existsSync(path.join(ROOT, '.codegraph', 'codegraph.db'))
    run('codegraph', known ? ['sync', '.'] : ['init', '--local-only', '--yes', '.'])
}

function status(args) {
    const header = readReportHeader(readFileSync(REPORT, 'utf8'))
    if (!header)
        throw new Error(
            'GRAPH_REPORT.md has no commit and day; run: node ./scripts/graphs.mjs report',
        )
    const age = reportAgeDays(header)
    const flag = args.indexOf('--max-age-days')
    const limit = flag === -1 ? Number.POSITIVE_INFINITY : Number(args[flag + 1])
    if (Number.isNaN(limit)) throw new Error('--max-age-days needs a number')
    console.log(`Report built from ${header.commit} on ${header.day}, ${age} days ago`)
    if (age > limit)
        throw new Error(`older than ${limit} days; run: node ./scripts/graphs.mjs update`)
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
        console.error(`[FAIL] ${error.message}`)
        process.exitCode = 1
    }
} else {
    console.error(`Usage: node ./scripts/graphs.mjs ${[...COMMANDS.keys()].join('|')}`)
    process.exitCode = 2
}
