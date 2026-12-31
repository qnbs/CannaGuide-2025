import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { test } from 'node:test'

import {
    buildGraph,
    describeCycle,
    eagerImports,
    findCycles,
    resolveImport,
    readSources,
} from '../check-import-cycles.mjs'

const cyclesOf = (files) => findCycles(buildGraph(new Map(Object.entries(files))))

test('a circle of five files is found, longer than ESLint looks', () => {
    const files = Object.fromEntries(
        [1, 2, 3, 4, 5].map((n) => [`apps/web/${n}.ts`, `import { x } from './${(n % 5) + 1}'`]),
    )
    files['apps/web/outside.ts'] = "import { x } from './1'"
    assert.deepEqual(cyclesOf(files), [
        ['apps/web/1.ts', 'apps/web/2.ts', 'apps/web/3.ts', 'apps/web/4.ts', 'apps/web/5.ts'],
    ])
})

test('files in subfolders count, by alias and by relative path', () => {
    const files = {
        'apps/web/services/local-ai/core/a.ts': "import { b } from '@/services/local-ai/models'",
        'apps/web/services/local-ai/models/index.ts': "export { a } from '../core/a'",
    }
    assert.equal(cyclesOf(files).length, 1)
})

test('two circles are two findings, the larger one first', () => {
    const cycles = cyclesOf({
        'apps/web/a.ts': "import './b'",
        'apps/web/b.ts': "import './a'",
        'apps/web/c.ts': "import './d'\nimport './a'",
        'apps/web/d.tsx': "import './e'",
        'apps/web/e.ts': "import './c'",
    })
    assert.deepEqual(
        cycles.map((group) => group.length),
        [3, 2],
    )
})

test('types and lazy imports do not make a circle', () => {
    const back = (line) =>
        cyclesOf({ 'apps/web/a.ts': "import { b } from './b'", 'apps/web/b.ts': line }).length
    assert.equal(back("import type { A } from './a'"), 0)
    assert.equal(back("import { type A } from './a'"), 0)
    assert.equal(back("export type { A } from './a'"), 0)
    assert.equal(back("export const b = () => import('./a')"), 0)
    // Controls: the same shapes that do load the file.
    assert.equal(back("import { type A, a } from './a'"), 1)
    assert.equal(back("import a, { type A } from './a'"), 1)
    assert.equal(back("export * from './a'"), 1)
    assert.equal(back("import './a'"), 1)
})

test('a file that imports itself is a circle', () => {
    assert.equal(cyclesOf({ 'apps/web/a.ts': "import { a } from './a'" }).length, 1)
})

test('packages resolve to nothing, and the text of a string is not an import', () => {
    assert.equal(resolveImport('apps/web/a.ts', 'react', new Set(['apps/web/react.ts'])), null)
    assert.deepEqual(eagerImports("const s = \"import x from './a'\"\n// import './b'"), [])
})

test('the message names the imports that close the circle', () => {
    const graph = buildGraph(
        new Map([
            ['apps/web/a.ts', "import './b'\nimport './c'"],
            ['apps/web/b.ts', "import './a'"],
            ['apps/web/c.ts', ''],
        ]),
    )
    assert.deepEqual(describeCycle(findCycles(graph)[0], graph), [
        '  apps/web/a.ts -> apps/web/b.ts',
        '  apps/web/b.ts -> apps/web/a.ts',
    ])
})

test('a file that is deleted but not staged does not stop the check', (t) => {
    const root = mkdtempSync(path.join(tmpdir(), 'import-cycles-'))
    t.after(() => rmSync(root, { recursive: true }))
    mkdirSync(path.join(root, 'apps/web'), { recursive: true })
    for (const file of ['apps/web/kept.ts', 'apps/web/gone.ts']) {
        writeFileSync(path.join(root, file), 'export {}')
    }
    execFileSync('git', ['init', '--quiet'], { cwd: root })
    execFileSync('git', ['add', 'apps'], { cwd: root })
    rmSync(path.join(root, 'apps/web/gone.ts'))
    assert.deepEqual([...readSources(root).keys()], ['apps/web/kept.ts'])
})
