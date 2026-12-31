#!/usr/bin/env node
/**
 * Fails when source files import each other in a circle that exists at run time.
 *
 * Modules in a circle run in an order that depends on who is imported first, so an exported
 * constant can still be undefined when a neighbor reads it. ESLint's `import/no-cycle` stops at
 * three steps (deeper is too slow there), and the older service map only read files directly in
 * `services/`. This check reads every source file once and finds circles of any length.
 *
 * Not counted, because they are not there or not yet there when modules load:
 * `import type`, `export type`, and lazy `import()`.
 *
 * Usage: node scripts/check-import-cycles.mjs [root]
 */
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import ts from 'typescript'

const SOURCE = /\.tsx?$/
const NOT_SHIPPED = /\.(test|spec|stories|d)\.tsx?$|(^|\/)(tests?|__tests__|__mocks__)\//
const ALIAS = '@/'
const ALIAS_ROOT = 'apps/web/'
/** Below this the scan did not see the app, and "no circles" would mean nothing. */
const MIN_FILES = 500

/** `{ type A, type B }`: names in braces that are all types. */
const holdsOnlyTypes = (braces) =>
    !!braces?.elements?.length && braces.elements.every((element) => element.isTypeOnly)

const isTypeImport = ({ importClause: clause }) =>
    !!clause && (clause.isTypeOnly || (!clause.name && holdsOnlyTypes(clause.namedBindings)))

const isTypeExport = ({ isTypeOnly, exportClause }) => isTypeOnly || holdsOnlyTypes(exportClause)

const loadsAtOnce = (node) => {
    if (ts.isImportDeclaration(node)) return !isTypeImport(node)
    return ts.isExportDeclaration(node) && !!node.moduleSpecifier && !isTypeExport(node)
}

/** Module names that a source text loads as soon as it is loaded itself. */
export function eagerImports(text, file = 'file.ts') {
    const kind = file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS
    const { statements } = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, false, kind)
    return statements.filter(loadsAtOnce).map((node) => node.moduleSpecifier.text)
}

/** The file in `known` that `name` means when `from` imports it, or null for a package. */
export function resolveImport(from, name, known) {
    let base = null
    if (name.startsWith(ALIAS)) base = ALIAS_ROOT + name.slice(ALIAS.length)
    else if (name.startsWith('.')) base = path.posix.join(path.posix.dirname(from), name)
    if (base === null) return null
    const bare = base.replace(/\.jsx?$/, '')
    const candidates = [base, `${bare}.ts`, `${bare}.tsx`, `${bare}/index.ts`, `${bare}/index.tsx`]
    return candidates.find((candidate) => known.has(candidate)) ?? null
}

/** @param {Map<string, string>} sources file name -> text */
export function buildGraph(sources) {
    const graph = new Map()
    for (const [file, text] of sources) {
        const targets = eagerImports(text, file).map((name) => resolveImport(file, name, sources))
        graph.set(file, new Set(targets.filter((target) => target !== null)))
    }
    return graph
}

/** Everything `start` reaches that is not in `seen` yet, in the order a depth-first walk leaves it. */
function walk(start, nextOf, seen) {
    if (seen.has(start)) return []
    seen.add(start)
    const left = []
    const stack = [[start, nextOf(start)[Symbol.iterator]()]]
    while (stack.length > 0) {
        const { done, value } = stack.at(-1)[1].next()
        if (done) left.push(stack.pop()[0])
        else if (!seen.has(value)) {
            seen.add(value)
            stack.push([value, nextOf(value)[Symbol.iterator]()])
        }
    }
    return left
}

const reversed = (graph) => {
    const importers = new Map([...graph.keys()].map((file) => [file, []]))
    for (const [file, targets] of graph) for (const t of targets) importers.get(t).push(file)
    return importers
}

/** Groups of files that all reach each other (Kosaraju), largest first. */
export function findCycles(graph) {
    const importers = reversed(graph)
    const seen = new Set()
    const order = [...graph.keys()].flatMap((file) => walk(file, (f) => graph.get(f), seen))
    const placed = new Set()
    return order
        .reverse()
        .map((file) => walk(file, (f) => importers.get(f), placed).sort())
        .filter((group) => group.length > 1 || group.some((file) => graph.get(file).has(file)))
        .sort((a, b) => b.length - a.length)
}

/** The lines that say which import keeps each file in its group. */
export const describeCycle = (group, graph) =>
    group.map((file) => {
        const inside = [...graph.get(file)].filter((target) => group.includes(target))
        return `  ${file} -> ${inside.join(', ')}`
    })

export const readSources = (root) => {
    const listed = execFileSync(
        'git',
        ['ls-files', '-co', '--exclude-standard', 'apps', 'packages'],
        {
            cwd: root,
            encoding: 'utf8',
            maxBuffer: 64 * 1024 * 1024,
        },
    )
    const files = listed
        .split('\n')
        .filter((file) => SOURCE.test(file) && !NOT_SHIPPED.test(file))
        .map((file) => [file, path.join(root, file)])
        // Git still lists a file that was deleted but not staged.
        .filter(([, onDisk]) => existsSync(onDisk))
    return new Map(files.map(([file, onDisk]) => [file, readFileSync(onDisk, 'utf8')]))
}

function main(root) {
    const sources = readSources(root)
    if (sources.size < MIN_FILES) {
        console.error(`[FAIL] Only ${sources.size} source files found, expected ${MIN_FILES}.`)
        return 1
    }
    const graph = buildGraph(sources)
    const cycles = findCycles(graph)
    const edges = [...graph.values()].reduce((sum, targets) => sum + targets.size, 0)
    for (const group of cycles) {
        console.error(`[FAIL] ${group.length} files import each other in a circle:`)
        console.error(describeCycle(group, graph).join('\n'))
    }
    console.log(`${sources.size} files, ${edges} imports, ${cycles.length} circles`)
    if (cycles.length > 0) {
        console.error(
            'Use `import type` for types, or move what both sides need into its own file.',
        )
        return 1
    }
    console.log('[OK] No import circles.')
    return 0
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
    const here = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
    process.exitCode = main(process.argv[2] ? path.resolve(process.argv[2]) : here)
}
