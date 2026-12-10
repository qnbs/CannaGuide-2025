import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, resolve } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

// desktop-build.yml has two failure modes that CI cannot reproduce without the
// hosted macOS runners, so its structure is pinned here.

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const WORKFLOW = readFileSync(resolve(REPO_ROOT, '.github/workflows/desktop-build.yml'), 'utf8')
const CI_WORKFLOW = readFileSync(resolve(REPO_ROOT, '.github/workflows/ci.yml'), 'utf8')
function hasExpectedCommandOutput(result, expected) {
    return (
        result.status === 0 &&
        typeof result.stdout === 'string' &&
        result.stdout.trim() === expected
    )
}

const hasNativeDebHookPrerequisites =
    existsSync('/bin/sh') &&
    spawnSync('dpkg', ['--compare-versions', '2.39', 'ge', '2.39']).status === 0 &&
    hasExpectedCommandOutput(
        spawnSync('sed', ['-n', 's/^glibc239$/ok/p'], {
            encoding: 'utf8',
            input: 'glibc239\n',
        }),
        'ok',
    )
const APPLE_VARS = [
    'APPLE_CERTIFICATE',
    'APPLE_CERTIFICATE_PASSWORD',
    'APPLE_SIGNING_IDENTITY',
    'APPLE_ID',
    'APPLE_PASSWORD',
    'APPLE_TEAM_ID',
]

// The text of one step, from its `- name:` line to the next step.
/** Every step with this name, in every job. */
function stepsNamed(name) {
    const found = []
    let from = 0
    for (;;) {
        const start = WORKFLOW.indexOf(`- name: ${name}\n`, from)
        if (start === -1) return found
        const next = WORKFLOW.indexOf('\n            - name: ', start + 1)
        found.push(WORKFLOW.slice(start, next === -1 ? undefined : next))
        from = start + 1
    }
}

function step(name) {
    const start = WORKFLOW.indexOf(`- name: ${name}\n`)
    assert.notEqual(start, -1, `missing step "${name}"`)
    const next = WORKFLOW.indexOf('\n            - name: ', start + 1)
    return WORKFLOW.slice(start, next === -1 ? undefined : next)
}

test('native DEB hook prerequisite probe rejects missing command output', () => {
    assert.equal(hasExpectedCommandOutput({ status: 0, stdout: null }, 'ok'), false)
    assert.equal(hasExpectedCommandOutput({ status: 1, stdout: 'ok' }, 'ok'), false)
    assert.equal(hasExpectedCommandOutput({ status: 0, stdout: 'ok\n' }, 'ok'), true)
})

test('the desktop build uses only actions the repository policy allows', () => {
    // pnpm/action-setup is not on the allowed-actions list; referencing it made every
    // run fail at startup (v1.8.2-v1.10.0 tags, run 40478116042).
    assert.doesNotMatch(WORKFLOW, /uses:\s*pnpm\/action-setup/)
    assert.match(
        step('Setup Node + install dependencies'),
        /uses: \.\/\.github\/actions\/setup-node-ci/,
    )
})

test('macOS signing values reach only the signed build step, and only with a certificate', () => {
    // An unset secret expands to "", and tauri-bundler starts code signing for any
    // set APPLE_CERTIFICATE, then fails on the keychain import (run 40486452675).
    // Credentials must also not be written to GITHUB_ENV, which would expose them to
    // every later step (CodeAnt review on #625).
    assert.match(WORKFLOW, /HAS_APPLE_CERTIFICATE: \$\{\{ secrets\.APPLE_CERTIFICATE != '' \}\}/)
    assert.doesNotMatch(WORKFLOW, /GITHUB_ENV/)

    const unsigned = step('Build Tauri')
    assert.match(unsigned, /if: runner\.os != 'macOS' \|\| env\.HAS_APPLE_CERTIFICATE != 'true'/)
    for (const name of APPLE_VARS) {
        assert.doesNotMatch(
            unsigned,
            new RegExp(`\\b${name}:`),
            `${name} reaches the unsigned build`,
        )
    }

    const signed = step('Build Tauri (signed macOS)')
    assert.match(signed, /if: runner\.os == 'macOS' && env\.HAS_APPLE_CERTIFICATE == 'true'/)
    for (const name of APPLE_VARS) {
        assert.match(signed, new RegExp(`${name}: \\$\\{\\{ secrets\\.${name} \\}\\}`), name)
    }

    // Both steps run the same build; only the credentials differ.
    const withBlock = (text) => {
        const start = text.indexOf('\n              with:\n')
        assert.notEqual(start, -1, 'build step has no with: block')
        return text.slice(start)
    }
    assert.equal(withBlock(signed), withBlock(unsigned))
    assert.match(withBlock(unsigned), /args: --target \$\{\{ matrix\.target \}\}/)
})

test('updater bundles are built and signed only by Desktop Build, through an overlay', () => {
    // CodeRabbit on #874: with createUpdaterArtifacts in tauri.conf.json, every local
    // `tauri build` demands TAURI_SIGNING_PRIVATE_KEY. The base config leaves it off;
    // Desktop Build merges tauri.updater.conf.json (Tauri merges only platform-named
    // tauri.<os>.conf.json files on its own, so this one applies only when passed).
    const readJson = (file) => JSON.parse(readFileSync(resolve(REPO_ROOT, file), 'utf8'))
    const base = readJson('apps/desktop/src-tauri/tauri.conf.json')
    assert.equal(base.bundle.createUpdaterArtifacts, undefined)
    assert.equal(typeof base.plugins.updater.pubkey, 'string')
    assert.deepEqual(readJson('apps/desktop/src-tauri/tauri.updater.conf.json'), {
        bundle: { createUpdaterArtifacts: true },
    })

    for (const name of ['Build Tauri', 'Build Tauri (signed macOS)']) {
        const text = step(name)
        const projectPath = /projectPath: (\S+)/.exec(text)?.[1]
        const overlay = /--config (\S+)/.exec(text)?.[1]
        assert.equal(projectPath, 'apps/desktop', name)
        // The CLI resolves --config from the script's working directory, projectPath.
        assert.equal(
            resolve(REPO_ROOT, projectPath, overlay ?? ''),
            resolve(REPO_ROOT, 'apps/desktop/src-tauri/tauri.updater.conf.json'),
            `${name} does not load the updater overlay`,
        )
        assert.match(
            text,
            /TAURI_SIGNING_PRIVATE_KEY: \$\{\{ secrets\.TAURI_SIGNING_PRIVATE_KEY \}\}/,
            name,
        )
    }
    // A calling workflow cannot start the release build without the signing key.
    assert.match(WORKFLOW, /TAURI_SIGNING_PRIVATE_KEY:\n\s+required: true\n/)
})

test('macOS builds carry at least an ad-hoc signature, and the webview cannot drive the updater', () => {
    const readJson = (file) => JSON.parse(readFileSync(resolve(REPO_ROOT, file), 'utf8'))
    // Apple silicon requires a code signature for apps downloaded from the internet.
    // Without an Apple certificate, "-" is Tauri's ad-hoc identity (v2.tauri.app,
    // macOS signing, "Ad-Hoc Signing"); users still allow the app once.
    assert.equal(
        readJson('apps/desktop/src-tauri/tauri.conf.json').bundle.macOS.signingIdentity,
        '-',
    )

    // The app updates only through src-tauri/src/update.rs, after the user's consent
    // and a confirmed save. The plugin's own updater commands would skip both, so no
    // capability may grant them to the webview. (App commands stay callable by code
    // in the webview; that is no boundary, see the trust note in update.rs.)
    const dir = 'apps/desktop/src-tauri/capabilities'
    // tauri.conf.json lists capabilities by identifier; a listed one without a file
    // fails the build script ("capability with identifier ... not found").
    const listed = readJson('apps/desktop/src-tauri/tauri.conf.json').app.security.capabilities
    const files = readdirSync(resolve(REPO_ROOT, dir)).map(
        (file) => readJson(`${dir}/${file}`).identifier,
    )
    assert.deepEqual([...listed].sort(), [...files].sort())
    for (const file of readdirSync(resolve(REPO_ROOT, dir))) {
        const permissions = readJson(`${dir}/${file}`).permissions ?? []
        for (const permission of permissions) {
            const id = typeof permission === 'string' ? permission : permission.identifier
            assert.ok(!String(id).startsWith('updater:'), `${file} grants ${id}`)
        }
    }
})

test('every desktop build is launched before its bundles are kept, on PRs too', () => {
    // v1.12.0 compiled, bundled, signed and passed verify, then exited at startup on
    // every platform (PluginInitialization). A runtime smoke now gates the upload.
    const jobBlock = (name) => {
        const start = WORKFLOW.indexOf(`\n    ${name}:\n`)
        assert.notEqual(start, -1, `missing job ${name}`)
        const next = WORKFLOW.slice(start + 1).search(/\n    [a-z-]+:\n/)
        return next === -1 ? WORKFLOW.slice(start) : WORKFLOW.slice(start, start + 1 + next)
    }
    const stepIn = (block, name) => {
        const at = block.indexOf(`- name: ${name}\n`)
        assert.notEqual(at, -1, `missing step ${name}`)
        const next = block.indexOf('\n            - name: ', at + 1)
        return { at, text: next === -1 ? block.slice(at) : block.slice(at, next) }
    }
    const runsTheSmoke =
        /run: node scripts\/desktop-smoke-ci\.mjs --target "\$TARGET" --bundle-dir /

    const build = jobBlock('build')
    const smoke = stepIn(build, 'Runtime smoke')
    const upload = stepIn(build, 'Upload artifacts')
    assert.ok(smoke.at < upload.at, 'smoke runs before the upload')
    assert.match(smoke.text, runsTheSmoke)
    // The step has no continue-on-error: a failed launch fails the job.
    assert.doesNotMatch(smoke.text, /continue-on-error/)

    const pr = jobBlock('pr-smoke')
    assert.match(pr, /if: github\.event_name == 'pull_request'/)
    // CodeRabbit on #881: the PR smoke must block too, and run before its upload.
    const prSmoke = stepIn(pr, 'Runtime smoke')
    const prUpload = stepIn(pr, 'Upload smoke evidence and bundles')
    assert.ok(prSmoke.at < prUpload.at, 'PR smoke before upload')
    assert.match(prSmoke.text, runsTheSmoke)
    assert.doesNotMatch(prSmoke.text, /continue-on-error/)
    assert.doesNotMatch(pr, /secrets\./, 'the pull request smoke reads no secrets')
    assert.doesNotMatch(pr, /tauri\.updater\.conf\.json/, 'no updater bundles, so nothing to sign')
    // No workspace-relative action in the new job (zizmor self-repository ratchet).
    assert.doesNotMatch(pr, /uses: \.\//)
    for (const target of [
        'x86_64-unknown-linux-gnu',
        'x86_64-pc-windows-msvc',
        'aarch64-apple-darwin',
    ]) {
        assert.match(pr, new RegExp(`target: ${target}\\n`), target)
    }

    // A skipped smoke would upload untested bundles (CodeRabbit on #881).
    assert.doesNotMatch(smoke.text, /\n\s+if:/, 'the release smoke step always runs')
    assert.doesNotMatch(prSmoke.text, /\n\s+if:/, 'the PR smoke step always runs')

    const orchestrator = readFileSync(resolve(REPO_ROOT, 'scripts/desktop-smoke-ci.mjs'), 'utf8')
    const fn = (name) => {
        const at = orchestrator.indexOf(`function ${name}(`)
        assert.notEqual(at, -1, `missing ${name}()`)
        // Line comments removed: a flag or a branch that is only commented out is absent.
        return orchestrator
            .slice(at, orchestrator.indexOf('\n}\n', at))
            .replace(/^\s*\/\/.*$/gm, '')
    }
    for (const label of ['-deb', '-appimage', '-nsis', '-msi', '-app']) {
        assert.ok(orchestrator.includes(`\`\${target}${label}\``), label)
    }
    // Fail closed, checked on the branches themselves:
    // - Intel macOS without Rosetta returns failure right after saying so;
    assert.match(fn('macos'), /\[FAIL\] Rosetta 2 unavailable[^\n]*\n[^\n]*\n\s*return false/)
    // - the Linux harness arguments carry --require-screenshot, and both bundles get those;
    assert.match(fn('linuxSmokeArgs'), /return \[[^\]]*'--require-screenshot'[^\]]*\]/)
    assert.match(fn('linux'), /const common = linuxSmokeArgs\(/)
    // - a failed NSIS or MSI install, or NSIS uninstall, returns on the very next line:
    //   the sequence stops, so nothing this run did not install is launched (marking the
    //   run failed and carrying on would not be enough).
    for (const failure of ['NSIS install exited', 'MSI install exited', 'NSIS uninstall:']) {
        assert.match(fn('windows'), new RegExp(`${failure}[^\\n]*\\n\\s*return false\\n`), failure)
    }
    // The orchestrator refuses to run outside a disposable runner (it resets app folders).
    assert.match(orchestrator, /if \(!isDisposableRunner\(\)\) \{/)
    // - and main() turns a failed platform run into exit 1.
    assert.match(orchestrator, /return passed \? 0 : 1/)
})

test('both Linux bundles are built, measured and launched on Ubuntu 24.04', () => {
    const linuxEntry =
        /- platform: (ubuntu-[0-9.]+)\n\s+target: x86_64-unknown-linux-gnu\n(?:\s+artifact: \S+\n)?(?:\s+bundles: \S+\n)?\s+linux_bundles: (\S+)\n/g
    const entries = [...WORKFLOW.matchAll(linuxEntry)].map((match) => [match[1], match[2]])
    assert.deepEqual(
        entries,
        [
            ['ubuntu-24.04', 'appimage'],
            ['ubuntu-24.04', 'deb'],
            ['ubuntu-24.04', 'appimage'],
            ['ubuntu-24.04', 'deb'],
        ],
        'build and pr-smoke, on the same reference system',
    )
    assert.equal((WORKFLOW.match(/platform: ubuntu-/g) ?? []).length, 4, 'no other Linux runner')

    // Each build keeps its own artifact, which the release manifest reads by name.
    for (const artifact of [
        'desktop-x86_64-unknown-linux-gnu-appimage',
        'desktop-x86_64-unknown-linux-gnu-deb',
    ]) {
        assert.match(WORKFLOW, new RegExp(`artifact: ${artifact}\\n`), artifact)
    }
    assert.match(step('Upload artifacts'), /name: \$\{\{ matrix\.artifact \}\}/)

    // The separate Linux package jobs retain distinct Rust caches.
    const caches = WORKFLOW.split('- name: Rust cache\n').slice(1)
    assert.equal(caches.length, 2)
    for (const cache of caches) {
        assert.match(
            cache.slice(0, cache.indexOf('\n\n')),
            /key: \$\{\{ matrix\.linux_bundles \}\}/,
        )
    }
    // Two pr-smoke runs of one pull request do not cancel each other.
    assert.match(
        WORKFLOW,
        /group: desktop-smoke-[^\n]*matrix\.target \}\}-\$\{\{ matrix\.linux_bundles \}\}/,
    )

    // Both copies of the step (release build and pull-request smoke), not only the first.
    const measureSteps = stepsNamed('Measure native ABI floor')
    assert.equal(measureSteps.length, 2, 'the step is in build and in pr-smoke')
    for (const measure of measureSteps) {
        assert.match(measure, /if: runner\.os == 'Linux'/)
        assert.match(measure, /node scripts\/release\/desktop-abi-floor\.mjs "\$\{args\[@\]\}"/)
        assert.match(measure, /--out "desktop-smoke\/abi-floor-\$LINUX_BUNDLES\.json"/)
        assert.match(measure, /MIN_WEBKIT: \$\{\{ matrix\.min_webkit \}\}/)
        assert.match(measure, /MAX_GCC: \$\{\{ matrix\.max_gcc \}\}/)
        assert.match(measure, /args\+=\(--max-gcc "\$MAX_GCC"\)/)
        assert.match(measure, /args\+=\(--min-webkit "\$MIN_WEBKIT"\)/)
        assert.doesNotMatch(measure, /continue-on-error/)
    }
    const measures = WORKFLOW.split('- name: Measure native ABI floor\n').length - 1
    const smokes = WORKFLOW.split('            - name: Runtime smoke\n').length - 1
    assert.equal(measures, smokes, 'every job that runs the smoke measures first')
    for (const part of WORKFLOW.split('\n    pr-smoke:\n')) {
        assert.ok(
            part.indexOf('- name: Measure native ABI floor') <
                part.indexOf('            - name: Runtime smoke\n'),
            'measured before the smoke installs anything',
        )
    }
    // The smoke qualifies only the bundle its runner built.
    assert.equal(
        (WORKFLOW.match(/--bundle-dir "[^"]*" --linux-bundles "\$LINUX_BUNDLES"/g) ?? []).length,
        2,
    )
})

test('a release fails on an unset AppImage updater policy, a qualification run omits the entries', () => {
    const verify = step('Check inventory and signatures, write latest.json')
    assert.match(
        verify,
        /UNDECIDED_UPDATER_POLICY: \$\{\{ inputs\.tag == '' && 'omit' \|\| 'fail' \}\}/,
    )
    assert.match(verify, /--undecided-updater-policy "\$\{UNDECIDED_UPDATER_POLICY\}"/)
})

test('the ABI ceilings are the same in both jobs and the deb declares its libc6 floor', () => {
    // A ceiling that differs between the release build and the pull-request smoke would let
    // a regression pass one of them. The deb's Depends must name the same glibc floor the
    // build is held to, so apt refuses it on a system that is too old instead of installing
    // a program that does not start.
    const ceilings = (bundle) =>
        [
            ...WORKFLOW.matchAll(
                new RegExp(
                    `linux_bundles: ${bundle}\\n((?:\\s+(?:#[^\\n]*|(?:max|min)_\\w+: '[^']+')\\n)+)`,
                    'g',
                ),
            ),
        ].map((match) =>
            match[1]
                .split('\n')
                .map((line) => line.trim())
                .filter((line) => line.startsWith('max_') || line.startsWith('min_'))
                .join(' '),
        )
    for (const bundle of ['appimage', 'deb']) {
        const found = ceilings(bundle)
        assert.equal(found.length, 2, `${bundle}: build and pr-smoke`)
        assert.equal(found[0], found[1], `${bundle}: same ceilings in both jobs`)
        assert.match(found[0], /max_glibc: '\d+\.\d+'/, `${bundle} has a glibc ceiling`)
        assert.match(found[0], /max_gcc: '\d+\.\d+\.\d+'/, `${bundle} has a GCC ceiling`)
    }
    const debGlibc = /max_glibc: '([^']+)'/.exec(ceilings('deb')[0])?.[1]
    const config = JSON.parse(
        readFileSync(resolve(REPO_ROOT, 'apps/desktop/src-tauri/tauri.conf.json'), 'utf8'),
    )
    assert.ok(
        config.bundle.linux.deb.depends.includes(`libc6 (>= ${debGlibc})`),
        `the deb depends on libc6 (>= ${debGlibc})`,
    )
})

test(
    'the DEB pre-install hook refuses incompatible and unknown glibc and permits rollback',
    { skip: !hasNativeDebHookPrerequisites && process.env.GITHUB_ACTIONS !== 'true' },
    (t) => {
        assert.ok(
            hasNativeDebHookPrerequisites,
            'Linux CI must provide /bin/sh, dpkg and sed for the native hook check',
        )
        const config = JSON.parse(
            readFileSync(resolve(REPO_ROOT, 'apps/desktop/src-tauri/tauri.conf.json'), 'utf8'),
        )
        const script = resolve(
            REPO_ROOT,
            'apps/desktop/src-tauri',
            config.bundle.linux.deb.preInstallScript,
        )
        const dir = mkdtempSync(resolve(tmpdir(), 'cannaguide-deb-preinstall-'))
        t.after(() => rmSync(dir, { recursive: true, force: true }))
        writeFileSync(
            resolve(dir, 'getconf'),
            '#!/bin/sh\nprintf "%s\\n" "$TEST_GLIBC"\nexit "${TEST_GETCONF_EXIT:-0}"\n',
            {
                mode: 0o700,
            },
        )
        for (const { runtime, action, expected, getconfExit = 0, missingGetconf = false } of [
            { runtime: 'glibc 2.35', action: 'upgrade', expected: 1 },
            { runtime: 'glibc 2.38', action: 'upgrade', expected: 1 },
            { runtime: 'glibc 2.39', action: 'upgrade', expected: 0 },
            { runtime: 'glibc 2.40', action: 'install', expected: 0 },
            { runtime: 'glibc 2.39~rc1', action: 'upgrade', expected: 1 },
            { runtime: 'glibc 2.39 trailing', action: 'upgrade', expected: 1 },
            { runtime: 'glibc invalid', action: 'install', expected: 1 },
            { runtime: '', action: 'upgrade', expected: 1 },
            { runtime: 'glibc 2.99', action: 'upgrade', expected: 1, getconfExit: 3 },
            { runtime: '', action: 'upgrade', expected: 1, missingGetconf: true },
            { runtime: 'glibc 2.35', action: 'abort-upgrade', expected: 0 },
        ]) {
            const result = spawnSync('/bin/sh', [script, action], {
                env: {
                    PATH: missingGetconf ? resolve(dir, 'missing-bin') : `${dir}:/usr/bin:/bin`,
                    TEST_GLIBC: runtime,
                    TEST_GETCONF_EXIT: String(getconfExit),
                },
                encoding: 'utf8',
                timeout: 5000,
            })
            assert.ifError(result.error)
            assert.equal(result.status, expected, `${action}: ${runtime}`)
            if (expected === 1)
                assert.match(result.stderr, /stopped before replacing installed files/)
        }
    },
)

test('each Linux bundle opens a profile in the newer WebKitGTK format', () => {
    // Both jobs pass the configured expectation to the synthetic profile smoke driver.
    for (const [bundle, expected] of [
        ['appimage', 'opens'],
        ['deb', 'opens'],
    ]) {
        const found = [
            ...WORKFLOW.matchAll(
                new RegExp(
                    `linux_bundles: ${bundle}\\n(?:\\s+#[^\\n]*\\n|\\s+(?:max|min)_\\w+: '[^']+'\\n)*\\s+newer_profile: (\\w+)`,
                    'g',
                ),
            ),
        ].map((match) => match[1])
        assert.deepEqual(found, [expected, expected], `${bundle}: build and pr-smoke`)
    }
    // In each Runtime smoke step the binding and the driver argument go together: without
    // the binding the driver gets an empty value and silently skips the run.
    const smokeSteps = WORKFLOW.split('            - name: Runtime smoke\n')
        .slice(1)
        .map((rest) => rest.split('\n            - name: ')[0])
    assert.equal(smokeSteps.length, 2, 'the build job and the PR job each smoke the bundles')
    for (const text of smokeSteps) {
        assert.match(text, /NEWER_PROFILE: \$\{\{ matrix\.newer_profile \}\}/)
        assert.match(text, /--linux-bundles "\$LINUX_BUNDLES" --newer-profile "\$NEWER_PROFILE"/)
    }
})

test('every desktop script test runs in the CI harness step, so no negative control drops out', () => {
    const harness = CI_WORKFLOW.split(
        '            - name: Governance and harness regression tests\n',
    )[1]?.split('\n            - name: ')[0]
    assert.ok(harness, 'the governance and harness step exists')
    const files = readdirSync(resolve(REPO_ROOT, 'scripts')).filter((file) =>
        /^desktop-.+\.test\.mjs$/.test(file),
    )
    assert.ok(files.length >= 7, `found ${files.length} desktop tests`)
    const listed = new Set(harness.match(/\.\/scripts\/[\w.-]+\.test\.mjs/g))
    for (const file of files) {
        assert.ok(listed.has(`./scripts/${file}`), `${file} is not run by the CI harness step`)
    }
})

test('both jobs qualify the built deb against the pre-install guard before the smoke', () => {
    const jobs = WORKFLOW.split('\n    pr-smoke:\n')
    assert.equal(jobs.length, 2, 'build job and pr-smoke job')
    for (const [index, job] of jobs.entries()) {
        const start = index === 0 ? job.lastIndexOf('\n    build:\n') : 0
        const section = index === 0 ? job.slice(start) : job
        const guardStart = section.indexOf('- name: Qualify DEB pre-install guard\n')
        const smokeStart = section.indexOf('- name: Runtime smoke\n')
        assert.notEqual(guardStart, -1, 'job contains the guard step')
        assert.notEqual(smokeStart, -1, 'job contains the runtime smoke step')
        assert.ok(guardStart < smokeStart, `job ${index + 1} qualifies before runtime smoke`)
        const step = section.slice(
            guardStart,
            section.indexOf('\n            - name: ', guardStart + 1),
        )
        assert.match(step, /if: runner\.os == 'Linux' && matrix\.linux_bundles == 'deb'/)
        assert.match(step, /scripts\/release\/desktop-deb-guard\.mjs --deb "\$deb"/)
        assert.match(step, /--binary cannaguide-desktop/)
        assert.match(step, /--script apps\/desktop\/src-tauri\/deb-preinstall\.sh/)
        assert.match(step, /--min-glibc "\$MAX_GLIBC"/)
        assert.match(step, /desktop-smoke\/deb-guard\.json/)
    }
})

test('changes to the DEB verifier trigger Desktop Build on pull requests', () => {
    const pullRequest = WORKFLOW.split('    pull_request:\n')[1]?.split(
        '\n    workflow_dispatch:\n',
    )[0]
    assert.ok(pullRequest, 'the pull_request trigger exists')
    assert.match(pullRequest, /- 'scripts\/release\/desktop-deb-guard\.mjs'/)
})
