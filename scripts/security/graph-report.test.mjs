import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { test } from 'node:test'

import { areaOf, readReportHeader, renderReport, reportAgeDays } from '../graph-report.mjs'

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

test('the age comes from the day in the report', () => {
    const header = { commit: 'x', day: '2026-07-13' }
    assert.equal(reportAgeDays(header, Date.parse('2026-12-30T12:00:00Z')), 170)
    assert.equal(reportAgeDays(header, Date.parse('2026-07-13T23:00:00Z')), 0)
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
