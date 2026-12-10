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
 *   1. the package declares exactly `libc6 (>= <min>)` and carries a `preinst` that is
 *      executable and byte-identical to the repository script;
 *   2. an older glibc, an unreadable glibc and a failing glibc query each stop an upgrade
 *      before unpacking: dpkg exits non-zero with the guard's diagnostic, the installed
 *      executable keeps its bytes and the package stays installed at its old version;
 *   3. a fresh install on such a system installs nothing;
 *   4. a glibc at the floor, and a newer one, let the same package upgrade.
 *
 * Evidence boundary: this is the real dpkg on a private database and install root with only
 * `getconf` replaced through a PATH stub, and `--unpack` (no maintainer script of the package
 * other than `preinst` runs). It proves the guarded unpack behaviour. It does not run a real
 * older glibc, configure dependencies, launch the previous executable or hydrate application
 * data; the marker "profile" is a sentinel, not a migration. Desktop Updater Qualification
 * exercises the previously published AppImage on Ubuntu 22.04/24.04, not this DEB candidate;
 * Desktop Build runs this guard on Ubuntu 24.04. Neither is a native old-glibc or full DEB
 * configure/launch test; that candidate lifecycle qualification remains pending.
 *
 * It needs no root, installs nothing on the machine, and sends nothing anywhere.
 *
 * Usage: desktop-deb-guard.mjs --deb <file> --script <preinstall script> --binary <name in /usr/bin>
 *        [--min-glibc 2.39] [--out <file>]
 * Exit: 0 qualification and report passed, 1 qualification failed, 2 usage error or report
 *       output failed after an otherwise successful qualification.
 */
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
    chmodSync,
    existsSync,
    lstatSync,
    mkdirSync,
    mkdtempSync,
    readdirSync,
    readFileSync,
    readlinkSync,
    rmSync,
    writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import process from 'node:process'
import { pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'

const REFUSAL = /stopped before replacing installed files/
const OLD_VERSION = '0.0.1~guard'
const STRICT_LIBC6 = /^libc6\s*\(>=\s*(\d+)\.(\d+)\)$/
const UNSAFE_PATH_SEGMENTS = new Set(['', '.', '..'])
const INVALID_BINARY_NAMES = new Set(['', '.', '..'])
const EXECUTABLE_MODE_BITS = new Set(['x', 's', 't'])
const REQUIRED_OPTIONS = ['deb', 'script', 'binary']

const compareVersions = (left, right) => {
    const [leftMajor, leftMinor] = left.split('.').map(Number)
    const [rightMajor, rightMinor] = right.split('.').map(Number)
    return leftMajor - rightMajor || leftMinor - rightMinor
}

const immediatelyBelow = (version) => {
    const [major, minor] = version.split('.').map(Number)
    return minor > 0 ? `${major}.${minor - 1}` : `${major - 1}.99`
}

const refusalCasesFor = (minGlibc) => {
    const belowFloor = immediatelyBelow(minGlibc)
    const cases = []
    if (compareVersions('2.35', minGlibc) < 0 && belowFloor !== '2.35') {
        cases.push({ label: 'glibc 2.35 (Ubuntu 22.04)', stub: { output: 'glibc 2.35' } })
    }
    cases.push({
        label: `glibc ${belowFloor} (just below the floor)`,
        stub: { output: `glibc ${belowFloor}` },
    })
    cases.push(
        { label: 'unreadable glibc version', stub: { output: 'musl 1.2' } },
        { label: 'empty glibc version', stub: { output: '' } },
        { label: 'glibc query fails', stub: { exit: 3 } },
        {
            label: 'glibc query fails after a plausible answer',
            stub: { output: 'glibc 2.99', exit: 3 },
        },
    )
    return cases
}

const sha256 = (file) => createHash('sha256').update(readFileSync(file)).digest('hex')

const slug = (text) => text.replace(/\W+/g, '-').toLowerCase()

/** Runs a tool in the C locale; the caller reads `status`, `error` and `signal`. */
const run = (command, args, options = {}) =>
    spawnSync(command, args, {
        encoding: 'utf8',
        timeout: 60_000,
        ...options,
        env: { ...process.env, LC_ALL: 'C', ...options.env },
    })

/** True only when the process started, was not killed and exited with `status`. */
const exitedWith = (result, status) =>
    !result.error && result.signal === null && result.status === status

const describe = (result) => {
    if (result.error) return `spawn error: ${result.error.message}`
    if (result.signal) return `signal ${result.signal}`
    return `exit ${result.status}: ${String(result.stderr ?? '')
        .trim()
        .slice(0, 300)}`
}

const createRecorder = () => {
    const checks = []
    return {
        checks,
        check(name, ok, detail = '') {
            checks.push({ name, ok: Boolean(ok), detail: String(detail) })
            return Boolean(ok)
        },
    }
}

/** A tool that must succeed for the qualification to mean anything; a failure stops it. */
const mustRun = (command, args) => {
    const result = run(command, args)
    if (!exitedWith(result, 0)) throw new Error(`${command} ${args[0]}: ${describe(result)}`)
    return result.stdout
}

/**
 * The libc6 floor of a Depends line as [major, minor], or null unless exactly one dependency
 * is the standalone `libc6 (>= N.N)`. A pre-release suffix such as `2.39~rc1`, trailing text
 * or an alternative (`libc6 (>= 2.39) | other`) is not that dependency.
 */
export const libc6Floor = (depends) => {
    const tokens = String(depends ?? '')
        .split(',')
        .map((token) => token.trim())
        .filter((token) => token.includes('libc6'))
    if (tokens.length !== 1) return null
    const match = STRICT_LIBC6.exec(tokens[0])
    return match ? [Number(match[1]), Number(match[2])] : null
}

const dpkgArgs = ({ admin, root }) => [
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
    return { admin, root }
}

/** `<version>|<status>`, `absent` when dpkg does not know the package; any other failure throws. */
const installedState = (db, packageName) => {
    const result = run('dpkg-query', [
        '--admindir',
        db.admin,
        '-W',
        '-f=${Version}|${db:Status-Abbrev}',
        packageName,
    ])
    if (exitedWith(result, 0)) return result.stdout.trim()
    if (exitedWith(result, 1) && /no packages found matching/.test(result.stderr)) return 'absent'
    throw new Error(`dpkg-query ${packageName}: ${describe(result)}`)
}

/** A `getconf` that prints what a system of another glibc would, then exits as asked. */
const stubGetconf = (dir, { output, exit = 0 }) => {
    mkdirSync(dir, { recursive: true })
    const printed = output === undefined ? '' : `printf '%s\\n' '${output}'\n`
    const file = path.join(dir, 'getconf')
    writeFileSync(file, `#!/bin/sh\n${printed}exit ${exit}\n`, { mode: 0o755 })
    chmodSync(file, 0o755)
    return dir
}

const withStub = (base, label, stub) => ({
    env: {
        PATH: `${stubGetconf(path.join(base, `stub-${slug(label)}`), stub)}:${process.env.PATH}`,
    },
})

/** Package name, version and architecture of the candidate; each must be present. */
const readCandidate = (rec, deb) => {
    const candidate = {}
    for (const [key, name] of [
        ['name', 'Package'],
        ['version', 'Version'],
        ['architecture', 'Architecture'],
    ]) {
        candidate[key] = mustRun('dpkg-deb', ['-f', deb, name]).trim()
    }
    rec.check(
        'the package has a name, version and architecture',
        Object.values(candidate).every(Boolean),
    )
    return candidate
}

const checkDepends = (rec, deb, minGlibc) => {
    const [major, minor] = minGlibc.split('.').map(Number)
    const floor = libc6Floor(mustRun('dpkg-deb', ['-f', deb, 'Depends']))
    return rec.check(
        `Depends declares exactly libc6 (>= ${minGlibc})`,
        floor && floor[0] === major && floor[1] === minor,
        floor ? floor.join('.') : 'no standalone libc6 floor',
    )
}

/** The control archive carries an executable `preinst` identical to the repository script. */
const checkPreinst = (rec, { deb, script, base }) => {
    const control = path.join(base, 'control')
    mustRun('dpkg-deb', ['-e', deb, control])
    const preinst = path.join(control, 'preinst')
    if (!rec.check('the package carries a preinst', existsSync(preinst))) return false
    const info = lstatSync(preinst)
    const regular = rec.check('the preinst is a regular file', info.isFile())
    const executable = rec.check('the preinst is executable', (info.mode & 0o111) !== 0)
    const identical = regular
        ? rec.check(
              'the preinst is byte-identical to the repository script',
              sha256(preinst) === sha256(script),
          )
        : false
    const unexpectedScripts = readdirSync(control).filter((name) =>
        ['postinst', 'prerm', 'postrm', 'config'].includes(name),
    )
    const lifecycleBoundary = rec.check(
        'the package has no additional lifecycle scripts',
        unexpectedScripts.length === 0,
        unexpectedScripts.join(', '),
    )
    return regular && executable && identical && lifecycleBoundary
}

const ARCHIVE_ENTRY = /^([bcdlps-][rwxStTs-]{9})\s+\S+\/\S+\s+\d+\s+\S+\s+\S+\s+(.+)$/

const safeArchivePath = (listedPath) => {
    const pathWithoutLinkTarget = listedPath.split(/\s+->\s+/, 1)[0]
    const relative = pathWithoutLinkTarget.startsWith('./')
        ? pathWithoutLinkTarget.slice(2)
        : pathWithoutLinkTarget
    if (relative.startsWith('/')) return null
    if (relative.includes('\\')) return null
    if (relative.split('/').some((part) => UNSAFE_PATH_SEGMENTS.has(part))) return null
    return relative
}

const binaryNameProblem = (binary) => {
    if (typeof binary !== 'string')
        return 'the expected application binary must be a plain file name'
    if (INVALID_BINARY_NAMES.has(binary))
        return 'the expected application binary must be a plain file name'
    if (binary.includes('/')) return 'the expected application binary must be a plain file name'
    if (binary.includes('\\')) return 'the expected application binary must be a plain file name'
    return null
}

const archiveEntryFor = (line, expected) => {
    const entry = ARCHIVE_ENTRY.exec(line)
    if (!entry) return null
    const [, mode, archivePath] = entry
    if (safeArchivePath(archivePath) !== expected) return null
    return { mode, archivePath }
}

const archiveEntriesFor = (listing, expected) => {
    const matches = []
    for (const line of listing.split(/\r?\n/)) {
        const entry = archiveEntryFor(line, expected)
        if (entry) matches.push(entry)
    }
    return matches
}

const isExecutableMode = (mode) =>
    [mode[3], mode[6], mode[9]].some((bit) => EXECUTABLE_MODE_BITS.has(bit))

/**
 * Selects one expected application entry from `dpkg-deb --contents`. Only the two observed
 * archive spellings are normalized; absolute, repeated-separator and traversal paths are rejected.
 */
export const programFromListing = (listing, binary) => {
    const problem = binaryNameProblem(binary)
    if (problem) return { problem }
    const expected = `usr/bin/${binary}`
    const matches = archiveEntriesFor(listing, expected)
    if (matches.length !== 1) {
        return { problem: `expected one safe ${expected} archive entry, found ${matches.length}` }
    }
    const [{ mode, archivePath }] = matches
    if (mode[0] !== '-') return { problem: `${archivePath} is not a regular file` }
    if (!isExecutableMode(mode)) {
        return { problem: `${archivePath} is not executable` }
    }
    return { file: `/${expected}`, relativePath: expected, archivePath }
}

const extractProgram = (rec, { deb, base, binary }) => {
    const listing = mustRun('dpkg-deb', ['--contents', deb])
    const selected = programFromListing(listing, binary)
    rec.check(
        `the package archive contains the expected executable under /usr/bin`,
        selected.file,
        selected.file ?? selected.problem,
    )
    if (!selected.file) return null

    const extracted = path.join(base, 'candidate-files')
    mkdirSync(extracted)
    mustRun('dpkg-deb', ['-x', deb, extracted])
    const filePath = path.join(extracted, selected.relativePath)
    const info = lstatSync(filePath)
    const regularExecutable = info.isFile() && (info.mode & 0o111) !== 0
    rec.check(
        'the extracted application binary is a regular executable file',
        regularExecutable,
        selected.file,
    )
    return regularExecutable
        ? { file: selected.file, digest: sha256(filePath), archivePath: selected.archivePath }
        : null
}

/** The stand-in for an installed older release: same package, one marker executable. */
const buildInstalledRelease = ({ base, candidate, program }) => {
    const tree = path.join(base, 'old-tree')
    const target = path.join(tree, program)
    mkdirSync(path.dirname(target), { recursive: true })
    writeFileSync(target, '#!/bin/sh\n# installed release, qualification marker\n', {
        mode: 0o755,
    })
    const resource = path.join(tree, 'usr', 'share', 'cannaguide-qualification', 'package-marker')
    mkdirSync(path.dirname(resource), { recursive: true })
    writeFileSync(resource, 'stand-in package resource\n')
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
    mustRun('dpkg-deb', ['--build', tree, out])
    return { oldDeb: out, markerDigest: sha256(target) }
}

/** Snapshot all installed `/usr` payload, excluding dpkg's mutable private database. */
const installedFiles = (db) => {
    const entries = []
    const visit = (directory, relative) => {
        for (const name of readdirSync(directory)) {
            const child = path.join(directory, name)
            const childRelative = path.join(relative, name)
            const info = lstatSync(child)
            const mode = (info.mode & 0o7777).toString(8)
            if (info.isDirectory()) {
                entries.push(`${childRelative}|directory|${mode}`)
                visit(child, childRelative)
            } else if (info.isFile()) {
                entries.push(`${childRelative}|file|${mode}|${sha256(child)}`)
            } else if (info.isSymbolicLink()) {
                entries.push(`${childRelative}|symlink|${mode}|${readlinkSync(child)}`)
            } else {
                throw new Error(`unexpected installed object type: ${childRelative}`)
            }
        }
    }
    const payload = path.join(db.root, 'usr')
    if (existsSync(payload)) visit(payload, 'usr')
    return entries.sort()
}

/** A private database with the stand-in release installed and verified as the old state. */
const installedDatabase = (rec, fixture, name) => {
    const db = freshDatabase(fixture.base, name)
    const install = run('dpkg', [...dpkgArgs(db), '--install', fixture.oldDeb])
    const state = exitedWith(install, 0)
        ? installedState(db, fixture.candidate.name)
        : describe(install)
    const installed = path.join(db.root, fixture.program)
    const ready =
        state === `${OLD_VERSION}|ii` &&
        existsSync(installed) &&
        sha256(installed) === fixture.markerDigest
    rec.check(`the stand-in release is installed before the upgrade: ${name}`, ready, state)
    return ready ? { ...db, installed, files: installedFiles(db) } : null
}

const unpackWith = (fixture, db, label, stub) =>
    run('dpkg', [...dpkgArgs(db), '--unpack', fixture.deb], withStub(fixture.base, label, stub))

/** A refusal is the guard's own diagnostic plus an untouched installed release. */
const checkRefusal = (rec, fixture, db, { label, stub }) => {
    const result = unpackWith(fixture, db, label, stub)
    const refused =
        !result.error &&
        result.signal === null &&
        Number.isInteger(result.status) &&
        result.status !== 0
    rec.check(
        `upgrade is refused with the guard's diagnostic: ${label}`,
        refused && REFUSAL.test(result.stderr ?? ''),
        describe(result),
    )
    rec.check(
        `the installed executable keeps its bytes: ${label}`,
        sha256(db.installed) === fixture.markerDigest,
    )
    rec.check(
        `all installed package files remain unchanged: ${label}`,
        JSON.stringify(installedFiles(db)) === JSON.stringify(db.files),
    )
    const state = installedState(db, fixture.candidate.name)
    rec.check(
        `the package stays installed at its old version: ${label}`,
        state === `${OLD_VERSION}|ii`,
        state,
    )
}

const checkRefusalMatrix = (rec, fixture, minGlibc) => {
    const db = installedDatabase(rec, fixture, 'refusals')
    if (!db) return
    for (const refusal of refusalCasesFor(minGlibc)) checkRefusal(rec, fixture, db, refusal)
    rec.check(
        'persisted application data is untouched by the refusals',
        sha256(fixture.dataFile) === fixture.dataDigest,
    )
}

const checkFreshRefusal = (rec, fixture, minGlibc) => {
    const db = freshDatabase(fixture.base, 'fresh')
    const belowFloor = immediatelyBelow(minGlibc)
    const label = `fresh install on glibc ${belowFloor} (just below the floor)`
    const result = unpackWith(fixture, db, label, { output: `glibc ${belowFloor}` })
    rec.check(
        'a fresh install is refused with the guard diagnostic',
        !result.error &&
            result.signal === null &&
            Number.isInteger(result.status) &&
            result.status !== 0 &&
            REFUSAL.test(result.stderr ?? ''),
        describe(result),
    )
    rec.check(
        'a refused fresh install leaves no file',
        !existsSync(path.join(db.root, fixture.program)),
    )
    const state = installedState(db, fixture.candidate.name)
    rec.check(
        'a refused fresh install leaves no installed package',
        /^absent$|^\|.n$/.test(state),
        state,
    )
    rec.check('a refused fresh install leaves no package files', installedFiles(db).length === 0)
}

const checkAllowedUpgrade = (rec, fixture, version) => {
    const label = `glibc ${version}`
    const db = installedDatabase(rec, fixture, `allowed-${slug(label)}`)
    if (!db) return
    const result = unpackWith(fixture, db, label, { output: label })
    rec.check(`upgrade is allowed: ${label}`, exitedWith(result, 0), describe(result))
    rec.check(
        `the upgrade replaced the executable with the candidate's: ${label}`,
        existsSync(db.installed) && sha256(db.installed) === fixture.candidateDigest,
    )
    const state = installedState(db, fixture.candidate.name)
    rec.check(
        `the candidate is unpacked at its own version: ${label}`,
        state === `${fixture.candidate.version}|iU`,
        state,
    )
    rec.check(
        `application data remains unchanged: ${label}`,
        sha256(fixture.dataFile) === fixture.dataDigest,
    )
}

const checkAllowedUpgrades = (rec, fixture, minGlibc) => {
    const [major, minor] = minGlibc.split('.').map(Number)
    for (const version of [minGlibc, `${major}.${minor + 1}`]) {
        checkAllowedUpgrade(rec, fixture, version)
    }
}

/** Builds what the dpkg stages share: the stand-in release and the sentinel data file. */
const prepareFixture = ({ deb, base, candidate, program }) => {
    const dataFile = path.join(base, 'user-data', 'profile.db')
    mkdirSync(path.dirname(dataFile))
    writeFileSync(dataFile, 'persisted application data (sentinel, not a real profile)')
    return {
        deb,
        base,
        candidate,
        program: program.file,
        candidateDigest: program.digest,
        ...buildInstalledRelease({ base, candidate, program: program.file }),
        dataFile,
        dataDigest: sha256(dataFile),
    }
}

const runStages = (rec, state, { deb, script, minGlibc, binary, base }) => {
    state.candidate = readCandidate(rec, deb)
    const dependsOk = checkDepends(rec, deb, minGlibc)
    const preinstOk = checkPreinst(rec, { deb, script, base })
    const program = extractProgram(rec, { deb, base, binary })
    if (!dependsOk || !preinstOk || !program) return
    state.program = program.file
    const fixture = prepareFixture({ deb, base, candidate: state.candidate, program })
    checkRefusalMatrix(rec, fixture, minGlibc)
    checkFreshRefusal(rec, fixture, minGlibc)
    checkAllowedUpgrades(rec, fixture, minGlibc)
}

export function qualify({ deb, script, minGlibc = '2.39', binary }) {
    const rec = createRecorder()
    const state = { candidate: null, program: null }
    let base
    try {
        base = mkdtempSync(path.join(tmpdir(), 'cannaguide-deb-guard-'))
        runStages(rec, state, { deb, script, minGlibc, binary, base })
    } catch (error) {
        // The checks recorded so far stay in the report next to the cause.
        rec.check('the qualification ran to completion', false, error.message)
    } finally {
        if (base) {
            try {
                rmSync(base, { recursive: true, force: true })
            } catch (error) {
                rec.check('the temporary qualification files were removed', false, error.message)
            }
        }
    }
    return { checks: rec.checks, candidate: state.candidate, program: state.program }
}

const parseOptions = (argv) => {
    const { values } = parseArgs({
        args: argv,
        options: {
            deb: { type: 'string' },
            script: { type: 'string' },
            'min-glibc': { type: 'string', default: '2.39' },
            binary: { type: 'string' },
            out: { type: 'string' },
        },
        strict: true,
    })
    const missing = REQUIRED_OPTIONS.filter((name) => !values[name])
    if (missing.length > 0) throw new Error(`--${missing.join(', --')} are required`)
    if (!/^\d+\.\d+$/.test(values['min-glibc'])) throw new Error('--min-glibc must be N.N')
    for (const file of [values.deb, values.script]) {
        if (!existsSync(file)) throw new Error(`${file} does not exist`)
    }
    return values
}

const writeReport = (values, result) => {
    writeFileSync(
        values.out,
        `${JSON.stringify(
            {
                package: result.candidate,
                applicationBinary: result.program,
                deb: { name: path.basename(values.deb), sha256: sha256(values.deb) },
                minGlibc: values['min-glibc'],
                passed: result.checks.every(({ ok }) => ok),
                evidence:
                    'real dpkg --unpack on a private root with a stubbed getconf; not a native older glibc, a dependency configuration, a launch or an application-data migration',
                checks: result.checks,
            },
            null,
            2,
        )}\n`,
    )
}

const safelyWriteReport = (values, result) => {
    try {
        writeReport(values, result)
        return true
    } catch (error) {
        const message =
            typeof error?.message === 'string' ? error.message : 'unknown report-write error'
        const safeMessage = message.replace(/(['"])[^'"]*\1/g, '<redacted path>').slice(0, 200)
        console.error(`[desktop-deb-guard] could not write --out report: ${safeMessage}`)
        return false
    }
}

export function main(argv = process.argv.slice(2)) {
    let values
    try {
        values = parseOptions(argv)
    } catch (error) {
        console.error(`[desktop-deb-guard] ${error.message}`)
        return 2
    }
    const missing = ['dpkg', 'dpkg-deb', 'dpkg-query'].filter(
        (tool) => !exitedWith(run(tool, ['--version']), 0),
    )
    if (missing.length > 0) {
        console.error(`[desktop-deb-guard] needs ${missing.join(', ')} on PATH`)
        if (values.out) {
            safelyWriteReport(values, {
                candidate: null,
                program: null,
                checks: [
                    {
                        name: 'the qualification tools are available',
                        ok: false,
                        detail: `needs ${missing.join(', ')} on PATH`,
                    },
                ],
            })
        }
        return 1
    }
    const result = qualify({
        deb: path.resolve(values.deb),
        script: path.resolve(values.script),
        minGlibc: values['min-glibc'],
        binary: values.binary,
    })
    for (const { name, ok, detail } of result.checks) {
        const note = ok || !detail ? '' : ` (${detail.trim()})`
        console.log(`${ok ? '[OK]  ' : '[FAIL]'} ${name}${note}`)
    }
    const qualificationPassed = result.checks.every(({ ok }) => ok)
    if (values.out && !safelyWriteReport(values, result)) return qualificationPassed ? 2 : 1
    return qualificationPassed ? 0 : 1
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
    process.exitCode = main()
}
