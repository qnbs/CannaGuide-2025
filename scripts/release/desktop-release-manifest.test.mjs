import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { test } from 'node:test'

import {
    assetName,
    DESKTOP_TARGETS,
    isPrerelease,
    main,
    planDesktopRelease,
    prereleaseNotice,
} from './desktop-release-manifest.mjs'
import { makeSigner } from './test-signer.mjs'

const VERSION = '1.12.0'
const TAG = 'v1.12.0'

/** Bundle files as tauri-action leaves them (real names, spaces included). */
const LAYOUT = {
    'desktop-x86_64-pc-windows-msvc': {
        'msi/CannaGuide 2025_VER_x64_en-US.msi': true,
        'nsis/CannaGuide 2025_VER_x64-setup.exe': true,
    },
    // Both Linux packages have their own build artifact.
    'desktop-x86_64-unknown-linux-gnu-appimage': {
        'appimage/CannaGuide 2025_VER_amd64.AppImage': true,
    },
    'desktop-x86_64-unknown-linux-gnu-deb': {
        'deb/CannaGuide 2025_VER_amd64.deb': true,
    },
    'desktop-aarch64-apple-darwin': {
        'dmg/CannaGuide 2025_VER_aarch64.dmg': false,
        'macos/CannaGuide 2025.app.tar.gz': true,
    },
    'desktop-x86_64-apple-darwin': {
        'dmg/CannaGuide 2025_VER_x64.dmg': false,
        'macos/CannaGuide 2025.app.tar.gz': true,
    },
}

/** Writes the four build artifacts; files marked true get a `.sig` next to them. */
function makeArtifacts(t, { version = VERSION, signer = makeSigner(), mutate } = {}) {
    const root = mkdtempSync(path.join(tmpdir(), 'cannaguide-desktop-release-'))
    t.after(() => rmSync(root, { recursive: true, force: true }))
    for (const [folder, files] of Object.entries(LAYOUT)) {
        for (const [relative, signed] of Object.entries(files)) {
            const file = path.join(root, 'artifacts', folder, relative.replace('VER', version))
            mkdirSync(path.dirname(file), { recursive: true })
            const bytes = Buffer.from(`${folder}:${relative}`)
            writeFileSync(file, bytes)
            if (signed) writeFileSync(`${file}.sig`, signer.signFile(bytes))
        }
    }
    mutate?.(path.join(root, 'artifacts'))
    return { root, artifactsDir: path.join(root, 'artifacts'), pubkey: signer.pubkey }
}

const plan = (artifactsDir, pubkey, version = VERSION, appImageUpdater = 'include') =>
    planDesktopRelease({
        appImageUpdater,
        artifactsDir,
        version,
        tag: `v${version}`,
        repo: 'qnbs/CannaGuide-2025',
        pubkey,
        notes: 'n',
        now: 'T',
    })

test('a complete, signed build produces normalized assets and latest.json for all four platforms', (t) => {
    const { artifactsDir, pubkey } = makeArtifacts(t)
    const result = plan(artifactsDir, pubkey)

    assert.deepEqual(result.problems, [])
    assert.deepEqual(Object.keys(result.latest.platforms).sort(), [
        'darwin-aarch64',
        'darwin-aarch64-app',
        'darwin-x86_64',
        'darwin-x86_64-app',
        'linux-x86_64',
        'linux-x86_64-appimage',
        'linux-x86_64-deb',
        'windows-x86_64',
        'windows-x86_64-msi',
        'windows-x86_64-nsis',
    ])
    assert.equal(result.latest.version, VERSION)
    assert.equal(
        result.latest.platforms['windows-x86_64'].url,
        `https://github.com/qnbs/CannaGuide-2025/releases/download/${TAG}/CannaGuide-2025_${VERSION}_x64-setup.exe`,
    )
    assert.equal(
        result.latest.platforms['darwin-aarch64'].url,
        `https://github.com/qnbs/CannaGuide-2025/releases/download/${TAG}/CannaGuide-2025_${VERSION}_aarch64.app.tar.gz`,
    )
    const names = result.assets.map(({ name }) => name)
    assert.ok(names.every((name) => !name.includes(' ')))
    assert.ok(names.includes(`CannaGuide-2025_${VERSION}_x64.app.tar.gz.sig`))
    assert.equal(new Set(names).size, names.length)
})

test('the CLI writes the assets, latest.json and SHA256SUMS', (t) => {
    const { root, artifactsDir, pubkey } = makeArtifacts(t)
    const config = path.join(root, 'tauri.conf.json')
    writeFileSync(config, JSON.stringify({ plugins: { updater: { pubkey } } }))
    const policy = path.join(root, 'updater-policy.json')
    writeFileSync(policy, JSON.stringify({ schema: 1, linuxAppImage: 'include' }))
    const out = path.join(root, 'out')

    assert.equal(
        main([
            '--artifacts',
            artifactsDir,
            '--out',
            out,
            '--version',
            VERSION,
            '--tag',
            TAG,
            '--tauri-config',
            config,
            '--updater-policy',
            policy,
        ]),
        0,
    )

    const latest = JSON.parse(readFileSync(path.join(out, 'latest.json'), 'utf8'))
    assert.equal(Object.keys(latest.platforms).length, 10)
    // The app shows this text before an update: more than the name of the version.
    assert.match(latest.notes, /^- \S/m)
    const sums = readFileSync(path.join(out, 'SHA256SUMS'), 'utf8').trim().split('\n')
    assert.ok(sums.some((line) => line.endsWith('  latest.json')))
    assert.ok(sums.every((line) => /^[0-9a-f]{64} {2}\S+$/.test(line)))
})

test('a missing target, installer or updater signature fails the release', (t) => {
    const cases = [
        [
            'no macOS arm64 build',
            (dir) => rmSync(path.join(dir, 'desktop-aarch64-apple-darwin'), { recursive: true }),
            /aarch64-apple-darwin: no build artifact/,
        ],
        [
            'no deb',
            (dir) =>
                rmSync(path.join(dir, 'desktop-x86_64-unknown-linux-gnu-deb'), {
                    recursive: true,
                }),
            /no build artifact \(desktop-x86_64-unknown-linux-gnu-deb\)/,
        ],
        [
            'unsigned NSIS',
            (dir) =>
                rmSync(
                    path.join(
                        dir,
                        'desktop-x86_64-pc-windows-msvc',
                        'nsis',
                        `CannaGuide 2025_${VERSION}_x64-setup.exe.sig`,
                    ),
                ),
            /has no signature/,
        ],
    ]
    for (const [label, mutate, expected] of cases) {
        const { artifactsDir, pubkey } = makeArtifacts(t, { mutate })
        const { problems } = plan(artifactsDir, pubkey)
        assert.ok(
            problems.some((problem) => expected.test(problem)),
            `${label}: ${problems.join('; ')}`,
        )
    }
})

test('a tampered bundle or a signature by another key fails the release', (t) => {
    const tampered = makeArtifacts(t, {
        mutate: (dir) =>
            writeFileSync(
                path.join(
                    dir,
                    'desktop-x86_64-unknown-linux-gnu-appimage',
                    'appimage',
                    `CannaGuide 2025_${VERSION}_amd64.AppImage`,
                ),
                'changed',
            ),
    })
    assert.ok(
        plan(tampered.artifactsDir, tampered.pubkey).problems.some((p) =>
            /does not match the file/.test(p),
        ),
    )

    const foreign = makeArtifacts(t)
    assert.ok(
        plan(foreign.artifactsDir, makeSigner().pubkey).problems.some((p) =>
            /different key id/.test(p),
        ),
    )
})

test('installers built with another version than the release fail it (the 0.1.0 drift)', (t) => {
    const { artifactsDir, pubkey } = makeArtifacts(t, { version: '0.1.0' })
    const { problems } = plan(artifactsDir, pubkey, VERSION)
    assert.ok(problems.some((problem) => /does not carry version 1\.12\.0/.test(problem)))
})

test('asset names are normalized and the macOS bundles become unique per architecture', () => {
    assert.equal(
        assetName('/x/msi/CannaGuide 2025_1.12.0_x64_en-US.msi', '1.12.0', 'x64'),
        'CannaGuide-2025_1.12.0_x64_en-US.msi',
    )
    const arm = assetName(
        '/x/macos/CannaGuide 2025.app.tar.gz',
        '1.12.0',
        DESKTOP_TARGETS['aarch64-apple-darwin'].arch,
    )
    const intel = assetName(
        '/x/macos/CannaGuide 2025.app.tar.gz',
        '1.12.0',
        DESKTOP_TARGETS['x86_64-apple-darwin'].arch,
    )
    assert.notEqual(arm, intel)
})

test('usage errors exit 2', () => {
    const quiet = console.error
    console.error = () => undefined
    try {
        assert.equal(main(['--artifacts', 'a']), 2)
        assert.equal(
            main(['--artifacts', 'a', '--out', 'b', '--version', '1.12', '--tag', 'v1.12']),
            2,
        )
        assert.equal(
            main(['--artifacts', 'a', '--out', 'b', '--version', VERSION, '--tag', 'v9.9.9']),
            2,
        )
    } finally {
        console.error = quiet
    }
})

test('every semver pre-release is a prerelease, stable versions are not', () => {
    for (const version of [
        '1.12.0-rc.1',
        '1.12.0-beta',
        '1.12.0-alpha.2',
        '1.12.0-1',
        '1.12.0-preview.3',
    ]) {
        assert.equal(isPrerelease(version), true, version)
        assert.match(prereleaseNotice(version), /releases\/latest never serves/, version)
    }
    for (const version of ['1.12.0', '2.0.0', 'v1.12.0-rc.1', '1.12']) {
        assert.equal(isPrerelease(version), false, version)
        assert.equal(prereleaseNotice(version), undefined, version)
    }
})

test('the CLI warns for a prerelease and stays quiet for a stable release', (t) => {
    for (const [version, warns] of [
        ['1.12.0-rc.1', true],
        ['1.12.0', false],
    ]) {
        const { root, artifactsDir, pubkey } = makeArtifacts(t, { version })
        const config = path.join(root, 'tauri.conf.json')
        writeFileSync(config, JSON.stringify({ plugins: { updater: { pubkey } } }))
        const policy = path.join(root, 'updater-policy.json')
        writeFileSync(policy, JSON.stringify({ schema: 1, linuxAppImage: 'include' }))
        const warnings = []
        const saved = [console.warn, console.log]
        console.warn = (line) => warnings.push(line)
        console.log = () => undefined
        try {
            const args = ['--artifacts', artifactsDir, '--out', path.join(root, 'out')]
            args.push('--version', version, '--tag', `v${version}`, '--tauri-config', config)
            args.push('--updater-policy', policy)
            assert.equal(main(args), 0, version)
        } finally {
            ;[console.warn, console.log] = saved
        }
        assert.equal(warnings.length, warns ? 1 : 0, version)
        if (warns) assert.match(warnings[0], /^\[WARN\] 1\.12\.0-rc\.1 is a prerelease/)
    }
})

test('Release Publish marks every pre-release tag as a GitHub prerelease', () => {
    // Runs the workflow's own shell snippet: a tag that became the stable release would
    // be what releases/latest -- the updater endpoint -- serves to every installed app.
    const workflow = readFileSync(
        path.join(import.meta.dirname, '../../.github/workflows/release-publish.yml'),
        'utf8',
    )
    const start = workflow.indexOf('PRE_FLAG=""')
    const end = workflow.indexOf('esac', start)
    assert.ok(start !== -1 && end !== -1, 'prerelease flag block not found')
    const snippet = `${workflow.slice(start, end + 'esac'.length)}\nprintf %s "$PRE_FLAG"`
    const flag = (tag) =>
        execFileSync('bash', ['-c', snippet], { env: { TAG: tag }, encoding: 'utf8' })
    for (const tag of ['v1.12.0-rc.1', 'v1.12.0-beta', 'v1.12.0-1', 'v1.12.0-preview.3']) {
        assert.equal(flag(tag), '--prerelease', tag)
    }
    for (const tag of ['v1.12.0', 'v2.0.0']) assert.equal(flag(tag), '', tag)
})

test('deb and MSI installs get their own updater entry; the base entry stays the fallback', (t) => {
    // CodeRabbit on #879: tauri-plugin-updater looks up {os}-{arch}-{bundle_type} first.
    // With only the base entry, a deb install got the AppImage and an MSI install the
    // NSIS setup, which their installers cannot apply.
    const { artifactsDir, pubkey } = makeArtifacts(t)
    const { platforms } = plan(artifactsDir, pubkey).latest
    const base = `https://github.com/qnbs/CannaGuide-2025/releases/download/${TAG}`
    assert.equal(platforms['linux-x86_64-deb'].url, `${base}/CannaGuide-2025_${VERSION}_amd64.deb`)
    assert.equal(
        platforms['windows-x86_64-msi'].url,
        `${base}/CannaGuide-2025_${VERSION}_x64_en-US.msi`,
    )
    assert.deepEqual(platforms['linux-x86_64'], platforms['linux-x86_64-appimage'])
    assert.deepEqual(platforms['windows-x86_64'], platforms['windows-x86_64-nsis'])
    assert.deepEqual(platforms['darwin-aarch64'], platforms['darwin-aarch64-app'])
    assert.notEqual(platforms['linux-x86_64-deb'].signature, platforms['linux-x86_64'].signature)
})

test('the AppImage updater entry needs a recorded policy: undecided fails, omit drops it, include keeps it', (t) => {
    // GH #987: the 24.04 AppImage needs glibc 2.39; the updater would replace an installed
    // AppImage on 22.04 or Debian 12 with it. The policy also protects direct AM selection.
    const { artifactsDir, pubkey } = makeArtifacts(t)
    // null stands for a missing or unreadable policy file (the default parameter would turn
    // undefined into 'include').
    for (const policy of [null, 'undecided', 'maybe']) {
        const { problems } = plan(artifactsDir, pubkey, VERSION, policy)
        assert.equal(problems.length, 1, String(policy))
        assert.match(problems[0], /AppImage updater policy is .*updater-policy\.json/)
    }
    const omitted = plan(artifactsDir, pubkey, VERSION, 'omit')
    assert.deepEqual(omitted.problems, [])
    const { platforms } = omitted.latest
    assert.equal(platforms['linux-x86_64-appimage'], undefined)
    assert.equal(
        platforms['linux-x86_64'],
        undefined,
        'no fallback entry that points at the AppImage',
    )
    assert.ok(platforms['linux-x86_64-deb'], 'the deb entry stays')
    assert.ok(platforms['windows-x86_64'] && platforms['darwin-aarch64'], 'other platforms stay')
    // AM/AppMan's installed selector can only select a URL ending in AppImage.
    const names = omitted.assets.map(({ name }) => name)
    assert.ok(!names.some((name) => /\.AppImage$/i.test(name)))
    assert.ok(names.includes(`CannaGuide-2025_${VERSION}_amd64.AppImage.bin`))
    assert.ok(names.includes(`CannaGuide-2025_${VERSION}_amd64.AppImage.bin.sig`))
    assert.ok(plan(artifactsDir, pubkey, VERSION, 'include').latest.platforms['linux-x86_64'])
})

test('the selected repository policy omits both AppImage aliases and retains signed manual assets', (t) => {
    const { root, artifactsDir, pubkey } = makeArtifacts(t)
    const config = path.join(root, 'tauri.conf.json')
    writeFileSync(config, JSON.stringify({ plugins: { updater: { pubkey } } }))
    const out = path.join(root, 'out')
    const policy = path.join(import.meta.dirname, '../../apps/desktop/updater-policy.json')

    assert.equal(
        main([
            '--artifacts',
            artifactsDir,
            '--out',
            out,
            '--version',
            VERSION,
            '--tag',
            TAG,
            '--tauri-config',
            config,
            '--updater-policy',
            policy,
        ]),
        0,
    )

    const latest = JSON.parse(readFileSync(path.join(out, 'latest.json'), 'utf8'))
    const platforms = latest.platforms
    assert.equal(platforms['linux-x86_64-appimage'], undefined)
    assert.equal(platforms['linux-x86_64'], undefined)
    assert.ok(platforms['linux-x86_64-deb'])
    assert.ok(platforms['windows-x86_64'] && platforms['darwin-aarch64'])
    const imageName = `CannaGuide-2025_${VERSION}_amd64.AppImage.bin`
    const sums = readFileSync(path.join(out, 'SHA256SUMS'), 'utf8')
    assert.ok(sums.includes(`  ${imageName}\n`))
    assert.ok(sums.includes(`  ${imageName}.sig\n`))
})

test('a qualification run may omit an unset AppImage updater policy; a release never does', (t) => {
    const { root, artifactsDir, pubkey } = makeArtifacts(t)
    const config = path.join(root, 'tauri.conf.json')
    writeFileSync(config, JSON.stringify({ plugins: { updater: { pubkey } } }))
    const policy = path.join(root, 'updater-policy.json')
    writeFileSync(policy, JSON.stringify({ schema: 1, linuxAppImage: 'undecided' }))
    const run = (out, ...extra) => {
        const saved = [console.warn, console.log, console.error]
        const lines = []
        console.warn = (line) => lines.push(line)
        console.log = () => undefined
        console.error = () => undefined
        try {
            const args = ['--artifacts', artifactsDir, '--out', path.join(root, out)]
            args.push('--version', VERSION, '--tag', TAG, '--tauri-config', config)
            args.push('--updater-policy', policy, ...extra)
            return { status: main(args), lines }
        } finally {
            ;[console.warn, console.log, console.error] = saved
        }
    }
    assert.equal(run('release').status, 1)
    assert.equal(run('bad', '--undecided-updater-policy', 'maybe').status, 2)
    const qualification = run('qual', '--undecided-updater-policy', 'omit')
    assert.equal(qualification.status, 0)
    assert.ok(qualification.lines.some((line) => /updater policy is not set/.test(line)))
    const latest = JSON.parse(readFileSync(path.join(root, 'qual', 'latest.json'), 'utf8'))
    assert.equal(latest.platforms['linux-x86_64-appimage'], undefined)
    assert.ok(latest.platforms['linux-x86_64-deb'])
    const name = `CannaGuide-2025_${VERSION}_amd64.AppImage.bin`
    const sums = readFileSync(path.join(root, 'qual', 'SHA256SUMS'), 'utf8')
    const appImage = path.join(
        artifactsDir,
        'desktop-x86_64-unknown-linux-gnu-appimage',
        'appimage',
        `CannaGuide 2025_${VERSION}_amd64.AppImage`,
    )
    assert.deepEqual(readFileSync(path.join(root, 'qual', name)), readFileSync(appImage))
    assert.deepEqual(
        readFileSync(path.join(root, 'qual', `${name}.sig`)),
        readFileSync(`${appImage}.sig`),
    )
    assert.ok(sums.includes(`  ${name}\n`))
    assert.ok(sums.includes(`  ${name}.sig\n`))
})

test('an unsigned deb fails the release, like any updater bundle', (t) => {
    const { artifactsDir, pubkey } = makeArtifacts(t, {
        mutate: (dir) =>
            rmSync(
                path.join(
                    dir,
                    'desktop-x86_64-unknown-linux-gnu-deb',
                    'deb',
                    `CannaGuide 2025_${VERSION}_amd64.deb.sig`,
                ),
            ),
    })
    const { problems } = plan(artifactsDir, pubkey)
    assert.ok(
        problems.some((problem) => /amd64\.deb has no signature/.test(problem)),
        problems.join('; '),
    )
})
