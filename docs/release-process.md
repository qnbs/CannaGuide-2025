# Release Process

CannaGuide 2025 uses **manual releases** with Conventional Commits.

Release publication is a separate maintainer decision. Dependency maintenance does not
authorize a new tag. Prepare changes through a signed, reviewed PR; never push release
changes directly to main, bypass rulesets or move a published tag. Historical release
examples in other documents do not override this procedure.

---

## Continuous changelog

Maintain one `## [Unreleased]` section above the dated releases in the root
[CHANGELOG.md](../CHANGELOG.md). In the same PR, record each notable app, architecture,
performance, dependency, toolchain, CI/CD, security-control or documentation change.
Use the applicable Keep a Changelog categories (Added, Changed, Deprecated, Removed,
Fixed and Security). Group related changes into a concise entry with the concrete impact
and PR or issue links. Describe security fixes under Security and timeboxed exceptions
under Changed, with their scope, expiry and unresolved advisory.

Before requesting review, compare the entry with the full PR diff from the merge base of
the verified target branch through the proposed head. Include staged edits before committing
and record the
documentation and changelog impact in the PR description. For a typo-only or generated
change with no notable impact, give the reason an entry is unnecessary. Preserve dated
release history. During separately authorized release preparation, move the relevant
entries into the new dated section and keep a single Unreleased section for later work.
Use automatic commit summaries as drafts in a separate file and curate them before
copying any text into the root changelog.

The desktop app shows the section of a version before it installs the update: the
introduction and the first sentence of every entry, as plain text
(`scripts/release/updater-notes.mjs`). Write that first sentence for the people who use the
app. Put entries that change nothing for them (CI, tests, release tooling, repository docs)
under `### Internal`; they stay out of the app. CI fails when the version in `package.json`
has no section.

## Pre-Release Checklist

1. **Local prerequisites:** repository-pinned pnpm, Node matching `engines`, frozen install,
   approved signing identity and hooks enabled. Follow [AGENTS.md](../AGENTS.md) for resources.
2. **Affordable local verification:** `pnpm verify`, `pnpm verify:lint` and relevant individual
   test specs. Inspect the selected scope: root manifest/lockfile changes select all workspaces.
3. **Current-head qualification:** required **✅ CI Status**, including build, unit/coverage,
   verify, security, Chromium E2E and Rust when desktop changed; inspect current CodeQL and
   reviewer results as well. Resolve valid review findings before merge.
4. **Resulting main:** verify CI and CodeQL on the actual merged SHA before selecting it for release.
5. **Release-specific evidence:** confirm version agreement, changelog, strain/i18n gates,
   artifact source SHA, SBOM and attestation behavior. Browser and heavy coverage checks belong
   in CI, not on the low-memory maintainer machine.
6. **Separate platform evidence:** a passing web build does not qualify native desktop bundles,
   updater signatures or production identity. Record those limits explicitly.
7. **Desktop runtime qualification:** a desktop bundle qualifies only once it has been
   **launched** -- see [Desktop runtime qualification](#desktop-runtime-qualification). A
   compile, bundle, signature or manifest check alone never does: v1.12.0 passed all four
   and exited at startup on every platform.

## Release Steps

1. On a named branch from freshly verified `origin/main`, prepare the chosen version in root
   and web manifests and move the relevant Unreleased changelog entries to the dated release.
   Update the lockfile through pnpm if required; review the exact manifest/lockfile pair.
2. Commit with the approved signing identity, run the normal hooks, push the branch and open
   a Ready for Review PR. Qualify and merge through the unchanged repository gates.
3. Read the resulting main SHA and its checks. An earlier green PR head is not a substitute.
4. After [pre-tag admission](#pre-tag-admission) and the concrete release decision, use the existing protected Release Publish path
   described below. A missing permission, secret or tag-protection authorization is a blocker;
   do not alter rulesets or credentials as an automatic fallback.
5. Release Publish creates a **draft** release only. Review the draft (asset list,
   `SHA256SUMS`, `latest.json` URLs, attestations) before it is published; nothing is public
   before that, and the desktop updater does not see a draft (its endpoint is
   `releases/latest/download/latest.json`). The owner publishes the draft. From the release
   after v1.12.5, the owner's explicit GO for a specific version also allows the agent
   running that release to publish its draft, once the draft review has passed (owner
   decision, 2026-12-23). A GO covers that one version; it is not a standing permission.
6. Verify the published assets and attestations against the selected commit, then inspect
   actual deployed `version.json` bytes and platform-specific evidence. Do not rewrite
   existing release assets or tags to repair a failed publication.

## Pre-tag admission

The v1.12.3 candidate stayed unpublished. Both Linux runners could read the two
historical WebKitGTK formats, so neither exercised a refused open. The app could
report a protective stop while the window still showed its loading screen.
[PR #1021](https://github.com/qnbs/CannaGuide-2025/pull/1021) commits recovery
before reporting. The Linux smoke now also injects unsupported metadata into its
temporary state store, checks the visible window and alert DOM, compares records
and metadata, then restores a readable control. Verify the actual screen and
Reload action for affected releases. Never change a real profile for this test.
See [incident #987](https://github.com/qnbs/CannaGuide-2025/issues/987) for the
packaged comparison and [#742](https://github.com/qnbs/CannaGuide-2025/issues/742)
for the current receipt digest and run links.

1. Move from DEVELOPMENT to TAGLESS_CANDIDATE on reviewed, integrated main.
   Dispatch Desktop Build on main without a tag. Match its run SHA, smoke reports,
   verified desktop archives and CI web artifact to the intended source. A PR
   smoke is early feedback. It cannot authenticate final release bytes.
2. Record CRITICAL_PATH_QUALIFIED only after independent evidence review. Use
   the JSON shape in `scripts/release/check-pre-tag.test.mjs`, with real SHA-256
   digests, exact commit and tree, intended tag, UTC issue and expiry times and
   explicit authorized deferrals. Expire the receipt within a day or earlier
   at the first expiring gate. Each [D01–D14](#desktop-gates-d01-d14), CI, review and security entry
   records impact, evidence, environment and limitations. A preTag PASS covers
   the tag-independent portion only. Identify final-byte checks explicitly.
3. On the clean source checkout run
   `node scripts/release/check-pre-tag.mjs vX.Y.Z /path/to/receipt.json`.
   Require PRE_TAG_GO, current owner authority, no conflicting draft, and
   unchanged evidence and remote head immediately before signing that exact SHA.
   The command checks identity, freshness and completeness. The operator verifies
   the evidence, digests and approval independently. This is an operational gate.
   Neither a manual tag push nor the missing-tag Release Publish dispatch is
   technically intercepted. Track entrypoint enforcement in #742. Never invoke
   both. Failure before tagging returns to DEVELOPMENT without spending a tag.
4. SIGNED_TAG_AND_DRAFT requires a fresh final inventory and actual signed
   update, recovery, SBOM, attestation and signature checks before
   FINAL_BYTES_QUALIFIED. Invalidate affected evidence on any change. Hold a
   failed draft and preserve the signed tag. Only proceed from PUBLISHED to
   PUBLICLY_VERIFIED after public bytes, feed and live delivery checks, then
   record COMPLETED in the release register.

### Desktop gates D01-D14

The receipt requires one entry for each of these. The definitions come from the register
of the unpublished v1.12.3 candidate and are kept without its versions and digests.

| Gate | What a PASS shows                                                                                                                                                                                                                                 |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D01  | A real in-app update from an installed predecessor on the oldest supported runtime (Ubuntu 22.04), with the genuine authorization prompt: refused before any package is replaced, nothing half installed, and the old app still saves afterwards. |
| D02  | Denying or cancelling the prompt, the refusal and one safe retry: the UI says what happened, no prompt loop, and the app never runs elevated.                                                                                                     |
| D03  | The DEB pre-install guard of the signed candidate refuses before unpacking. Predecessor files, package state and profile stay intact, and a refused clean install leaves no partial package.                                                      |
| D04  | A real signed DEB update through the app UI on Ubuntu 24.04, from an isolated feed, with the profile read back independently.                                                                                                                     |
| D05  | Profile data through the actual updater: seeded, distinct records are read back after shutdown and restart. A direct `dpkg` install does not count.                                                                                               |
| D06  | AppImage manual install: verify the downloaded `.AppImage.bin`, rename and `chmod` only the outer file, launch with FUSE as a non-root user, usable UI, profile safe.                                                                             |
| D07  | Offline, with the final payload: navigation, save and reload work without any provider, network or updater.                                                                                                                                       |
| D08  | The profile across DEB and AppImage. Unreadable data stays protected, empty defaults are never written over it, and a compatible runtime recovers it.                                                                                             |
| D09  | Published AppImage clients against the final feed: no AppImage download, a safe UI, data preserved, no fallback to the DEB or a generic entry.                                                                                                    |
| D10  | A third-party installer (AM/AppMan) run against the final inventory leaves the installed binary and version unchanged.                                                                                                                            |
| D11  | Windows MSI and NSIS from the final bytes: install, update, restart, save and lock hand-over. Record open residuals and the signing limits of the OS.                                                                                             |
| D12  | macOS bundles for Apple silicon and Intel: smoke and update. Report Rosetta separately from native Intel.                                                                                                                                         |
| D13  | The PWA archive: source, version, base path, cache, service worker fallback and offline use. The public host is read back in the publication phase.                                                                                               |
| D14  | Inventory: all assets, `SHA256SUMS`, updater signatures and feed mappings, glibc floor, SBOMs and license inventory, verified provenance and SBOM attestations with their subjects, and every platform mapped in the draft.                       |

A result in one row does not stand in for another: a guard result is not an updater UI
result, a `dpkg` install is not an update, and an upload is not a verified attestation.
Results from an earlier candidate do not carry over to new final bytes unless the
equivalence is documented. Record time (UTC), artifact digest, environment, command,
expected and observed result and the evidence hash. Any change of source, policy or asset
invalidates the affected rows. The receipt check accepts only `preTag: PASS`, for the part
that can be shown without the tag; `finalBytes: true` says a check on the final bytes
remains. A gate that cannot be shown goes to the owner as open. It is never written as
`PASS`.

## Versioning (SemVer)

| Bump  | When                                            | Example        |
| ----- | ----------------------------------------------- | -------------- |
| PATCH | Bug fixes, docs, CI, lint                       | 1.5.0 -> 1.5.1 |
| MINOR | New features, new slices, new services          | 1.5.1 -> 1.6.0 |
| MAJOR | Breaking changes (API, data format, migrations) | 1.6.0 -> 2.0.0 |

## Version Locations

All of these **must** carry the same version. `node scripts/release/check-desktop-version.mjs`
checks the desktop files in CI and, with `--tag`, again in Release Publish:

- `package.json` (root workspace)
- `apps/web/package.json`
- `apps/desktop/package.json`
- `apps/desktop/src-tauri/tauri.conf.json` (`version`: installer and updater version)
- `apps/desktop/src-tauri/Cargo.toml` and its `cannaguide-desktop` entry in `Cargo.lock`

Update the version shown in [the Copilot instructions](../.github/copilot-instructions.md) too.
The agent configuration test compares that line with the root package version.

## Supply-Chain Verification

Every release produces a production PWA archive and one CycloneDX SBOM per shipped
product (via `release-publish.yml`), in addition to the desktop installers and updater
assets generated by the Desktop Build workflow:

| Asset                                         | Description                                                                                         |
| --------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `cannaguide-vX.Y.Z-dist.tar.gz`               | Production PWA archive, including the repository `LICENSE`                                          |
| `cannaguide-sbom.cyclonedx.json`              | CycloneDX 1.7 SBOM for `@cannaguide/web` and its production npm dependency graph                    |
| `cannaguide-desktop-sbom.cyclonedx.json`      | CycloneDX 1.5 SBOM for the Tauri Cargo graph and the embedded production frontend graph             |
| `cannaguide-third-party-license-inventory.md` | Declared license identifiers from both product SBOMs; missing declarations are marked `NOASSERTION` |

The PWA archive receives build-provenance and SBOM attestations. Desktop installers and
updater payload bundles receive build-provenance and desktop-SBOM attestations. Updater
signatures, `latest.json`, and `SHA256SUMS` are published alongside them but do not receive
individual desktop-SBOM attestations. The license inventory receives build provenance. It
lists declared identifiers and expressions but does not contain full
license texts or replace review of each dependency license; review components marked
`NOASSERTION` before accepting the release. The product SBOMs cover the PWA production npm
graph and the desktop Cargo graph across release targets plus its embedded production
frontend. They do not cover host OS packages, build runners or toolchains. Attestations are
verifiable via the `gh` CLI.

CI and Release Publish use the same `scripts/release/generate-sboms.sh` path with
Node 24.15+, the repository-pinned pnpm version and checksum-verified CycloneDX
tools. `scripts/release/sbom.mjs` rejects unexpected package ecosystems and known
dev tools, checks at least 100 npm components per product graph, requires the
desktop Cargo SBOM to cover at least 80% of `Cargo.lock`, and requires declared
licenses for at least 80% of PWA dependencies and 95% of desktop crates. The
license inventory makes remaining missing declarations visible as `NOASSERTION`;
it is not a full-text license bundle. The PWA archive carries the project
`LICENSE` file.

> **Note:** `slsa-framework/slsa-github-generator` (SLSA L3) was
> removed in April 2026 due to Go build failures on ubuntu-24.04
> runners. The replacement GitHub-native attestations are verifiable via
> `gh attestation verify`; their presence alone is not a SLSA-level qualification.

### Verify Build Provenance

```bash
# Download release assets
gh release download vX.Y.Z --repo qnbs/CannaGuide-2025

# Verify build provenance attestation
gh attestation verify cannaguide-vX.Y.Z-dist.tar.gz --repo qnbs/CannaGuide-2025
```

### Inspect SBOM

```bash
# View product identity, dependency count and components without a declared license
jq '{product: .metadata.component, componentCount: (.components | length),
     unknownLicenses: [.components[] | select((.licenses // []) | length == 0) | {name, purl}]}' \
  cannaguide-sbom.cyclonedx.json
jq '{product: .metadata.component, componentCount: (.components | length),
     unknownLicenses: [.components[] | select((.licenses // []) | length == 0) | {name, purl}]}' \
  cannaguide-desktop-sbom.cyclonedx.json

# Verify the PWA SBOM attestation
gh attestation verify cannaguide-vX.Y.Z-dist.tar.gz \
  --repo qnbs/CannaGuide-2025 \
  --predicate-type https://cyclonedx.org/bom

# Verify desktop SBOM attestation against a downloaded desktop release asset
DESKTOP_ASSET="path/to/a-downloaded-desktop-installer"
gh attestation verify "${DESKTOP_ASSET}" \
  --repo qnbs/CannaGuide-2025 \
  --predicate-type https://cyclonedx.org/bom

# Verify provenance for the published license inventory
gh attestation verify cannaguide-third-party-license-inventory.md \
  --repo qnbs/CannaGuide-2025
```

## GitHub Settings (Rulesets, PAT, Agent limits)

If tag push fails with `GH013: Cannot create ref due to creations being restricted`,
see the full manual setup guide:

**[`docs/GITHUB-SETTINGS-GUIDE.md`](./GITHUB-SETTINGS-GUIDE.md)**

Covers Tag Protection ruleset `14231365`, `RELEASE_PAT` secret, `workflow_dispatch`
release path, branch protection, Actions permissions, and Cursor Cloud Agent workarounds.

## Release Publish Workflow

The `release-publish.yml` workflow triggers directly on tag push
(`v*`) -- the same event that triggers `release-gate.yml`. Both
workflows run **in parallel**. Release Gate is informational
(quality checks); Release Publish is the release path. It can also
be triggered manually via `workflow_dispatch`:

```bash
# Manual trigger (fallback)
# GitHub Actions UI -> "Release Publish" -> Run workflow
#   Input: tag = vX.Y.Z
#   Input: dry-run = false (default)
```

**Manual dispatch without a pre-pushed tag:** Checkout uses the job
token (`github.token`) only and does not persist it. When `dry-run` is false and the tag is
missing, the "Ensure tag exists" step creates the annotated tag and
pushes it with `RELEASE_PAT`. That secret is not used for checkout or
for `gh release create`.

`RELEASE_PAT` needs Contents read and write. The step checks
`permissions.push` before creating the tag. A missing secret, a token
GitHub rejects, a read-only token, and a `GH013` ruleset refusal are
separate failures. A ruleset refusal still needs an actor who is
allowed to bypass Tag Protection; widening the token does not replace
that. See [`docs/GITHUB-SETTINGS-GUIDE.md`](./GITHUB-SETTINGS-GUIDE.md).

**Dry-run mode:** `dry-run: true` builds, generates the SBOM, and
verifies attestations. It does not publish. If the tag does not
already exist, the run fails and creates nothing. A rehearsal needs a
tag that is already on the remote.

**Workflow flow:**

1. `git push --tags` triggers `release-gate.yml` and `release-publish.yml`
   (tag `v*`). `desktop-build.yml` no longer runs on its own for a tag; Release
   Publish calls it, so the two cannot race.
2. Release Gate runs pre-flight + tests + build verify; the build job waits for it
   and for CI Status on the resolved tag commit.
3. Release Publish `build` refuses a tag whose commit is not on `main`: only merged,
   reviewed code is built with the updater signing key or released. It checks the tag
   against every version location, then
   creates the tarball + CycloneDX SBOM.
4. `desktop` calls `desktop-build.yml` for the resolved commit: Windows (MSI, NSIS),
   Linux (AppImage and `.deb` built on Ubuntu 24.04, each in its own artifact; see
   [the measured system requirements](distribution.md#linux-system-requirements-measured-gh-987))
   and macOS (dmg, Apple silicon and Intel), with
   minisign-signed updater bundles. `createUpdaterArtifacts` is turned on only here,
   through `src-tauri/tauri.updater.conf.json` (`--config`); the base `tauri.conf.json`
   leaves it off, so a local `tauri build` needs no signing key. Its `verify` job runs
   `scripts/release/desktop-release-manifest.mjs`, which **fails closed** when a target,
   installer or updater bundle is missing, an updater signature is missing or does not
   verify against the `tauri.conf.json` pubkey, or an installer carries another
   version. It writes normalized asset names, `latest.json` and `SHA256SUMS`. The updater
   looks up `{os}-{arch}-{bundle_type}` before `{os}-{arch}`. The manifest publishes
   entries for the approved installation types and omits both AppImage aliases under
   the [AppImage omit policy](#release-gate-the-appimage-updater-after-the-move-to-ubuntu-2404).
   Published updater bundles require verified signatures, including the manual AppImage.
5. `release` first checks that the run's own commit is the release commit: the
   attestation actions sign the run's commit (the OIDC `sha` claim), so a manual run
   from `main` for an older tag would attest a commit that did not build the assets.
   It stops instead; publish from the tag's own run, or dispatch from `main` only
   while `main`'s HEAD is the tag commit. It then attests the tarball and the desktop
   assets and creates a **draft**
   release with all of them. An existing release for the tag (published or draft)
   stops the run; nothing is overwritten (`--clobber` is gone). A stale draft from a
   failed run is deleted by hand before a re-run.

**Manual run that creates the tag:** a Release Publish run dispatched from `main` for a
missing tag creates it in its `tag` job and pushes it with `RELEASE_PAT` (so Release Gate
runs). That push starts the tag's own Release Publish run, which builds, verifies and
creates the **draft** release; publishing it follows step 5 of
[Release Steps](#release-steps), as for any tag. The
manual run stops after the tag (`build` needs `created != 'true'`), so nothing is built
twice. With an existing tag, or in dry-run, the manual run builds as before.

**Desktop qualification without a release:** run Desktop Build manually on `main`.
It builds all four targets and runs the same verification, uploading
`desktop-release` (installers, updater bundles, signatures, `latest.json`,
`SHA256SUMS`) as an Actions artifact. A Release Publish dry-run does the same for an
existing tag's commit.

**Updater key:** installed apps verify every update against the minisign public key
in `tauri.conf.json` (key ID `F1B0337766BB36BD`, generated 2026-11-17). Its private
key and password are the `TAURI_SIGNING_PRIVATE_KEY` and
`TAURI_SIGNING_PRIVATE_KEY_PASSWORD` repository secrets; the owner keeps an offline
backup. Without that key no update can be signed for installed apps, so losing it
strands every installation on its version. A rotation ships the new public key in an
update signed with the old key. `minisign.test.mjs` pins the key ID, so a swap is a
deliberate change.

**Platform signing:** The updater signature (`TAURI_SIGNING_PRIVATE_KEY`) is required.
Commercial platform signing is currently unavailable and its absence does not block publication.
Document platform signing and any expected OS warnings in the release notes. v1.12.6 Windows
installers lack Authenticode signing, and the macOS apps are signed ad hoc without Developer ID
or notarization.

**Update channels:** the updater reads `releases/latest/download/latest.json`.
GitHub's `latest` is the newest published release that is neither a draft nor a
prerelease, and Release Publish marks every tag with a semver pre-release part
(`v1.12.0-rc.1`, `v1.12.0-1`, ...) as a prerelease. So a stable install is offered
only stable releases, and no installed app is ever offered a prerelease; testers
install one by hand (the manifest step prints a `[WARN]` for it). A prerelease install
moves to the next stable release once that is strictly newer: the app registers
`tauri-plugin-updater` without a custom comparator, and the default offers only a
higher semver (`1.12.0` replaces `1.12.0-rc.1`), so an older release is never offered
as a downgrade. Limitation: the Windows MSI ProductVersion is numeric
(`major.minor.patch.build`, Tauri `bundle.windows.wix.version`), so a non-numeric
pre-release such as `-rc.1` cannot be expressed and the MSI bundling step stops the
desktop build unless that field is set. Desktop prereleases are not supported yet;
stable releases are.

**In-app updates (desktop):** Settings > About shows an update card in the desktop
app only. The app checks once per launch, 15 seconds after start. Local-Only mode and
being offline block every check and download, automatic or manual, because both contact
github.com. Turning Local-Only mode on stops a running download, and `update.rs` mirrors
the mode and refuses as well. Every step is a click: check, download (with Cancel, shown once the native download has started),
install. `tauri-plugin-updater` verifies the download against the updater key before any
byte is kept. A finished download survives leaving the About tab and a later check of
the same version. Checks time out after 30 seconds and downloads after 20 minutes.
Install first saves the latest changes, repeating while changes to the saved state keep arriving (up to five rounds; it compares only what a snapshot writes, `persistedSnapshotInputs`). It stops if that save fails, reports "not saved", or the state never settles: an
edit made after the last save would be lost by the restart, so the install is refused and
the user retries. Right before the process then ends -- the restart on macOS and Linux, the installer taking over on Windows (the plugin's `on_before_exit` hook) -- `update.rs` emits `cannaguide://save-before-restart` and waits up to 10 seconds for `confirm_final_save`, so an edit made while the install ran is normally saved too. If the save does not confirm in time, or the request cannot be sent, the install goes on and that edit can be lost. The card only shows the updater's shared state, so reopening About
during a download, or a newer release found by the startup check, updates it at once. On Windows the installer ends the process from
inside the install command, so there is no later chance to save.

The webview has no permission for the updater plugin's own commands (they would skip
both the question and the save). The app's update commands in `src-tauri/src/update.rs`
are callable by code in the webview, like every app command in Tauri v2, so they are no
security boundary against code running there. That boundary is the webview's content:
the bundled app under its CSP.

**Quit handshake (desktop):** the tray Quit, the close button and Cmd+Q all ask the web
app to save first (`tauri://before-quit`). The app exits when the save has finished
(`confirm_quit`), or after 10 seconds if the web app never answers. A save still running at that point is cut off, so the guarantee is "waits for the save, up to 10 seconds". The listener is
registered before the slower startup work. While an update installs, no quit path may end the process: a new quit, and the confirmation or timeout of a quit that started before the install, are held, because the install ends in a restart (or the Windows installer) with its own final save. If the install fails, the held quit goes on (`QuitGate::install_failed`). After the last state comparison, only the confirmation's round trip remains before the exit; an edit in that window is not covered, for quit as for restart. Before, the tray quit exited after a fixed
250 ms and the close button did not wait at all.

**Manual acceptance of a real update.** Use two updater-capable builds for each applicable
install type. For v1.12.4, the [qualification record](https://github.com/qnbs/CannaGuide-2025/issues/742#issuecomment-7651903160)
covers a real signed DEB update from v1.12.2 and retains the Windows and macOS predecessor-update
deferrals. Use the approved release scope to determine which paths require acceptance.

1. Install the approved baseline on each applicable platform and create some data.
2. Provide the signed candidate and its feed through the qualification setup, or
   build a test bundle with a higher version and serve its `latest.json`
   from a local server that a test build of the baseline points to
   (`plugins.updater.endpoints` through an extra `--config` overlay).
3. In the installed app use Settings > About: check, download, install. The app must
   restart into the new version with all grows, plants and settings intact.
4. Check that a bundle with a tampered signature is refused, that Local-Only mode shows
   the blocked notice instead of contacting the server, and that tray Quit, the close
   button and Cmd+Q keep a change made just before quitting.

For each release, record the baseline, the update result and the recovery outcome for every
path required by the approved scope.

**CI Status Guard:** The build job queries the GitHub Checks API and
requires the CI Status check on the resolved tag commit to be
`success`, including a manual `workflow_dispatch`. A missing or
unsuccessful check aborts the release.

> **History:** Prior to April 2026, `release-publish.yml` used a
> `workflow_run` trigger chained to Release Gate. This was replaced
> with a direct `push: tags` trigger because `workflow_run` caused
> persistent `startup_failure` errors (timing issues, exact name
> matching, permission inheritance).

## Desktop runtime qualification

`scripts/desktop-smoke.mjs` launches the packaged app the way a user would, in isolated
temporary profiles that it removes afterwards (the evidence stays). It passes only when every
check passes:

| Run                | What it proves                                                                                                                                                                                                                                                                                                                                                                                                        |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| first start (held) | native start; the bundled frontend ran and reported over IPC (`frontend_ready`) once its startup writes had settled; native and frontend version; a rendered, visible view (main view, or onboarding as a dialog); a painted app window (Linux screenshot); the window hidden, then a second launch that hands over, exits 0 and shows it again; a quit acknowledged by `confirm_quit` with a successful save, exit 0 |
| restart            | the window-state file from the first run (checked before the restart begins); the state loaded from the saved snapshot (`hydration: snapshot`, not merely found on disk); an acknowledged, saved quit                                                                                                                                                                                                                 |
| concurrent launch  | three rounds of two cold launches at the same moment on a fresh profile: exactly one starts, both exit 0, and the running one shows its window for the other                                                                                                                                                                                                                                                          |

The app cooperates through `apps/desktop/src-tauri/src/startup.rs`. Only with
`CANNAGUIDE_SMOKE_REPORT` set, which the harness does and the app never does, does it write
the startup report, the quit acknowledgement and the hide/restore records next to that file;
it then quits through the normal quit handshake. Without that variable, `frontend_ready` and
`confirm_quit` only print one line each. The report has a fixed schema and no user data: an
error appears only as its class name.

**One instance per profile** has two layers: `tauri-plugin-single-instance` hands a second
launch to the running app, and `instance_lock.rs` takes an exclusive lock on a file in the
app data folder before any window exists, which covers a missing D-Bus session bus (Linux)
and two cold launches at once (macOS). A process that cannot take the lock writes
`.focus-request` next to it and exits; the holder shows its window once it exists. The
single-instance callback uses the same request when its window is not created yet, so a
second launch always makes the running app show its window. Focus is recorded but not
claimed: a window manager may refuse it. The concurrent run tests all of this
in three rounds of two simultaneous cold launches.

**Where it runs (`scripts/desktop-smoke-ci.mjs`, called by Desktop Build):**

- **Desktop Build, every target:** the smoke runs before the bundles are uploaded, so
  `verify` and Release Publish stop on a build that does not start:
    - **Linux:** Ubuntu 24.04 runners qualify the `.deb` through apt and the AppImage through
      FUSE or the extraction fallback. Both run under Xvfb with D-Bus and require a painted window.
      "Measure native ABI floor" records GLIBC, GLIBCXX, CXXABI and GCC requirements from the
      packaged ELF files and enforces the matrix ceilings. It verifies the AppImage's bundled
      WebKitGTK against the build host's ELF build ID and requires 2.52 or newer. The synthetic
      profile smoke (`--newer-profile`) checks that both bundles can open the newer IndexedDB
      form. "Qualify DEB pre-install guard" (`scripts/release/desktop-deb-guard.mjs`) reads the
      built `.deb`: it must declare `libc6 (>= 2.39)` and carry a `preinst` identical to
      `deb-preinstall.sh`. With the real `dpkg` on a private database, an older, unreadable or
      failing glibc query must stop the upgrade before unpacking, with the installed executable,
      package state and the synthetic data sentinel unchanged, and a fresh install must leave nothing; glibc 2.39
      and newer must upgrade. Only `getconf` is stubbed. The result is kept as `deb-guard.json`. It is CI evidence on the candidate with a simulated
      `getconf`; it is not a native old-glibc run, a launch of the previous version or a profile
      migration, and no shipped release is described by it.
    - **Windows:** the NSIS install, then its silent uninstaller, then the MSI install on the
      clean machine, each exit code checked. The MSI program is taken from the MSI's own log
      (`INSTALLDIR`): with an NSIS install present, the MSI reuses that folder.
    - **macOS:** the `.app`. For the x86_64 build on an Apple Silicon runner, Rosetta 2 is
      installed if missing; without it the step fails. An Intel bundle is never qualified
      without a launch.
- **Pull requests that touch the desktop shell, the web app's start or its snapshot
  storage** run `pr-smoke`: an unsigned build with no secrets, on Linux, Windows and Apple
  Silicon. Its bundles (the macOS app as a `.tar.gz` that keeps its permissions) are kept for
  7 days for a check on a real desktop.

**Profile safety:** `scripts/desktop-smoke-ci.mjs` installs system-wide and resets the
Windows app folders, so it refuses to run anywhere but a GitHub-hosted runner. That takes
two independent signals: the runner environment (`GITHUB_ACTIONS=true` and
`RUNNER_ENVIRONMENT=github-hosted`; `CI` alone does not count) and the OS account the
hosted images run as (`runner`, on Windows `runneradmin`). Every deletion goes through
`scripts/desktop-smoke-profile.mjs`, which also refuses a base folder reached through a
link and an app folder that is a link (also a dangling one) or resolves outside its base.
On Windows, the WebView2 log and a redacted process list are kept as evidence only there.

**Lock fallback:** if the profile lock file cannot be opened at all, the app logs it and
starts without the lock; one instance per profile then rests on the single-instance plugin
alone, which on Linux needs a D-Bus session bus.

**Isolation:** on Linux, `HOME` and `XDG_*` point into a temporary profile. On macOS, `HOME`
and `CFFIXED_USER_HOME` do. Windows app folders cannot be redirected, so the harness refuses
to run there outside CI, and CI resets the runner's app folders before each install.

**Local run on a Linux desktop**, with the real display or Xvfb. Your own app data stays
untouched. Run it in its own D-Bus session: on the desktop's session bus, an open
CannaGuide would take over the test's launches (single instance) and no report would be
written.

```bash
dbus-run-session -- node scripts/desktop-smoke.mjs --app /usr/bin/cannaguide-desktop \
  --expect-version X.Y.Z
dbus-run-session -- xvfb-run -a node scripts/desktop-smoke.mjs \
  --app ./CannaGuide-2025_X.Y.Z_amd64.AppImage --appimage --expect-version X.Y.Z --require-screenshot
```

**Not covered:** a real in-app update between two signed releases (manual acceptance
above), first-run OS prompts (SmartScreen, Gatekeeper on a downloaded, quarantined app), and
GPU-specific rendering on hardware other than the runner's.

### Release gate: the AppImage updater after the move to Ubuntu 24.04

The AppImage is built on Ubuntu 24.04 and needs glibc 2.39 or newer (measured, see
[distribution.md](./distribution.md)). The updater cannot tell glibc versions apart. It reads
the `latest.json` entry of the installed install type (`linux-x86_64-appimage`, with
`linux-x86_64` as the AppImage fallback) and replaces the installed AppImage, so an AppImage on
Ubuntu 22.04 or Debian 12 that is offered this build would be replaced by a program that does
not start there. The in-app updater uses `latest.json`. The release manifest enforces a recorded decision: `apps/desktop/updater-policy.json` must set `linuxAppImage` to

- `"omit"`: the AppImage entries are left out of `latest.json`. No installed AppImage is offered
  the build through the in-app updater. The same bytes and signature are published for manual
  use as `.AppImage.bin` and `.AppImage.bin.sig`. The installed AM/AppMan selector that matches
  download URLs ending in `.AppImage` skips this name. Verify the candidate's actual release
  payload against that selector and validate the signatures, checksums and provenance under the
  published names. Check natively that the installed app handles the missing platform entry,
  including usability, requests, saved state and the manual update message.
- `"include"`: the entries are published as before. Choose this only when AppImage users on
  22.04 and Debian 12 must reinstall, the owner accepts that, and the release notes say so in
  their first lines.

For v1.12.3 the owner selected `"omit"`; the checked-in policy omits both AppImage aliases from
the proposed updater manifest. This is a transitional source-policy decision for the draft, not
public-release authorization. Keep the signed DEB entry in the proposed draft manifest only
subject to successful actual signed newer-version updater qualification: the old client's refusal,
authorization and retry behavior, plus a real modern-client update and semantic profile readback.
If any mandatory DEB scenario is unsafe or unknown, publication is blocked pending a new explicit
DEB policy decision. Windows and macOS updater entries remain in the manifest and retain their
qualification requirements. The published v1.12.2 AppImage matrix passed on Ubuntu 22.04 and
24.04 in [Desktop Updater Qualification](https://github.com/qnbs/CannaGuide-2025/actions/runs/48565794921).

A tagless qualification run may still pass `--undecided-updater-policy omit` when no policy has
been selected. Release runs continue to fail closed if the policy is unset or invalid.

### Qualifying `omit`: the published AppImage with DEB retained and AppImage aliases omitted

For v1.12.3, the owner-selected `omit` policy is in effect. The previously published v1.12.2
AppImage passed the synthetic mixed-feed qualification matrix in [run 48630139039](https://github.com/qnbs/CannaGuide-2025/actions/runs/48630139039)
and [run 48647664247](https://github.com/qnbs/CannaGuide-2025/actions/runs/48647664247): all six
jobs per run passed (Ubuntu 22.04 and 24.04 across `omit`, `omit-no-ca` and `control`). In
`omit`, the synthetic feed retains the DEB and representative Windows/macOS entries while
omitting both AppImage aliases;
the client requests no asset. `omit-no-ca` uses the same feed configuration without trusting the
throwaway CA, so TLS fails before any feed or asset HTTP request. The `control` feed includes
both AppImage aliases and serves a deliberately invalid synthetic signature; v1.12.2 downloads
one synthetic AppImage and rejects it with `Invalid encoding in minisign data`, proving the
interception and signature check. These runs establish old-client containment for `omit` and
the corresponding TLS/signature controls against a synthetic feed. They do not qualify actual
signed v1.12.3 draft bytes or the DEB updater lifecycle; both remain mandatory before public
release. The workflow **Desktop Updater
Qualification** (`.github/workflows/desktop-updater-qualification.yml`; it runs on a pull
request that touches its files and on `workflow_dispatch` with the release tag) exercises this
synthetic scenario matrix on Ubuntu 22.04 **and** 24.04. It verifies the published AppImage
digest and a real FUSE mount
before starting the app under Xvfb with a fresh synthetic profile. Missing libraries or an
unusable FUSE mount fail the native job. The app receives an allowlisted environment and
trusts the synthetic HTTPS endpoint through a throwaway CA supplied through `SSL_CERT_FILE`.
The runner's trust store stays untouched.

The harness, display, accessibility service, proxy and app run as the runner user inside
a network namespace without an uplink. A dummy interface gives WebKitGTK an online state.
A kernel routing rule blocks non-local IPv4 destinations. IPv6 has no external route.
Preflight verifies the interface types, GLib's online state and both direct connection failures.
The proxy records CONNECT requests and forwards the updater endpoint to the local feed.
Runner package installation, release downloads and artifact uploads run outside that namespace.
AT-SPI completes onboarding on the first start. The second start uses the saved
profile to reach Settings, About and the update card. Each start ends through the
published client's smoke quit handshake, with a successful save acknowledgement and exit 0.

Three scenarios, each a job per Ubuntu version:

- `omit`: the proposed draft feed keeps `linux-x86_64-deb` and representative Windows/macOS entries, while
  omitting `linux-x86_64-appimage` and `linux-x86_64`. Passing means: the first start stopped
  when asked; the start check left the card quiet (no error before the user acts); the app asked
  for the feed exactly once at startup and once after the manual check, requested no asset, used the
  proxy and only for the updater endpoint, shows the failed-update text after the manual check
  and offers the check again, kept running, lost no saved record, did not migrate its databases,
  and stopped when asked.
- `control`: the same feed with Linux entries and a signature that cannot verify. The app must
  download once and reject the signature with `Invalid encoding in minisign data` on v1.12.2.
- `omit-no-ca`: the startup and manual attempts reach the proxy and reject the certificate,
  yielding TLS alerts and zero HTTP requests at the feed.

What the card shows on a manual check with `omit` (v1.12.2) is a technical error,
`The update failed: None of the fallback platforms [...] were found in the response`. That is
the expected effect of `omit` for an installed AppImage. Qualification checks that the app
stays usable, preserves record keys, IndexedDB metadata and seeded catalog values, and
retains the completed English onboarding. The quit handshake can append state and CRDT
records. The evidence records their digests and row counts as well as both save acknowledgements.
Use a new or empty output directory for each local run. The release notes give the manual migration path.
Release evidence requires the verdicts and artifact IDs for all six FUSE jobs on the same
qualified source head. An explicit local `--extract-and-run` run is a feasibility check.
Qualify AM and AppMan distribution separately because they fetch release assets directly.

## No Automation

This project does **not** use release-please, semantic-release, or similar tools.
Manual releases ensure full control over CHANGELOG quality and release timing.

**History:** release-please was active from v1.3.0-alpha to v1.4.0-alpha.
It was removed in v1.6.0 due to conflicts with the established manual release
workflow (PR #122 accidentally downgraded the version from 1.6.0 to 1.5.0).

## Release History

| Version | Date       | Theme                                                               |
| ------- | ---------- | ------------------------------------------------------------------- |
| v1.9.0  | 2026-07-01 | God-file splits, dbService refactor, AI disclaimers, Privacy Policy |
| v1.7.0  | 2026-04-11 | Voice & Accessibility Edition                                       |
| v1.6.3  | 2026-04-10 | Build Attestation + CycloneDX + Lint Ph5                            |
| v1.6.2  | 2026-04-10 | Release pipeline fix + SLSA L1 provenance                           |
| v1.6.0  | 2026-04-10 | WorkerBus W-02/W-04, CRDT Sync, API Docs                            |
| v1.5.1  | 2026-04-09 | Quality & Polish                                                    |
| v1.5.0  | 2026-04-08 | Multi-Grow, CRDT Sync, Dead Infra Cleanup                           |
| v1.4.1  | 2026-04-06 | Patch release                                                       |
| v1.4.0  | 2026-04-06 | Stable release                                                      |
| v1.3.0  | 2026-04-01 | Beta (alpha -> beta transition)                                     |
