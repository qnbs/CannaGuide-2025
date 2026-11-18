# Local quality toolchain

What runs where to catch maintainability regressions locally, what each tool costs on
the dual-core / ~4 GB development machine, and what none of them prove. Tests,
typecheck, ESLint, Biome, CodeQL and the security jobs keep their current roles; this
page adds Code Health and does not replace any of them.

## Code Health delta (CodeScene CLI) -- pre-push, advisory

`scripts/quality/code-health-delta.mjs` runs as the last pre-push step. It scores only
the files the outgoing branch changed, against `merge-base(HEAD, origin/main)`, and
reports findings the branch **introduces or makes worse**. Unchanged historical findings
are not reported, so old debt never blocks unrelated work.

| Outcome   | Meaning                                                                |
| --------- | ---------------------------------------------------------------------- |
| `[OK]`    | no new or worsened findings in the changed files                       |
| `[WARN]`  | new or worsened findings, each with file, line, function and rule      |
| `[SKIP]`  | `cs` is not installed, or nothing eligible changed -- **not** a pass   |
| `[ERROR]` | the analysis failed or its output was not understood -- **not** a pass |

The step is **advisory**: it reports and exits 0. `--enforce` makes `WARN` and `ERROR`
exit 1. Promoting the hook to `--enforce` is an owner decision, taken only after the
advisory runs show its findings are worth acting on.

Run it by hand on any branch:

```bash
node scripts/quality/code-health-delta.mjs              # against origin/main
node scripts/quality/code-health-delta.mjs --base <rev> # another base
```

Why not `cs delta --git-hook --staged`: at pre-push time every change is committed. A
staged-only delta then sees nothing, prints nothing and exits 0 -- a silent pass
(measured). The script always names the commit range explicitly.

**Cost** (measured 2026-11-18, CLI 1.0.58, 4 changed files): about **10 s and 450 MB peak
RSS** per push. It runs after the typecheck has exited, so it never overlaps another heavy
step, and the hook's resource preflight has already run. A branch with no eligible changes
skips in 0.2 s.

Covered: `.ts`, `.tsx`, `.js`, `.jsx`, `.mjs`, `.cjs`, `.rs`. Deleted files are skipped.
Renames are scored at the new path. Locales, `apps/web/data`, `.d.ts` files and build
output are excluded.

**Privacy:** the script sets `CS_DISABLE_VERSION_CHECK=1`. With it, `cs check`,
`cs review` and `cs delta` sent no bytes over the network in a strace measurement with
synthetic files of 348 B and 200 KB. Without it, every start sends a version check of
about 785 bytes, independent of the analyzed file. Analysis needs the CodeScene
license that `cs auth login` stores under `~/.codescene`; never commit that directory
or print its contents.

**Outage or expired license:** the step prints `[ERROR]` or `[SKIP]` and the push goes
on, because the step is advisory. Nothing to bypass, and `--no-verify` stays banned.
Repair with `cs auth status` / `cs auth login`, then run the script by hand on the
branch before asking for review.

## Full Code Health review -- on demand only

```bash
git ls-files apps/web packages apps/desktop/src-tauri/src scripts \
  | grep -E '\.(ts|tsx|rs|mjs)$' \
  | grep -vE '\.(test|spec)\.|\.d\.ts$|/(locales|data|tests|e2e)/' > /tmp/cs-files.txt
CS_DISABLE_VERSION_CHECK=1 cs review --file-list /tmp/cs-files.txt \
  --output-format jsonl -o /tmp/cs-baseline.jsonl
```

Measured 2026-11-17 (CLI 1.0.58): 799 files in **4 min 30 s, peak 1.27 GB RSS**. Free
memory dropped to 388 MB. Run it alone, never in a hook, and only for a periodic audit
or after a larger architecture change. Keep the raw output local; it quotes source.

Baseline on `main` at that date: 711 scored files, mean Code Health 9.48; 571 healthy
(>= 9), 139 warning, 1 alert. The most frequent findings are Complex Method (378),
Complex Conditional (194), Large Method (143), Bumpy Road Ahead (95) and Code
Duplication (66). Product hotspots by risk (data integrity, untrusted input,
concurrency) rather than raw score:

| Score | File                                                | Why it matters                 |
| ----- | --------------------------------------------------- | ------------------------------ |
| 5.71  | `apps/web/services/migration/sliceShapeGuards.ts`   | migration and data integrity   |
| 6.77  | `apps/web/services/backupImageValidation.ts`        | parses untrusted backup images |
| 7.21  | `apps/web/services/persistenceFailureMarker.ts`     | persistence                    |
| 7.46  | `apps/web/services/worker-bus/workerBusDispatch.ts` | concurrency                    |
| 7.54  | `apps/web/services/crdtSyncBridge.ts`               | sync, duplicated branches      |

A low score alone does not justify a refactor. Refactor a hotspot only with regression
tests first, in a small PR, and compare its score before and after.

## Tool decisions

| Tool                                   | Decision         | Reason                                                                                 |
| -------------------------------------- | ---------------- | -------------------------------------------------------------------------------------- |
| CodeScene CLI (`cs`)                   | ADOPT            | Code Health delta per push, local analysis; covers complexity, nesting and duplication |
| Biome `noExcessiveCognitiveComplexity` | PILOT            | 3.7 s / 95 MB for the whole tree; part of the Biome adoption tracked in #593           |
| jscpd                                  | REJECT           | CodeScene already reports Code Duplication; a second clone report would be noise       |
| zizmor, actionlint                     | ADOPT (existing) | `check-workflow-lint-ratchet.mjs`; needs shellcheck locally or it fails closed         |

## Limits

Code Health measures how hard code is to change. It does not find security defects,
prove concurrency or persistence invariants, or replace tests. CodeScene's history-based
hotspot analysis is a server feature; the CLI scores files, not change frequency.
