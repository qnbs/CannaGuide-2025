import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { test } from 'node:test'

import { updaterNotes } from './updater-notes.mjs'

const ROOT = path.join(import.meta.dirname, '../..')
const LINK = '[#7](https://example.com/7)'

const CHANGELOG = `# Changelog

## [Unreleased]

### Added

- **Not released yet.** (${LINK})

## [2.0.0] - 2027-01-01

The summary mentions \`code\`
over two lines.

Known limits: none (${LINK}).

### Fixed

- **The first fix.** Details nobody needs here. (${LINK})
- **Version 1.2.3 is read
  correctly**, also over two lines. (${LINK}, [record](https://example.com/r))

- Numbers are written out, e.g. 600 and not 0.6k. More details. (${LINK})

### Internal

- **A test moved.** (${LINK})

## [1.0.0] - 2026-01-01

- Old entry
`

test('the notes are the introduction and the first sentence of every entry, as plain text', () => {
    assert.equal(
        updaterNotes(CHANGELOG, '2.0.0'),
        [
            'The summary mentions code over two lines.',
            '',
            'Known limits: none.',
            '',
            'Fixed:',
            '- The first fix.',
            '- Version 1.2.3 is read correctly, also over two lines.',
            '- Numbers are written out, e.g. 600 and not 0.6k.',
        ].join('\n'),
    )
})

test('a version without a section or without text has no notes', () => {
    assert.equal(updaterNotes(CHANGELOG, '3.0.0'), undefined)
    // Not the section of 2.0.0: the closing bracket belongs to the comparison.
    assert.equal(updaterNotes(CHANGELOG, '2.0'), undefined)
    assert.equal(updaterNotes('## [1.0.0]\n\n## [0.9.0]\n', '1.0.0'), undefined)
})

test('the version in package.json has notes, so a release cannot ship without them', () => {
    const { version } = JSON.parse(readFileSync(path.join(ROOT, 'package.json'), 'utf8'))
    const notes = updaterNotes(readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8'), version)
    assert.match(notes ?? '', /^- \S/m, `CHANGELOG.md needs a section for ${version}`)
    assert.doesNotMatch(notes, /\]\(|\*\*|`/)
})
