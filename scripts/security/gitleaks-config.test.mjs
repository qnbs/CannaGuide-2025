// A gitleaks config without rules finds nothing and still passes.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

const config = readFileSync(new URL('../../.gitleaks.toml', import.meta.url), 'utf8')

test('the gitleaks config loads the default rules', () => {
    assert.match(config, /^\[extend\]\r?\nuseDefault = true$/m)
})
