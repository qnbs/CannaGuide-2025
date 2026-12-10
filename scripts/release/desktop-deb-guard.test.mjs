import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import {
    chmodSync,
    copyFileSync,
    existsSync,
    mkdirSync,
    mkdtempSync,
    readFileSync,
    rmSync,
    writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { delimiter, dirname, join, resolve } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { libc6Floor, programFromListing, qualify } from './desktop-deb-guard.mjs'

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..')
const SCRIPT = resolve(REPO_ROOT, 'apps/desktop/src-tauri/deb-preinstall.sh')
const GUARD = resolve(dirname(fileURLToPath(import.meta.url)), 'desktop-deb-guard.mjs')
const hasDpkg = ['dpkg', 'dpkg-deb', 'dpkg-query'].every(
    (tool) => spawnSync(tool, ['--version']).status === 0,
)
const skipDpkgTests = !hasDpkg && process.env.GITHUB_ACTIONS !== 'true'

const runQualify = (deb, env) => {
    const source = `import { qualify } from ${JSON.stringify(pathToFileURL(GUARD).href)}; process.stdout.write(JSON.stringify(qualify({ deb: ${JSON.stringify(deb)}, script: ${JSON.stringify(SCRIPT)}, binary: 'cannaguide-test' })))`
    return spawnSync(process.execPath, ['--input-type=module', '-e', source], {
        encoding: 'utf8',
        env: { ...process.env, ...env },
        timeout: 60_000,
    })
}

/** A candidate shaped like the Tauri bundle: one executable, a `preinst`, a libc6 floor. */
const createCandidate = (
    dir,
    { depends = 'libc6 (>= 2.39)', preinst = SCRIPT, mode = 0o755, extraScripts = {} },
) => {
    const tree = join(dir, 'candidate-tree')
    mkdirSync(join(tree, 'usr/bin'), { recursive: true })
    writeFileSync(join(tree, 'usr/bin/cannaguide-test'), '#!/bin/sh\necho candidate\n', {
        mode: 0o755,
    })
    mkdirSync(join(tree, 'DEBIAN'))
    writeFileSync(
        join(tree, 'DEBIAN/control'),
        [
            'Package: cannaguide-test',
            'Version: 9.9.9',
            'Architecture: amd64',
            'Maintainer: Test <noreply@invalid>',
            `Depends: ${depends}`,
            'Description: guard test candidate',
            '',
        ].join('\n'),
    )
    if (preinst) {
        copyFileSync(preinst, join(tree, 'DEBIAN/preinst'))
        chmodSync(join(tree, 'DEBIAN/preinst'), mode)
    }
    for (const [name, content] of Object.entries(extraScripts)) {
        writeFileSync(join(tree, `DEBIAN/${name}`), content, { mode: 0o755 })
    }
    const deb = join(dir, 'candidate.deb')
    const built = spawnSync('dpkg-deb', ['--build', tree, deb], {
        encoding: 'utf8',
    })
    return { deb, built }
}

const buildCandidate = (dir, options) => {
    const { deb, built } = createCandidate(dir, options)
    assert.equal(built.status, 0, built.stderr)
    return deb
}

const scratch = (t) => {
    const dir = mkdtempSync(join(tmpdir(), 'cannaguide-deb-guard-test-'))
    t.after(() => rmSync(dir, { recursive: true, force: true }))
    return dir
}

test('the libc6 floor is read from a Depends line', () => {
    assert.deepEqual(libc6Floor('libc6 (>= 2.39), libwebkit2gtk-4.1-0'), [2, 39])
    assert.deepEqual(libc6Floor('libgtk-3-0, libc6 (>= 2.34)'), [2, 34])
    assert.equal(libc6Floor('libgtk-3-0'), null)
    assert.equal(libc6Floor(undefined), null)
    assert.equal(libc6Floor('libc6 (>= 2.39~rc1)'), null)
    assert.equal(libc6Floor('libc6 (>= 2.39) trailing'), null)
    assert.equal(libc6Floor('libc6 (>= 2.39) | libc6t64 (>= 2.39)'), null)
    assert.equal(libc6Floor('libc6 (>= 2.39), libc6 (>= 2.40)'), null)
})

test(
    'the package guard accepts the built candidate and writes scoped evidence',
    { skip: skipDpkgTests },
    (t) => {
        const dir = scratch(t)
        const deb = buildCandidate(dir, {})
        const reportPath = join(dir, 'deb-guard.json')
        const result = spawnSync(
            process.execPath,
            [
                GUARD,
                '--deb',
                deb,
                '--script',
                SCRIPT,
                '--binary',
                'cannaguide-test',
                '--out',
                reportPath,
            ],
            { encoding: 'utf8', timeout: 60_000 },
        )
        assert.ifError(result.error)
        assert.equal(result.status, 0, result.stderr || result.stdout)
        const report = JSON.parse(readFileSync(reportPath, 'utf8'))
        assert.equal(report.passed, true)
        assert.equal(report.applicationBinary, '/usr/bin/cannaguide-test')
        assert.match(report.deb.sha256, /^[a-f0-9]{64}$/)
        assert.match(report.evidence, /stubbed getconf/)
        assert.ok(report.checks.length >= 35, 'the full refusal and positive matrix ran')
        assert.deepEqual(
            report.checks.filter(({ ok }) => !ok),
            [],
        )
    },
)

test(
    'the refusal matrix derives the immediately-below case from the declared floor',
    { skip: skipDpkgTests },
    (t) => {
        const dir = scratch(t)
        const futureScript = join(dir, 'deb-preinstall-2.40.sh')
        const source = readFileSync(SCRIPT, 'utf8')
        assert.ok(source.includes('2.39'))
        writeFileSync(futureScript, source.replaceAll('2.39', '2.40'), { mode: 0o755 })
        const deb = buildCandidate(dir, {
            depends: 'libc6 (>= 2.40)',
            preinst: futureScript,
        })
        const { checks } = qualify({
            deb,
            script: futureScript,
            binary: 'cannaguide-test',
            minGlibc: '2.40',
        })
        assert.ok(
            checks.some(
                ({ name, ok }) =>
                    /upgrade is refused with the guard's diagnostic: glibc 2\.39 \(just below the floor\)/.test(
                        name,
                    ) && ok,
            ),
        )
        assert.deepEqual(
            checks.filter(({ ok }) => !ok),
            [],
        )
    },
)

test('glibc 2.35 is allowed when the configured floor is lower', { skip: skipDpkgTests }, (t) => {
    const dir = scratch(t)
    const lowerScript = join(dir, 'deb-preinstall-2.34.sh')
    const source = readFileSync(SCRIPT, 'utf8')
    assert.ok(source.includes('2.39'))
    writeFileSync(lowerScript, source.replaceAll('2.39', '2.34'), { mode: 0o755 })
    const deb = buildCandidate(dir, {
        depends: 'libc6 (>= 2.34)',
        preinst: lowerScript,
    })
    const { checks } = qualify({
        deb,
        script: lowerScript,
        binary: 'cannaguide-test',
        minGlibc: '2.34',
    })
    assert.ok(checks.some(({ name, ok }) => name === 'upgrade is allowed: glibc 2.35' && ok))
    assert.deepEqual(
        checks.filter(({ ok }) => !ok),
        [],
    )
})

test(
    'qualification fails when a 2.40 package keeps the 2.39 pre-install guard',
    { skip: skipDpkgTests },
    (t) => {
        const dir = scratch(t)
        const deb = buildCandidate(dir, { depends: 'libc6 (>= 2.40)', preinst: SCRIPT })
        const reportPath = join(dir, 'deb-guard.json')
        const result = spawnSync(
            process.execPath,
            [
                GUARD,
                '--deb',
                deb,
                '--script',
                SCRIPT,
                '--binary',
                'cannaguide-test',
                '--min-glibc',
                '2.40',
                '--out',
                reportPath,
            ],
            { encoding: 'utf8', timeout: 60_000 },
        )
        assert.ifError(result.error)
        assert.equal(result.status, 1, result.stderr || result.stdout)
        const report = JSON.parse(readFileSync(reportPath, 'utf8'))
        const boundary = report.checks.find(({ name }) =>
            /upgrade is refused with the guard's diagnostic: glibc 2\.39 \(just below the floor\)/.test(
                name,
            ),
        )
        assert.ok(boundary, 'the immediately-below-floor case ran')
        assert.equal(boundary.ok, false, boundary.detail)
        assert.equal(report.passed, false)
    },
)

test('the archive selector normalizes both dpkg path spellings safely', () => {
    const entry = (mode, file) => `${mode} root/root 40 2026-12-10 15:43 ${file}`
    for (const file of ['./usr/bin/cannaguide-test', 'usr/bin/cannaguide-test']) {
        assert.deepEqual(programFromListing(entry('-rwxr-xr-x', file), 'cannaguide-test'), {
            file: '/usr/bin/cannaguide-test',
            relativePath: 'usr/bin/cannaguide-test',
            archivePath: file,
        })
    }
})

test('the archive selector rejects traversal, unsafe types, non-executable and ambiguous entries', () => {
    const line = (mode, file) => `${mode} root/root 40 2026-12-10 15:43 ${file}`
    for (const file of [
        '/usr/bin/cannaguide-test',
        'usr/bin/../bin/cannaguide-test',
        './usr/bin//cannaguide-test',
        '././usr/bin/cannaguide-test',
    ]) {
        assert.equal(
            programFromListing(line('-rwxr-xr-x', file), 'cannaguide-test').file,
            undefined,
        )
    }
    assert.equal(
        programFromListing(
            line('lrwxrwxrwx', 'usr/bin/cannaguide-test -> elsewhere'),
            'cannaguide-test',
        ).file,
        undefined,
    )
    assert.equal(
        programFromListing(line('-rw-r--r--', 'usr/bin/cannaguide-test'), 'cannaguide-test').file,
        undefined,
    )
    assert.equal(
        programFromListing(
            `${line('-rwxr-xr-x', 'usr/bin/cannaguide-test')}\n${line('-rwxr-xr-x', './usr/bin/cannaguide-test')}`,
            'cannaguide-test',
        ).file,
        undefined,
    )
})

test('a package without the pre-install hook fails', { skip: skipDpkgTests }, (t) => {
    const deb = buildCandidate(scratch(t), { preinst: null })
    const { checks } = qualify({ deb, script: SCRIPT, binary: 'cannaguide-test' })
    assert.ok(checks.some(({ name, ok }) => /carries a preinst/.test(name) && !ok))
})

test('a package whose hook content differs from the source fails', { skip: skipDpkgTests }, (t) => {
    const dir = scratch(t)
    const weak = join(dir, 'weak.sh')
    writeFileSync(weak, '#!/bin/sh\nexit 0\n', { mode: 0o755 })
    const deb = buildCandidate(dir, { preinst: weak })
    const { checks } = qualify({ deb, script: SCRIPT, binary: 'cannaguide-test' })
    assert.ok(checks.some(({ name, ok }) => /byte-identical/.test(name) && !ok))
})

test(
    'a package with an additional lifecycle script is rejected before dpkg runs it',
    { skip: skipDpkgTests },
    (t) => {
        const dir = scratch(t)
        const marker = join(dir, 'unexpected-hook-ran')
        const deb = buildCandidate(dir, {
            extraScripts: { postrm: `#!/bin/sh\ntouch '${marker}'\n` },
        })
        const { checks } = qualify({ deb, script: SCRIPT, binary: 'cannaguide-test' })
        assert.ok(
            checks.some(
                ({ name, ok, detail }) =>
                    /no additional lifecycle scripts/.test(name) && !ok && detail === 'postrm',
            ),
        )
        assert.equal(existsSync(marker), false)
        assert.equal(
            checks.some(({ name }) => /refuses an upgrade|upgrade is allowed/.test(name)),
            false,
        )
    },
)

test(
    'a non-executable pre-install hook is rejected or dpkg-deb rejects its fixture',
    { skip: skipDpkgTests },
    (t) => {
        const dir = scratch(t)
        const { deb, built } = createCandidate(dir, { mode: 0o644 })
        if (built.status !== 0) {
            assert.match(`${built.stderr}\n${built.stdout}`, /preinst|permission|executable|mode/i)
            return
        }
        const { checks } = qualify({ deb, script: SCRIPT, binary: 'cannaguide-test' })
        assert.ok(checks.some(({ name, ok }) => /preinst is executable/.test(name) && !ok))
    },
)

test(
    'a package with a wrong, prerelease, alternative or missing libc6 floor fails',
    { skip: skipDpkgTests },
    (t) => {
        for (const depends of [
            'libc6 (>= 2.34)',
            'libc6 (>= 2.39~rc1)',
            'libc6 (>= 2.39) | libc6t64 (>= 2.39)',
            'libwebkit2gtk-4.1-0',
        ]) {
            const deb = buildCandidate(scratch(t), { depends })
            const { checks } = qualify({ deb, script: SCRIPT, binary: 'cannaguide-test' })
            assert.ok(
                checks.some(({ name, ok }) => /Depends declares/.test(name) && !ok),
                depends,
            )
        }
    },
)

test(
    'dpkg-deb rejects malformed Depends text before the package guard can consume it',
    { skip: skipDpkgTests },
    (t) => {
        const { built } = createCandidate(scratch(t), { depends: 'libc6 (>= 2.39) trailing' })
        assert.notEqual(built.status, 0)
        assert.match(`${built.stderr}\n${built.stdout}`, /Depends.*syntax error/i)
    },
)

test('a package with the exact libc6 floor is accepted', { skip: skipDpkgTests }, (t) => {
    const deb = buildCandidate(scratch(t), { depends: 'libc6 (>= 2.39)' })
    const { checks } = qualify({ deb, script: SCRIPT, binary: 'cannaguide-test' })
    assert.ok(checks.some(({ name, ok }) => /Depends declares/.test(name) && ok))
})

test('qualification records subprocess spawn errors and signals', { skip: skipDpkgTests }, (t) => {
    const dir = scratch(t)
    const deb = buildCandidate(dir, {})
    const emptyPath = join(dir, 'empty-path')
    mkdirSync(emptyPath)

    const missing = runQualify(deb, { PATH: emptyPath })
    assert.ifError(missing.error)
    assert.equal(missing.status, 0, missing.stderr)
    const missingChecks = JSON.parse(missing.stdout).checks
    assert.ok(
        missingChecks.some(
            ({ name, detail }) => /ran to completion/.test(name) && /spawn error/.test(detail),
        ),
    )

    const signalPath = join(dir, 'signal-path')
    mkdirSync(signalPath)
    writeFileSync(join(signalPath, 'dpkg-deb'), '#!/bin/sh\nkill -TERM "$$"\n', { mode: 0o755 })
    chmodSync(join(signalPath, 'dpkg-deb'), 0o755)
    const signaled = runQualify(deb, { PATH: `${signalPath}${delimiter}${process.env.PATH}` })
    assert.ifError(signaled.error)
    assert.equal(signaled.status, 0, signaled.stderr)
    const signalChecks = JSON.parse(signaled.stdout).checks
    assert.ok(
        signalChecks.some(
            ({ name, detail }) => /ran to completion/.test(name) && /signal SIGTERM/.test(detail),
        ),
    )
})

test(
    'a failed report write does not mask a qualification failure',
    { skip: skipDpkgTests },
    (t) => {
        const dir = scratch(t)
        const deb = buildCandidate(dir, { depends: 'libc6 (>= 2.40)', preinst: SCRIPT })
        const result = spawnSync(
            process.execPath,
            [
                GUARD,
                '--deb',
                deb,
                '--script',
                SCRIPT,
                '--binary',
                'cannaguide-test',
                '--min-glibc',
                '2.40',
                '--out',
                join(dir, 'missing-directory', 'deb-guard.json'),
            ],
            { encoding: 'utf8', timeout: 60_000 },
        )
        assert.ifError(result.error)
        assert.equal(result.status, 1, result.stderr)
        assert.match(
            result.stdout,
            /\[FAIL\] upgrade is refused with the guard's diagnostic: glibc 2\.39 \(just below the floor\)/,
        )
        assert.match(
            result.stderr,
            /could not write --out report: ENOENT: no such file or directory/,
        )
        assert.doesNotMatch(result.stderr, /missing-directory/)
        assert.doesNotMatch(result.stderr, /\n\s+at (main|writeReport)/)
    },
)

test(
    'a failed report write after successful qualification returns exit 2',
    { skip: skipDpkgTests },
    (t) => {
        const dir = scratch(t)
        const deb = buildCandidate(dir, {})
        const result = spawnSync(
            process.execPath,
            [
                GUARD,
                '--deb',
                deb,
                '--script',
                SCRIPT,
                '--binary',
                'cannaguide-test',
                '--out',
                join(dir, 'missing-directory', 'deb-guard.json'),
            ],
            { encoding: 'utf8', timeout: 60_000 },
        )
        assert.ifError(result.error)
        assert.equal(result.status, 2, result.stderr)
        assert.match(result.stdout, /^\[OK\]/m)
        assert.doesNotMatch(result.stdout, /^\[FAIL\]/m)
        assert.match(
            result.stderr,
            /could not write --out report: ENOENT: no such file or directory/,
        )
        assert.doesNotMatch(result.stderr, /missing-directory/)
        assert.doesNotMatch(result.stderr, /\n\s+at (main|writeReport)/)
    },
)

test(
    'a failed stand-in install cannot masquerade as an allowed upgrade',
    { skip: skipDpkgTests },
    (t) => {
        const dir = scratch(t)
        const deb = buildCandidate(dir, {})
        const dpkg = process.env.PATH.split(delimiter)
            .map((part) => join(part, 'dpkg'))
            .find(existsSync)
        assert.ok(dpkg, 'the real dpkg executable is available')
        const wrapper = join(dir, 'dpkg-wrapper')
        mkdirSync(wrapper)
        writeFileSync(
            join(wrapper, 'dpkg'),
            `#!/bin/sh\nfor arg do\n    if [ "$arg" = "--install" ]; then printf '%s\\n' 'stand-in install rejected' >&2; exit 42; fi\ndone\nexec '${dpkg}' "$@"\n`,
            { mode: 0o755 },
        )
        chmodSync(join(wrapper, 'dpkg'), 0o755)

        const result = runQualify(deb, { PATH: `${wrapper}${delimiter}${process.env.PATH}` })
        assert.ifError(result.error)
        assert.equal(result.status, 0, result.stderr)
        const checks = JSON.parse(result.stdout).checks
        assert.ok(
            checks.some(
                ({ name, ok }) =>
                    /stand-in release is installed before the upgrade/.test(name) && !ok,
            ),
        )
        assert.ok(checks.some(({ name }) => /fresh install is refused/.test(name)))
        assert.equal(
            checks.some(({ name }) => /upgrade is allowed:/.test(name)),
            false,
        )
    },
)
