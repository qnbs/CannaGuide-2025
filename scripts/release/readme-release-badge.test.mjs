import assert from 'node:assert/strict'
import { test } from 'node:test'

import { hasCanonicalReleaseBadge } from './readme-release-badge.mjs'

const source = 'https://img.shields.io/github/v/release/qnbs/CannaGuide-2025'
const latest = 'https://github.com/qnbs/CannaGuide-2025/releases/latest'
const staticBadge = 'https://img.shields.io/badge/release-v1.12.2-brightgreen'
const badge = `[![Release](${source})](${latest})`

test('requires a single release badge with the stable source and latest destination', async () => {
    assert.equal(await hasCanonicalReleaseBadge(badge), true)
    for (const invalid of [
        '',
        `${badge}\n${badge}`,
        badge.replace(source, staticBadge),
        badge.replace(source, `${source}?include_prereleases`),
        badge.replace('/releases/latest', '/releases/tag/v1.12.2'),
        `![Release](${source})`,
        `${badge}\n\n[![Release](${source})](https://example.test/)`,
        `${badge}\n\n<img src="${staticBadge}" alt="Version">`,
        `${badge}\n\n<IMG SRC="${staticBadge}" ALT="Version">`,
    ]) {
        assert.equal(await hasCanonicalReleaseBadge(invalid), false, invalid)
    }
})

test('ignores badge syntax in code, comments, and raw preformatted text', async () => {
    for (const example of [
        `\`\`\`markdown\n${badge}\n\`\`\``,
        `> ~~~markdown\n> ${badge}\n> ~~~`,
        `- Example:\n\n  \`\`\`markdown\n  ${badge}\n  \`\`\``,
        `    ${badge}`,
        `\`${badge}\``,
        `<!--\n${badge}\n<img src="${staticBadge}" alt="Version">\n-->`,
        `<pre>\n${badge}\n</pre>`,
    ]) {
        assert.equal(await hasCanonicalReleaseBadge(example), false, example)
        assert.equal(await hasCanonicalReleaseBadge(`${badge}\n\n${example}`), true, example)
    }
})

test('excludes raw HTML badges inside preformatted examples', async () => {
    const example = `<pre><a href="${latest}"><img src="${source}" alt="Release"></a></pre>`
    assert.deepEqual(
        [
            await hasCanonicalReleaseBadge(`${badge}\n\n${example}`),
            await hasCanonicalReleaseBadge(example),
        ],
        [true, false],
    )
})

test('counts full, collapsed, and shortcut reference images after resolution', async () => {
    for (const reference of ['![build][release]', '![release][]', '![release]']) {
        const duplicate = `${reference}\n\n[release]: ${staticBadge}`
        assert.equal(await hasCanonicalReleaseBadge(`${badge}\n\n${duplicate}`), false, reference)
    }
    const referencedBadge = `[![Release][image]][page]\n\n[image]: ${source}\n[page]: ${latest}`
    assert.equal(await hasCanonicalReleaseBadge(referencedBadge), true)
    assert.equal(await hasCanonicalReleaseBadge(`${badge}\n\n![Release][undefined]`), true)
})

test('keeps unrelated badges and historical release links independent', async () => {
    const readme = `${badge}

[![Release Gate](https://github.com/qnbs/CannaGuide-2025/actions/workflows/release-gate.yml/badge.svg)](${latest})
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

| Version |
| --- |
| [v1.12.2](https://github.com/qnbs/CannaGuide-2025/releases/tag/v1.12.2) |
`
    assert.equal(await hasCanonicalReleaseBadge(readme), true)
})
