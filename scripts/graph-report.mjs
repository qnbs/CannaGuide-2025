/**
 * The committed, short form of the graphify graph (graphify-out/GRAPH_REPORT.md).
 *
 * graphify writes a report of about 180 KB, most of it member lists of 750 communities, and it
 * ranks packages such as `react` first. A session that reads it at the start pays for that every
 * time. This keeps what helps to place a change: which own files and symbols carry the most, how
 * the folders depend on each other, and what belongs together. The full graph stays local.
 */
import { isRealDay } from './graph-freshness.mjs'

const FILE_LINKS = new Set(['imports_from', 'imports', 're_exports', 'dynamic_import'])
const USE_LINKS = new Set(['calls', 'references', 'indirect_call', 'inherits', 'implements'])
const NOT_SHIPPED = /\.(test|spec|stories|d)\.[a-z]+$|(^|\/)(tests?|__tests__|__mocks__)\//
const OWN_CODE = /^(apps|packages|scripts)\/.*\.(tsx?|mjs|js|rs)$/
const TOP_FILES = 40
const TOP_SYMBOLS = 30
const TOP_AREAS = 45
const TOP_GROUPS = 25

const isOwnCode = (file) => OWN_CODE.test(file ?? '') && !NOT_SHIPPED.test(file)

const byCount = (a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)

const count = (map, key, by = 1) => map.set(key, (map.get(key) ?? 0) + by)

const addTo = (map, key, value) => {
    if (!map.has(key)) map.set(key, new Set())
    map.get(key).add(value)
}

const sizes = (map) => [...map].map(([key, set]) => [key, set.size]).sort(byCount)

/** Folder of a file, at most `depth` levels below `apps/<app>` or `packages/<package>`. */
export function areaOf(file, depth = 2) {
    const parts = file.split('/').slice(0, -1)
    const fixed = parts[0] === 'scripts' ? 1 : 2
    return parts.slice(0, fixed + depth).join('/') || '.'
}

/** A `|` in a name, such as a union type, would start a new column, also inside backticks. */
const cell = (value) => String(value).replaceAll('|', String.raw`\|`)

const table = (head, rows) =>
    rows.length === 0
        ? ['None.', '']
        : [
              `| ${head.join(' | ')} |`,
              `| ${head.map(() => '---').join(' | ')} |`,
              ...rows.map((row) => `| ${row.map(cell).join(' | ')} |`),
              '',
          ]

/** Links between two different own files, with both files resolved. */
const linksBetweenFiles = (graph, nodes) =>
    graph.links
        .map(({ source, target, relation }) => ({
            relation,
            target,
            from: nodes.get(source)?.source_file,
            to: nodes.get(target)?.source_file,
        }))
        .filter(({ from, to }) => from !== to && isOwnCode(from) && isOwnCode(to))

/** Who uses whom, counted by distinct files so that one busy file does not outrank ten users. */
function collect(graph) {
    const nodes = new Map(graph.nodes.map((node) => [node.id, node]))
    const links = linksBetweenFiles(graph, nodes)
    const imports = links.filter(({ relation }) => FILE_LINKS.has(relation))
    const uses = links.filter(({ relation }) => USE_LINKS.has(relation))
    const importers = new Map()
    const users = new Map()
    const areaLinks = new Map()
    for (const { from, to } of imports) addTo(importers, to, from)
    for (const { from, target } of uses) addTo(users, target, from)
    for (const { from, to } of imports) {
        const [here, there] = [areaOf(from), areaOf(to)]
        if (here !== there) addTo(areaLinks, `${here}\0${there}`, from)
    }
    return { nodes, importers, users, areaLinks }
}

function areaRows(graph, areaLinks) {
    const files = new Map()
    for (const { source_file: file } of graph.nodes)
        if (isOwnCode(file)) addTo(files, areaOf(file), file)
    const out = new Map()
    for (const [pair, size] of sizes(areaLinks)) {
        const [from, to] = pair.split('\0')
        out.set(from, [...(out.get(from) ?? []), `${to} (${size})`])
    }
    return sizes(files)
        .slice(0, TOP_AREAS)
        .map(([area, size]) => [`\`${area}\``, size, (out.get(area) ?? []).slice(0, 5).join(', ')])
}

function groupRows(graph) {
    const groups = new Map()
    for (const node of graph.nodes) {
        if (!isOwnCode(node.source_file)) continue
        const key = `${node.community}\0${node.community_name ?? node.community}`
        if (!groups.has(key)) groups.set(key, new Map())
        count(groups.get(key), node.source_file)
    }
    return [...groups]
        .map(([key, files]) => [key, [...files.values()].reduce((a, b) => a + b, 0), files])
        .sort(byCount)
        .slice(0, TOP_GROUPS)
        .map(([key, size, files]) => [
            `\`${key.split('\0')[1]}\``,
            size,
            [...files]
                .sort(byCount)
                .slice(0, 4)
                .map(([file]) => `\`${file}\``)
                .join(', '),
        ])
}

/** The links of a graph; graphify names them `links`, networkx also writes `edges`. */
function linksOf(graph) {
    const links = graph.links ?? graph.edges
    if (!Array.isArray(links)) throw new Error('graph.json has neither links nor edges')
    return links
}

/** Without what graphify made itself: it reads saved answers in graphify-out/memory back in. */
export function withoutOwnOutput(graph) {
    const nodes = graph.nodes.filter((node) => !node.source_file?.startsWith('graphify-out/'))
    const ids = new Set(nodes.map((node) => node.id))
    const links = linksOf(graph).filter(({ source, target }) => ids.has(source) && ids.has(target))
    return { ...graph, nodes, links }
}

/** The Markdown text of the short report; `commitDay` is the day of `built_at_commit`. */
export function renderReport(fullGraph, commitDay) {
    const graph = withoutOwnOutput(fullGraph)
    const { nodes, importers, users, areaLinks } = collect(graph)
    const files = new Set(graph.nodes.map((node) => node.source_file).filter(isOwnCode))
    const symbols = sizes(users)
        .slice(0, TOP_SYMBOLS)
        .map(([id, size]) => [
            `\`${nodes.get(id).label}\``,
            `\`${nodes.get(id).source_file}\``,
            size,
        ])
    return [
        '# Graph report',
        '',
        '<!-- Generated by scripts/graphs.mjs. Do not edit by hand. -->',
        '',
        `- Built from commit: \`${graph.built_at_commit}\``,
        `- Day of that commit: ${commitDay}`,
        `- ${graph.nodes.length} nodes, ${graph.links.length} links, ${files.size} source files without tests`,
        '',
        'Refresh both graphs with `node ./scripts/graphs.mjs update`. The first three tables count',
        'distinct source files without tests, so they say how far a change can reach. The last one',
        'counts nodes; a file has one for each of its functions, types and other symbols.',
        '',
        '## Most imported files',
        '',
        ...table(
            ['File', 'Imported by'],
            sizes(importers)
                .slice(0, TOP_FILES)
                .map(([file, size]) => [`\`${file}\``, size]),
        ),
        '## Most used symbols',
        '',
        ...table(['Symbol', 'File', 'Used in files'], symbols),
        '## Folders and what they import',
        '',
        ...table(['Folder', 'Files', 'Imports most from (files)'], areaRows(graph, areaLinks)),
        '## Groups that belong together',
        '',
        ...table(['Group', 'Nodes', 'Main files'], groupRows(graph)),
    ].join('\n')
}

/** Commit of the graph and its day, or null when the text is not such a report. */
export function readReportHeader(text) {
    const lines =
        /^- Built from commit: `(?<commit>[0-9a-f]{7,40})`\n- Day of that commit: (?<day>\d{4}-\d{2}-\d{2})$/m
    const header = lines.exec(text)?.groups
    return header && isRealDay(header.day) ? { ...header } : null
}
