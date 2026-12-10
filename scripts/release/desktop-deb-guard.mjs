#!/usr/bin/env node
/**
 * Qualifies the DEB pre-install guard against the actual candidate package (GH #987, #995).
 *
 * `Depends: libc6 (>= 2.39)` is checked by dpkg only when a package is configured, after its
 * files have replaced the installed ones. The in-app DEB updater installs with `dpkg -i`, so on
 * a system older than glibc 2.39 the dependency alone would leave a half-installed, unusable
 * program. The Tauri `preInstallScript` becomes the package's `preinst`, which dpkg runs before
 * it unpacks. This script proves, on the built package and not on the source script, that
 *
 *   1. the package declares `libc6 (>= <min>)` and carries a `preinst` that is executable and
 *      byte-identical to the repository script;
 *   2. an older glibc, an unreadable glibc and a failing glibc query each stop an upgrade
 *      before unpacking: dpkg exits non-zero, the installed executable keeps its bytes and the
 *      package stays installed at its old version;
 *   3. a fresh install on such a system installs nothing;
 *   4. a glibc at the floor, and a newer one, let the same package upgrade.
 *
 * Everything runs against a private dpkg database and install root in a temporary folder with
 * the real dpkg and `--unpack` (no maintainer script of the package other than `preinst`
 * runs); only `getconf` is replaced, through a PATH stub, to present another glibc. It needs
 * no root, installs nothing on the machine, and sends nothing anywhere.
 *
 * Usage: desktop-deb-guard.mjs --deb <file> --script <preinstall script> [--min-glibc 2.39]
 *        [--out <file>]
 * Exit: 0 every check held, 1 a check failed, 2 usage error.
 */
import { spawnSync } from 'node:child_process'
import {
    chmodSync,
    existsSync,
    mkdirSync,
    mkdtempSync,
    readFileSync,
    rmSync,
    statSync,
    writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import process from 'node:process'
import { pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'
import { createHash } from 'node:crypto'

const REFUSAL = /stopped before replacing installed files/
const OLD_VERSION = '0.0.1~guard'

const sha256 = (file) => createHash('sha256').update(readFileSync(file)).digest('hex')

const run = (command, args, options = {}) =>
    spawnSync(command, args, {
        encoding: 'utf8',
        timeout: 60_000,
        ...options,
        env: { ...process.env, LC_ALL: 'C', ...options.env },
    })

const field = (deb, name) => {
    const result = run('dpkg-deb', ['-f', deb, name])
    return result.status === 0 ? result.stdout.trim() : ''
}

/** `libc6 (>= 2.39)` as a [major, minor] pair, or null when the Depends line has no libc6 floor. */
export const libc6Floor = (depends) => {
    const match = /(?:^|,)\s*libc6\s*\(>=\s*(\d+)\.(\d+)[^)]*\)/.exec(depends ?? '')
    return match ? [Number(match[1]), Number(match[2])] : null
}

const dpkgArgs = (admin, root) => [
    '--admindir',
    admin,
    '--instdir',
    root,
    '--force-not-root',
    '--force-bad-path',
    '--force-script-chrootless',
    '--no-triggers',
    '--log',
    path.join(path.dirname(root), 'dpkg.log'),
]

const freshDatabase = (base, name) => {
    // dpkg wants its database inside the install root, also for the `dpkg --compare-versions`
    // the hook itself runs and which inherits both locations.
    const root = path.join(base, name, 'root')
    const admin = path.join(root, 'var', 'lib', 'dpkg')
    mkdirSync(path.join(admin, 'updates'), { recursive: true })
    mkdirSync(path.join(admin, 'info'), { recursive: true })
    writeFileSync(path.join(admin, 'status'), '')
    writeFileSync(path.join(admin, 'available'), '')
    mkdirSync(root, { recursive: true })
    return { admin, root }
}

const installedState = (admin, packageName) => {
    const result = run('dpkg-query', [
        '--admindir',
        admin,
        '-W',
        '-f=${Version}|${db:Status-Abbrev}',
        packageName,
    ])
    return result.status === 0 ? result.stdout.trim() : 'absent'
}

/** A `getconf` that prints what a system of another glibc would, or fails. */
const stubGetconf = (dir, behaviour) => {
    mkdirSync(dir, { recursive: true })
    const body =
        behaviour.kind === 'fail'
            ? '#!/bin/sh\nexit 3\n'
            : `#!/bin/sh\nprintf '%s\\n' '${behaviour.output}'\n`
    writeFileSync(path.join(dir, 'getconf'), body, { mode: 0o755 })
    chmodSync(path.join(dir, 'getconf'), 0o755)
    return dir
}

/** Builds the stand-in for an installed older release: same package, one marker executable. */
const buildInstalledRelease = ({ base, candidate, probe, marker }) => {
    const tree = path.join(base, 'old-tree')
    const target = path.join(tree, probe)
    mkdirSync(path.dirname(target), { recursive: true })
    writeFileSync(target, marker, { mode: 0o755 })
    mkdirSync(path.join(tree, 'DEBIAN'), { recursive: true })
    writeFileSync(
        path.join(tree, 'DEBIAN', 'control'),
        [
            `Package: ${candidate.name}`,
            `Version: ${OLD_VERSION}`,
            `Architecture: ${candidate.architecture}`,
            'Maintainer: Release qualification <noreply@invalid>',
            'Description: stand-in for an installed older release',
            '',
        ].join('\n'),
    )
    const out = path.join(base, 'old.deb')
    const built = run('dpkg-deb', ['--root-owner-group', '--build', tree, out])
    if (built.status !== 0) throw new Error(`cannot build the stand-in release: ${built.stderr}`)
    return out
}

const CASES = [
    { label: 'glibc 2.35 (Ubuntu 22.04)', stub: { output: 'glibc 2.35' }, allowed: false },
    { label: 'glibc 2.38 (just below the floor)', stub: { output: 'glibc 2.38' }, allowed: false },
    { label: 'unreadable glibc version', stub: { output: 'musl 1.2' }, allowed: false },
    { label: 'empty glibc version', stub: { output: '' }, allowed: false },
    { label: 'glibc query fails', stub: { kind: 'fail' }, allowed: false },
]

export function qualify({ deb, script, minGlibc = '2.39' }) {
    const checks = []
    const check = (name, ok, detail = '') => {
        checks.push({ name, ok: Boolean(ok), detail })
        return Boolean(ok)
    }
    const [wantMajor, wantMinor] = minGlibc.split('.').map(Number)
    const base = mkdtempSync(path.join(tmpdir(), 'cannaguide-deb-guard-'))
    try {
        const candidate = {
            name: field(deb, 'Package'),
            version: field(deb, 'Version'),
            architecture: field(deb, 'Architecture'),
        }
        check(
            'the package has a name, version and architecture',
            Object.values(candidate).every(Boolean),
        )
        const floor = libc6Floor(field(deb, 'Depends'))
        check(
            `Depends declares libc6 (>= ${minGlibc})`,
            floor && floor[0] === wantMajor && floor[1] === wantMinor,
            floor ? floor.join('.') : 'no libc6 floor',
        )

        const control = path.join(base, 'control')
        run('dpkg-deb', ['-e', deb, control])
        const preinst = path.join(control, 'preinst')
        const hasPreinst = existsSync(preinst)
        check('the package carries a preinst', hasPreinst)
        if (hasPreinst) {
            check('the preinst is executable', (statSync(preinst).mode & 0o111) !== 0)
            check(
                'the preinst is byte-identical to the repository script',
                sha256(preinst) === sha256(script),
            )
        }

        const listing = run('dpkg-deb', ['-c', deb]).stdout ?? ''
        const probe = listing
            .split('\n')
            .map(
                (line) => /^-\S+\s+\S+\s+\d+\s+\S+\s+\S+\s+\.(\/usr\/bin\/\S+)\s*$/.exec(line)?.[1],
            )
            .find(Boolean)
        check('the package installs an executable under /usr/bin', probe, probe ?? 'none')
        if (!hasPreinst || !probe || checks.some(({ ok }) => !ok)) return { checks, candidate }

        const extracted = path.join(base, 'candidate-files')
        mkdirSync(extracted)
        run('dpkg-deb', ['-x', deb, extracted])
        const candidateDigest = sha256(path.join(extracted, probe))

        const marker = `#!/bin/sh\n# installed release, qualification marker\n`
        const oldDeb = buildInstalledRelease({ base, candidate, probe, marker })
        const { admin, root } = freshDatabase(base, 'upgrade')
        const dpkg = dpkgArgs(admin, root)
        const installOld = run('dpkg', [...dpkg, '--install', oldDeb])
        check('the stand-in release installs', installOld.status === 0, installOld.stderr)
        const installed = path.join(root, probe)
        const markerDigest = sha256(installed)
        const dataFolder = path.join(base, 'user-data')
        mkdirSync(dataFolder)
        writeFileSync(path.join(dataFolder, 'profile.db'), 'persisted application data')
        const dataDigest = sha256(path.join(dataFolder, 'profile.db'))

        for (const { label, stub } of CASES) {
            const stubs = stubGetconf(path.join(base, `stub-${checks.length}`), stub)
            const result = run('dpkg', [...dpkg, '--unpack', deb], {
                env: { PATH: `${stubs}:${process.env.PATH}` },
            })
            check(`upgrade is refused: ${label}`, result.status !== 0, `exit ${result.status}`)
            check(`the refusal states why: ${label}`, REFUSAL.test(result.stderr ?? ''))
            check(
                `the installed executable keeps its bytes: ${label}`,
                sha256(installed) === markerDigest,
            )
            check(
                `the package stays installed at its old version: ${label}`,
                installedState(admin, candidate.name) === `${OLD_VERSION}|ii`,
                installedState(admin, candidate.name),
            )
        }
        check(
            'persisted application data is untouched by the refusals',
            sha256(path.join(dataFolder, 'profile.db')) === dataDigest,
        )

        const fresh = freshDatabase(base, 'fresh')
        const stubs = stubGetconf(path.join(base, 'stub-fresh'), { output: 'glibc 2.35' })
        const rejected = run('dpkg', [...dpkgArgs(fresh.admin, fresh.root), '--unpack', deb], {
            env: { PATH: `${stubs}:${process.env.PATH}` },
        })
        check('a fresh install is refused on glibc 2.35', rejected.status !== 0)
        check('a refused fresh install leaves no file', !existsSync(path.join(fresh.root, probe)))
        check(
            'a refused fresh install leaves no package record',
            /^absent$|^\|.n$/.test(installedState(fresh.admin, candidate.name)),
            installedState(fresh.admin, candidate.name),
        )

        for (const output of [`glibc ${minGlibc}`, `glibc ${wantMajor}.${wantMinor + 1}`]) {
            const here = freshDatabase(base, `allowed-${output.replace(/\W/g, '')}`)
            run('dpkg', [...dpkgArgs(here.admin, here.root), '--install', oldDeb])
            const stubsOk = stubGetconf(path.join(base, `stub-${output.replace(/\W/g, '')}`), {
                output,
            })
            const result = run('dpkg', [...dpkgArgs(here.admin, here.root), '--unpack', deb], {
                env: { PATH: `${stubsOk}:${process.env.PATH}` },
            })
            check(`upgrade is allowed: ${output}`, result.status === 0, result.stderr)
            check(
                `the upgrade replaced the executable with the candidate's: ${output}`,
                existsSync(path.join(here.root, probe)) &&
                    sha256(path.join(here.root, probe)) === candidateDigest,
            )
        }
        return { checks, candidate, probe }
    } finally {
        rmSync(base, { recursive: true, force: true })
    }
}

export function main(argv = process.argv.slice(2)) {
    let values
    try {
        ;({ values } = parseArgs({
            args: argv,
            options: {
                deb: { type: 'string' },
                script: { type: 'string' },
                'min-glibc': { type: 'string', default: '2.39' },
                out: { type: 'string' },
            },
            strict: true,
        }))
        if (!values.deb || !values.script) throw new Error('--deb and --script are required')
        if (!/^\d+\.\d+$/.test(values['min-glibc'])) throw new Error('--min-glibc must be N.N')
        for (const file of [values.deb, values.script]) {
            if (!existsSync(file)) throw new Error(`${file} does not exist`)
        }
    } catch (error) {
        console.error(`[desktop-deb-guard] ${error.message}`)
        return 2
    }
    const missing = ['dpkg', 'dpkg-deb', 'dpkg-query'].filter(
        (tool) => run(tool, ['--version']).status !== 0,
    )
    if (missing.length > 0) {
        console.error(`[desktop-deb-guard] needs ${missing.join(', ')} on PATH`)
        return 1
    }
    const result = qualify({
        deb: path.resolve(values.deb),
        script: path.resolve(values.script),
        minGlibc: values['min-glibc'],
    })
    for (const { name, ok, detail } of result.checks) {
        console.log(
            `${ok ? '[OK]  ' : '[FAIL]'} ${name}${ok || !detail ? '' : ` (${detail.trim()})`}`,
        )
    }
    const failed = result.checks.filter(({ ok }) => !ok)
    if (values.out) {
        writeFileSync(
            values.out,
            `${JSON.stringify(
                {
                    package: result.candidate,
                    deb: { name: path.basename(values.deb), sha256: sha256(values.deb) },
                    minGlibc: values['min-glibc'],
                    passed: failed.length === 0,
                    checks: result.checks,
                },
                null,
                2,
            )}\n`,
        )
    }
    return failed.length === 0 ? 0 : 1
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
    process.exitCode = main()
}
