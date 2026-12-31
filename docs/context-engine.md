# Code graphs: finding the right place before reading files

CannaGuide has about 920 source files. Three maps show where a change belongs, without reading
the files one by one. All three only parse the source: no type check, no build, no AI service,
no cost per use.

| Map                  | Answers                                                        | Where                    | In git                 |
| -------------------- | -------------------------------------------------------------- | ------------------------ | ---------------------- |
| **graphify**         | What carries the most, how folders depend on each other        | `graphify-out/`          | only `GRAPH_REPORT.md` |
| **CodeGraph**        | Who calls this function, what breaks if it changes, its source | `.codegraph/`            | no                     |
| **Micro import map** | Modules by area with their importers, the persisted slices     | `.ai-context/codegraph/` | no                     |

The names are close: CodeGraph is the installed program `codegraph`; the micro import map comes
from our own `scripts/codegraph.mjs`.

## Refresh

```bash
node ./scripts/graphs.mjs update   # graphify, the short report, then the CodeGraph index
node ./scripts/graphs.mjs report   # only the short report, from the local graph.json
node ./scripts/graphs.mjs status   # age of the source of the report
node ./scripts/codegraph.mjs       # the micro import map
```

Measured on the two-core machine on 2026-12-30: a first graphify run takes about 8 minutes and
0.4 GB, a first CodeGraph index 4.5 minutes and 0.8 GB. Later runs only read changed files. Do not
run them beside a typecheck or a test run.

A refresh is not a step of every change. Commit `graphify-out/GRAPH_REPORT.md` after larger moves
and at the latest every 45 days: above that the weekly workflow `graphify-update.yml` turns red. The
age counts from the commit the graph was built from, so writing the report again does not make an
old graph look new. Build from the tip of `main`: a commit of a branch is gone after the squash.

## Use

1. Read `graphify-out/GRAPH_REPORT.md` first (about 14 KB).
2. Ask about the concrete code:

    ```bash
    codegraph explore "how does Local-Only stop a request"   # source and call paths
    codegraph callers egressFetch                            # who calls it
    codegraph impact settingsSlice                           # what a change reaches
    codegraph cycles .                                       # import circles, types included
    graphify query "<question>"                              # wider question over code and docs
    graphify path "<A>" "<B>"                                # how two things are connected
    ```

3. Then open the files. A graph is a map, not evidence: `INFERRED` links are guesses, and the
   index can be older than the working tree (`codegraph status`).

## Rules

- **Never run `codegraph upgrade` or `codegraph install` as part of work in this repository.**
  `upgrade` starts `install --refresh` by itself and rewrites the agent files of the whole machine,
  such as `~/.claude/CLAUDE.md` and `~/.codex/config.toml`. That is the decision of the owner of
  the machine. In a checkout only `init --local-only`, `sync`, `index`, `status` and the queries
  are used.
- **No data leaves the machine.** CodeGraph sends anonymous usage data unless it is told not to.
  `scripts/graphs.mjs` sets `CODEGRAPH_TELEMETRY=0` and turns its update check off; set the same
  variable for calls by hand, or run `codegraph telemetry off` once.
- **graphify runs in one fixed version** (`scripts/graphify-pins.mjs`), with a cut-off date for its
  dependencies. The package is `graphifyy` with two y; `graphify` on PyPI is something else. Raise
  the three values together with the workflow.
- `.graphifyignore` lists what the graph leaves out: texts, pictures, generated files, history.
- `graph.json` stays local. It is about 19 MB, changes completely with every run, and can be
  rebuilt from the source at any time.

## Agents and MCP

Claude Code CLI reads the root `.mcp.json`. It registers graphify through
`scripts/graphify-mcp-launcher.mjs`, which needs `uv` and a local `graph.json`. Cursor does not run
those tools; its rules are in `.cursor/rules/*.mdc`, and this repository has no `.cursor/mcp.json`.

`pnpm run graphify:mcp:doctor` checks the setup. It fails when the report has no commit and day,
and warns when the report is older than 30 days, or when source files changed since `graph.json`
was built. A commit that only changes `graphify-out/` does not count.

## Checks that use the import graph

`node ./scripts/check-import-cycles.mjs` runs in CI and fails when source files import each other in
a circle that exists at run time. `import/no-cycle` in ESLint stops at three steps. `codegraph
cycles` also counts `import type`, so it reports larger groups that do not exist at run time.

## Handing a failed run to an agent

- Run one spec or `pnpm verify`, never the whole suite (`CLAUDE.md`, the traps).
- Do not pipe raw output into an agent that can run tools (`... 2>&1 | claude`): compiler and test
  text is untrusted input (CWE-1427). Read the failure and pass on the lines that matter.
