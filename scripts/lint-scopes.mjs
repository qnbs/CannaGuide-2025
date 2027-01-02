/**
 * Strict-lint the burndown scopes.
 *
 * Two modes:
 *
 *   node scripts/lint-scopes.mjs             full scopes -- what CI runs
 *   node scripts/lint-scopes.mjs --changed   only files this branch touched
 *
 * The full run lints every file under `strictScopes` (hooks, components/common, services,
 * stores). That is thousands of files and takes minutes -- fine in CI, far too slow for a
 * git hook. A pre-push gate that costs 7 minutes is a gate people bypass with --no-verify,
 * and then nothing is checked at all. `--changed` intersects the scopes with the branch
 * diff, so the hook lints what you actually wrote and skips entirely when you touched
 * nothing in a strict scope.
 *
 * CI keeps the full run, so coverage is not lost.
 */
import { readFileSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { resolveLocalTool } from './git-hooks/hook-runtime.mjs'

const CONFIG_PATH = new URL('./lint-burndown.config.json', import.meta.url)
const TAG = '[lint:scopes]'
export const HOOK_ESLINT_CACHE_LOCATION = 'node_modules/.cache/eslint/hooks.cache'

export const eslintHookCacheArgs = (enabled) =>
    enabled
        ? ['--cache', '--cache-strategy', 'content', '--cache-location', HOOK_ESLINT_CACHE_LOCATION]
        : []

export function buildEslintArgs(targets, options) {
    const useCache = Boolean(options?.onlyChanged) && !options?.noCache
    return [
        '--report-unused-disable-directives',
        '--max-warnings',
        '0',
        ...eslintHookCacheArgs(useCache),
        ...targets,
    ]
}

function loadConfig() {
    const raw = readFileSync(CONFIG_PATH, 'utf8')
    const parsed = JSON.parse(raw)
    if (!parsed.strictScopes || !Array.isArray(parsed.strictScopes)) {
        throw new Error('Invalid lint-burndown config: strictScopes must be an array.')
    }
    return parsed
}

/**
 * Compile a scope glob into an anchored RegExp.
 *
 *   `**\/` matches any number of directories, `*` matches within one segment.
 *
 * Done with a real pattern rather than slicing the string apart: a hand-rolled
 * `startsWith`/`endsWith` check silently mismatches globs with more than one `*`
 * (`*.spec.*`), and a lint gate that quietly selects the wrong files is worse than
 * no gate at all.
 */
function scopeToRegExp(scope) {
    const escaped = scope.replace(/[.+^${}()|[\]\\]/g, '\\$&')
    const pattern = escaped.replaceAll('**/', '(?:.*/)?').replaceAll('*', '[^/]*')
    return new RegExp(`^${pattern}$`)
}

function matchesScope(file, scopePatterns) {
    return scopePatterns.some((pattern) => pattern.test(file))
}

function changedFiles() {
    // Merge-base, not origin/main's tip: otherwise commits landing on main while the branch
    // is open would widen this branch's scope for no reason.
    const base = spawnSync('git', ['merge-base', 'origin/main', 'HEAD'], { encoding: 'utf8' })
    if (base.status !== 0) {
        console.log(`${TAG} no merge-base with origin/main -- falling back to the full run.`)
        return null
    }

    const diff = spawnSync('git', ['diff', '--name-only', `${base.stdout.trim()}...HEAD`], {
        encoding: 'utf8',
    })
    if (diff.status !== 0) return null

    return (diff.stdout ?? '')
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
        .filter((file) => existsSync(file)) // a deleted file cannot be linted
}

export function resolveLintTargets(onlyChanged, strictScopes, changed) {
    if (!onlyChanged) {
        console.log(`${TAG} Running strict lint for ${strictScopes.length} scope(s).`)
        return { targets: strictScopes, scoped: false }
    }
    const files = changed === undefined ? changedFiles() : changed
    if (files === null) {
        console.log(`${TAG} Running strict lint for ${strictScopes.length} scope(s).`)
        return { targets: strictScopes, scoped: false }
    }
    const scopePatterns = strictScopes.map(scopeToRegExp)
    const matched = files.filter((file) => matchesScope(file, scopePatterns))
    if (matched.length === 0) {
        console.log(`${TAG} No changed file falls in a strict scope. Skipping.`)
        return { targets: [], scoped: true }
    }
    console.log(`${TAG} Strict lint for ${matched.length} changed file(s).`)
    return { targets: matched, scoped: true }
}

function main() {
    const onlyChanged = process.argv.includes('--changed')
    const noCache = process.argv.includes('--no-cache') || process.env.CI === 'true'
    const { strictScopes } = loadConfig()

    if (strictScopes.length === 0) {
        console.log(`${TAG} No strict scopes configured. Skipping.`)
        process.exit(0)
    }

    const { targets, scoped } = resolveLintTargets(onlyChanged, strictScopes)
    if (targets.length === 0) process.exit(0)

    const args = buildEslintArgs(targets, { onlyChanged: scoped, noCache })
    const eslint = resolveLocalTool('eslint')
    const result = spawnSync(eslint.command, [...eslint.argsPrefix, ...args], {
        stdio: 'inherit',
        shell: false,
    })

    process.exit(result.status ?? 1)
}

if (process.argv[1] && resolve(fileURLToPath(import.meta.url)) === resolve(process.argv[1])) {
    main()
}
