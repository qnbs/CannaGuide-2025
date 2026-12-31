/**
 * The one pin for every place that runs graphify or the MCP server through
 * `uv run` (CG-AUD-20261028-A-S5): the MCP launcher, the MCP doctor (also run
 * by CI) and, by test, the graphify-update workflow.
 *
 * `uv run --with graphifyy` resolved whatever was newest on PyPI at each
 * launch, so a new release -- or a compromised one -- ran unreviewed on every
 * session start. Exact versions fix the two direct packages; `--exclude-newer`
 * fixes their transitive dependencies (pydantic, starlette, ...) as of a date,
 * so nothing published later can enter the resolution. Bump all three together
 * and keep .github/workflows/graphify-update.yml in step
 * (scripts/graphify-pins.test.mjs).
 */
export const GRAPHIFYY_VERSION = '0.9.138'
export const MCP_VERSION = '2.4.1'
/** Just after graphifyy 0.9.138 (2026-12-29); mcp 2.4.1 is from 2026-12-23. */
export const UV_EXCLUDE_NEWER = '2026-12-30T00:00:00Z'

/** Whether `version` is a later release than `pinned` (numeric, segment by segment). */
export const isNewerVersion = (version, pinned) =>
    version.localeCompare(pinned, 'en', { numeric: true }) > 0

/**
 * `uv run` arguments up to the command, with the pinned packages. `excludeNewer:
 * null` drops the cut-off -- only for trying a bump to a release published after
 * it, which the cut-off would otherwise exclude.
 */
export function uvRunWithPins({
    graphifyy = GRAPHIFYY_VERSION,
    mcp = MCP_VERSION,
    excludeNewer = UV_EXCLUDE_NEWER,
} = {}) {
    return [
        'run',
        '--no-project',
        ...(excludeNewer ? ['--exclude-newer', excludeNewer] : []),
        '--with',
        `graphifyy==${graphifyy}`,
        '--with',
        `mcp==${mcp}`,
    ]
}
