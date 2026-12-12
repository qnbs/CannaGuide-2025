import { createRequire } from 'node:module'

import { parsers } from 'prettier/plugins/html'

const releaseImage = 'https://img.shields.io/github/v/release/qnbs/CannaGuide-2025'
const releasePage = 'https://github.com/qnbs/CannaGuide-2025/releases/latest'
const releaseLabel = /^(?:(?:github|latest|stable)\s+)*release(?:\s+(?:badge|version))?$/i
const releaseSource =
    /img\.shields\.io\/(?:github\/(?:v\/)?release(?:-pre)?\/|badge\/(?:latest(?:%20|_|-))?(?:stable(?:%20|_|-))?release-)/i

// Use the pinned TypeDoc parser, as exercised by scripts/security/markdown-parser.test.mjs.
const require = createRequire(import.meta.url)
const requireTypedoc = createRequire(require.resolve('typedoc'))
const MarkdownIt = requireTypedoc('markdown-it')
const markdown = new MarkdownIt({ html: true })
const attribute = (node, name) =>
    node.attrs?.find((attr) => attr.name.toLowerCase() === name)?.value ?? ''

function* releaseBadges(node, href = '') {
    const tag = node.name?.toLowerCase()
    // Treat preformatted blocks as examples, even when they contain renderable HTML images.
    if (tag === 'template' || tag === 'pre') return
    const destination = tag === 'a' ? attribute(node, 'href') : href
    if (tag === 'img') {
        const alt = attribute(node, 'alt')
        const src = attribute(node, 'src')
        if (releaseLabel.test(alt.trim()) || releaseSource.test(src)) {
            yield { alt, src, href: destination }
        }
    }
    for (const child of node.children ?? []) {
        yield* releaseBadges(child, destination)
    }
}

export async function hasCanonicalReleaseBadge(readme) {
    // Parse the rendered markup as data. Markdown examples become text before images are counted.
    const document = await parsers.html.parse(markdown.render(readme), {})
    const badges = [...releaseBadges(document)]
    return (
        badges.length === 1 &&
        badges[0].alt === 'Release' &&
        badges[0].src === releaseImage &&
        badges[0].href === releasePage
    )
}
