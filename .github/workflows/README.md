# GitHub Actions workflows

Inventory of workflow files in this directory. Production web deploys: **GitHub Pages** (`deploy.yml`), **Vercel** (dashboard), and optionally **Cloudflare Pages** (`deploy-cloudflare.yml` when secrets are set).

CI health, local audit script, and merge policy: [`.github/CI-AUDIT.md`](../CI-AUDIT.md). Run locally: `pnpm run ci:audit`.

## Core CI/CD

| Workflow                                                                   | Trigger                             | Purpose                                                                                                                          |
| -------------------------------------------------------------------------- | ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| [`ci.yml`](./ci.yml)                                                       | `main` push, every PR, dispatch     | Quality + security + E2E; required check **CI Status**.                                                                          |
| [`ci-docs.yml`](./ci-docs.yml)                                             | `push`/`PR` on `**/*.md`, `docs/**` | Docs quality gates (advisory).                                                                                                   |
| [`deploy.yml`](./deploy.yml)                                               | After **successful CI** on `main`   | GitHub Pages (`BUILD_BASE_PATH=/CannaGuide-2025/`); trusts CI on `workflow_run`.                                                 |
| [`deploy-cloudflare.yml`](./deploy-cloudflare.yml)                         | Trusted `workflow_run` only         | Cloudflare production after CI on `main`, and PR preview publish from an artifact. The token is not available to `pull_request`. |
| [`cloudflare-preview-build.yml`](./cloudflare-preview-build.yml)           | Same-repo PR to `main`              | Secret-free preview build. Publish stays in `deploy-cloudflare.yml`.                                                             |
| [`desktop-build.yml`](./desktop-build.yml)                                 | Tag `v*`, dispatch from `main`      | Tauri desktop matrix (optional signing secrets).                                                                                 |
| [`desktop-updater-qualification.yml`](./desktop-updater-qualification.yml) | PR on its own files, dispatch       | Native qualification of the published AppImage against a synthetic update feed on Ubuntu 22.04 and 24.04.                        |
| [`release-gate.yml`](./release-gate.yml)                                   | Tag `v*`                            | Pre-release checks.                                                                                                              |
| [`release-publish.yml`](./release-publish.yml)                             | Tag `v*`, dispatch from `main`      | SBOM + GitHub Release.                                                                                                           |

## Maintenance & automation

CI runs on direct pushes to `main` and on every pull request target. Branch names are editor-neutral,
and stacked pull requests receive the same CI graph as pull requests targeting `main`.

| Workflow                                                   | Purpose                                                                                                                                                                                                                                               |
| ---------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`dependabot-auto-merge.yml`](./dependabot-auto-merge.yml) | Auto-merge qualifying Dependabot PRs (skips security-labeled). **Disabled in repository settings** (`disabled_manually`); re-enabling is an owner decision.                                                                                           |
| [`cleanup-deployments.yml`](./cleanup-deployments.yml)     | Nightly, manual, and post-main-CI prune of GitHub Deployments (keep 3/env). On trusted `main` events only, also classifies Vercel and Cloudflare Pages history, keeps production plus two rollback deployments, and deletes proven unaliased history. |
| [`cleanup-branches.yml`](./cleanup-branches.yml)           | Weekly + manual prune of fully merged and squash/rebase-merged PR branches.                                                                                                                                                                           |
| [`graphify-update.yml`](./graphify-update.yml)             | Generate a pinned, validated `graphify-out/` review artifact; never pushes to `main`.                                                                                                                                                                 |
| [`stale.yml`](./stale.yml)                                 | Mark stale issues/PRs (scheduled).                                                                                                                                                                                                                    |
| [`labeler.yml`](./labeler.yml)                             | PR labels from `.github/labeler.yml` on `pull_request`. Same-repo pulls are labeled. Fork pulls skip the job, because the workflow does not use `pull_request_target`.                                                                                |
| [`strains-daily-update.yml`](./strains-daily-update.yml)   | Strain catalog sync (manual; schedule currently commented out).                                                                                                                                                                                       |
| [`strains-merge.yml`](./strains-merge.yml)                 | Strain catalog merge check on PRs touching `data/strains/**`.                                                                                                                                                                                         |

## Security & quality

| Workflow                                                   | Purpose                                                                                                                                                                                                                                |
| ---------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`codeql.yml`](./codeql.yml)                               | CodeQL **advanced** scan — single source (default setup disabled); matrix js-ts/actions/python/rust on push/PR/schedule.                                                                                                               |
| [`security-scan.yml`](./security-scan.yml)                 | Composite security scans.                                                                                                                                                                                                              |
| [`security-full.yml`](./security-full.yml)                 | Extended / scheduled security suite.                                                                                                                                                                                                   |
| [`snyk.yml`](./snyk.yml)                                   | Weekly Snyk health signal. A High/Critical finding fails the workflow. Missing `SNYK_TOKEN` is an explicit skip, not a clean scan. No SARIF.                                                                                           |
| [`dependency-health.yml`](./dependency-health.yml)         | Daily frozen-lockfile `pnpm audit` (high) plus override-floor and audit-exception checks. Does not modify the repo.                                                                                                                    |
| [`quarantine-provenance.yml`](./quarantine-provenance.yml) | Weekly advisory: re-verify `minimumReleaseAgeExclude` packages still ship npm provenance attestations.                                                                                                                                 |
| [`scorecard.yml`](./scorecard.yml)                         | OpenSSF Scorecard.                                                                                                                                                                                                                     |
| [`config-guard.yml`](./config-guard.yml)                   | Devcontainer/VS Code guard on PRs.                                                                                                                                                                                                     |
| [`claude-review.yml`](./claude-review.yml)                 | On-demand Claude review, dispatched on `main` with a pull request number by a user with write access. The review job reads the changed files at the exact head as data; the post job submits one formal review and a receipt artifact. |

## Testing & experiments

| Workflow                                         | Purpose                 |
| ------------------------------------------------ | ----------------------- |
| [`e2e-integration.yml`](./e2e-integration.yml)   | IoT integration tests.  |
| [`benchmark.yml`](./benchmark.yml)               | Performance benchmarks. |
| [`mutation-testing.yml`](./mutation-testing.yml) | Stryker mutation tests. |
| [`fuzzing.yml`](./fuzzing.yml)                   | Property fuzz tests.    |

## Paused / manual-only

| Workflow                                             | Notes                                                                       |
| ---------------------------------------------------- | --------------------------------------------------------------------------- |
| [`preview-validation.yml`](./preview-validation.yml) | **Disabled** — was Netlify deploy previews; re-enable when Netlify returns. |

## CI path filters

`ci.yml` runs on every pull request (deliberately no `paths-ignore` there: GitHub evaluates path filters against only the first 300 changed files). A push to `main` does ignore `**/*.md`, `docs/**`, `graphify-out/**` and the issue/PR templates. On pull requests, the `changes` job classifies a change set as docs-only when every file matches `DOCS_ONLY` (`*.md`, `docs/**`, `graphify-out/**`, issue/PR templates); then the build, test, verify, security and E2E jobs are skipped and **CI Status** passes on that classification. `ci-docs.yml` runs the light docs gates for pushes and PRs against `main` that touch `**/*.md` or `docs/**`; it does not run for stacked PRs or for `graphify-out/**`- or template-only changes. Note: agent instruction files (`AGENTS.md`, `CLAUDE.md`, `.github/copilot-instructions.md`) currently fall under `DOCS_ONLY` too -- tracked as CG-AUD-20261028-A02 in [GH #582](https://github.com/qnbs/CannaGuide-2025/issues/582).

## External checks (not in this repo)

| Check                               | Source               | Action                                                                             |
| ----------------------------------- | -------------------- | ---------------------------------------------------------------------------------- |
| **Workers Builds: cannaguide-2025** | Cloudflare dashboard | Disconnect Workers Git build or remove unused Worker — see `docs/distribution.md`. |
| **Vercel**                          | Vercel dashboard     | Configured via `vercel.json`.                                                      |

Pinning: workflow `uses:` references remain **SHA-pinned** per repository policy.
