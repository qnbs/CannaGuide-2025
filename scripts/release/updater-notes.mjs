/**
 * The text the desktop app shows as "release notes" of an update. It is plain text (the
 * app renders no Markdown) made from the section of the version in CHANGELOG.md: the
 * introduction, then the first sentence of every entry. Entries under "### Internal"
 * stay out, because they change nothing for someone who uses the app.
 */
const LINK = /\[([^\]]*)\]\([^)]*\)/g
/** "([#1083](url))" or "([#742](url), [record](url))" at the end of a paragraph. */
const TRAILING_REFERENCES = /\s*\((?:\[[^\]]*\]\([^)]*\)(?:,\s*)?)+\)(?=\.?\s*$)/

const toPlainText = (markdown) =>
    markdown
        .replace(/\s+/g, ' ')
        .replace(TRAILING_REFERENCES, '')
        .replace(LINK, '$1')
        .replace(/\*\*|`/g, '')
        .trim()

const firstSentence = (text) => text.split(/(?<=[.!?])\s/, 1)[0]

const sectionOf = (changelog, version) => {
    const lines = changelog.split(/\r?\n/)
    const start = lines.findIndex((line) => line.startsWith(`## [${version}]`))
    if (start < 0) return undefined
    const rest = lines.slice(start + 1)
    const end = rest.findIndex((line) => line.startsWith('## '))
    return (end < 0 ? rest : rest.slice(0, end)).join('\n')
}

const listEntries = (body) =>
    body
        .split(/^- /m)
        .slice(1)
        .map((entry) => `- ${firstSentence(toPlainText(entry))}`)

/** Returns undefined when the changelog has nothing to say about the version. */
export const updaterNotes = (changelog, version) => {
    const section = sectionOf(changelog, version)
    if (section === undefined) return undefined
    const [introduction, ...groups] = section.split(/^### /m)
    const blocks = introduction.split(/\n\s*\n/).map(toPlainText)
    for (const group of groups) {
        const [title, ...body] = group.split('\n')
        const entries = listEntries(body.join('\n'))
        if (title.trim() === 'Internal' || entries.length === 0) continue
        blocks.push([`${title.trim()}:`, ...entries].join('\n'))
    }
    return blocks.filter(Boolean).join('\n\n') || undefined
}
