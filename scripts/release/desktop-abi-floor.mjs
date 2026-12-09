#!/usr/bin/env node
/**
 * Measures the native ABI floor of a Linux desktop bundle: the newest glibc, libstdc++ and
 * GCC runtime symbol versions any ELF file inside it asks for. A machine older than that
 * floor cannot run the bundle, whatever the distribution's name or the installer says, so
 * the system requirements in the docs are this measurement, not a guess from the runner
 * image (GH #987: the AppImage moves from an Ubuntu 22.04 to an Ubuntu 24.04 build).
 *
 * It also records which WebKitGTK the bundle carries: the ELF build ID of the bundled
 * library is compared with the one of the package installed on the build host, so "the
 * AppImage ships WebKitGTK 2.52" is shown, not assumed. A digest of the file cannot show it:
 * the AppImage bundler strips and patches the library, which changes its bytes (the first
 * measurement found them different) but keeps the build ID.
 *
 * Inputs (any number, repeated per bundle):
 *   --appimage <file>   extracted with the AppImage's own --appimage-extract (no FUSE)
 *   --deb <file>        unpacked with dpkg-deb; its Depends line is recorded
 *   --dir <folder>      an already unpacked tree
 * Options:
 *   --out <file>        write the JSON report
 *   --max-glibc <v>     fail (exit 1) when a bundle needs a newer glibc than v
 *   --max-glibcxx <v>   fail when a bundle needs a newer GLIBCXX than v
 *   --max-cxxabi <v>    fail when a bundle needs a newer CXXABI than v
 *   --max-gcc <v>       fail when a bundle needs a newer GCC (libgcc_s) than v
 *   --min-webkit <v>    fail when an AppImage does not carry the build host's WebKitGTK
 *                       package (by ELF build ID) or that package is older than v
 *
 * Reads files and runs objdump; it changes nothing and sends nothing anywhere. An AppImage is
 * copied into a private work folder and only the copy gets an executable bit; the source
 * file keeps its mode, also when the extraction fails.
 * Exit: 0 measured (and within every ceiling given), 1 a ceiling is exceeded or a bundle
 * could not be read, 2 usage error.
 */
import { spawnSync } from 'node:child_process'
import {
    chmodSync,
    closeSync,
    copyFileSync,
    lstatSync,
    mkdtempSync,
    openSync,
    readdirSync,
    readSync,
    realpathSync,
    rmSync,
    writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import path, { join, relative, resolve } from 'node:path'
import process from 'node:process'
import { pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'

/** The symbol-version families that tie a binary to a minimum system library. */
export const FAMILIES = ['GLIBC', 'GLIBCXX', 'CXXABI', 'GCC']

const ENTRY = /^\s+0x[0-9a-f]+ 0x[0-9a-f]+ \d+ (\S+)\s*$/
const VERSIONED = /^(GLIBCXX|GLIBC|CXXABI|GCC)_(\d+(?:\.\d+)*)$/
/** A tag of one of the families that is not a version: GLIBC_PRIVATE, GLIBC_ABI_DT_RELR, ... */
const FEATURE = /^(?:GLIBCXX|GLIBC|CXXABI|GCC)_(?!\d)\S+$/

/**
 * Loader features (GLIBC_ABI_*) a binary can require, with the first glibc that has them. A
 * glibc without the feature rejects the executable, so each one counts toward the glibc floor.
 * Only a minimum that is documented belongs here; an unknown GLIBC_ABI_* tag fails the
 * measurement instead of being skipped.
 */
export const FEATURE_MINIMUMS = Object.freeze({ GLIBC_ABI_DT_RELR: '2.36' })

const LOADER_FEATURE = /^GLIBC_ABI_/

/** The version names in the "Version References" part of `objdump -p` output. */
export const parseVersionReferences = (text) => {
    const at = text.indexOf('Version References:')
    if (at < 0) return []
    return text
        .slice(at)
        .split('\n')
        .map((line) => ENTRY.exec(line)?.[1])
        .filter(Boolean)
}

/** Numeric, segment by segment: 2.9 < 2.10, 3.4.9 < 3.4.30. */
export const compareVersions = (a, b) => {
    const left = a.split('.').map(Number)
    const right = b.split('.').map(Number)
    for (let i = 0; i < Math.max(left.length, right.length); i++) {
        const diff = (left[i] ?? 0) - (right[i] ?? 0)
        if (diff !== 0) return diff
    }
    return 0
}

/** The family and version a tag requires: a version tag, or a known loader feature. */
const requirementOf = (name) => {
    const match = VERSIONED.exec(name)
    if (match) return { family: match[1], version: match[2] }
    const minimum = FEATURE_MINIMUMS[name]
    return minimum === undefined ? null : { family: 'GLIBC', version: minimum, via: name }
}

/**
 * Per family, the newest version asked for and the first file that asks for it. A loader
 * feature counts as the glibc that introduced it, and names itself in `via`.
 */
export const summarizeFloor = (entries) => {
    const floor = {}
    for (const { file, name } of entries) {
        const required = requirementOf(name)
        if (!required) continue
        const known = floor[required.family]
        if (!known || compareVersions(required.version, known.version) > 0) {
            floor[required.family] = {
                version: required.version,
                file,
                ...(required.via ? { via: required.via } : {}),
            }
        }
    }
    return floor
}

/** Every non-version tag of the families, once, with the first file and its glibc minimum. */
export const summarizeFeatures = (entries) => {
    const features = new Map()
    for (const { file, name } of entries) {
        if (!FEATURE.test(name) || features.has(name)) continue
        features.set(name, { name, file, minimum: FEATURE_MINIMUMS[name] ?? null })
    }
    return [...features.values()]
}

/** Loader features whose glibc minimum is not known: the floor is incomplete without it. */
export const unclassifiedFeatures = (features) =>
    features.filter((feature) => LOADER_FEATURE.test(feature.name) && feature.minimum === null)

/** The ceilings (family -> version) that a measured floor goes above. */
export const exceededCeilings = (floor, ceilings) =>
    Object.entries(ceilings)
        .filter(
            ([family, ceiling]) =>
                floor[family] && compareVersions(floor[family].version, ceiling) > 0,
        )
        .map(([family, ceiling]) => ({ family, ceiling, found: floor[family] }))

const isElf = (file) => {
    const fd = openSync(file, 'r')
    try {
        const head = Buffer.alloc(4)
        return (
            readSync(fd, head, 0, 4, 0) === 4 && head.equals(Buffer.from([0x7f, 0x45, 0x4c, 0x46]))
        )
    } finally {
        closeSync(fd)
    }
}

/** Regular files only; a symlink is never followed, so a loop or an escape cannot happen. */
const regularFiles = (dir) =>
    readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const full = join(dir, entry.name)
        if (entry.isDirectory()) return regularFiles(full)
        return entry.isFile() ? [full] : []
    })

// objdump prints its headings in the user's language ("Versionsreferenzen:" under a German
// locale), so the parser would find nothing and report an empty floor as if it were a result.
const objdumpNames = (file) => {
    const run = spawnSync('objdump', ['-p', file], {
        encoding: 'utf8',
        maxBuffer: 256 * 1024 * 1024,
        env: { ...process.env, LC_ALL: 'C' },
    })
    return run.status === 0 ? parseVersionReferences(run.stdout) : null
}

/** Reads every ELF file under `root`; `unreadable` lists those objdump could not parse. */
export const scanTree = (root) => {
    const entries = []
    const unreadable = []
    let scanned = 0
    for (const file of regularFiles(root)) {
        try {
            if (!isElf(file)) continue
            scanned += 1
            const names = objdumpNames(file)
            if (names === null) unreadable.push(relative(root, file))
            else for (const name of names) entries.push({ file: relative(root, file), name })
        } catch {
            // One file that cannot be opened must not hide the rest of the bundle.
            unreadable.push(relative(root, file))
        }
    }
    return {
        floor: summarizeFloor(entries),
        features: summarizeFeatures(entries),
        scanned,
        unreadable,
    }
}

const BUILD_ID = /Build ID:\s*([0-9a-f]+)/i

/** The GNU build ID in the `readelf -n` notes of an ELF file, or null. */
export const parseBuildId = (text) => BUILD_ID.exec(text)?.[1] ?? null

const buildIdOf = (file) => {
    const notes = spawnSync('readelf', ['-n', file], {
        encoding: 'utf8',
        env: { ...process.env, LC_ALL: 'C' },
    })
    return notes.status === 0 ? parseBuildId(notes.stdout) : null
}

/**
 * The build ID of a path a package listing names, after resolving links; null when the file
 * is not on this machine. A listing can name a file that is gone, and the WebKit comparison
 * is supporting evidence, so that must not abort the measurement of the whole bundle.
 */
export const buildIdOfListed = (file) => {
    try {
        return buildIdOf(realpathSync(file))
    } catch {
        return null
    }
}

const WEBKIT_LIB = /^libwebkit2gtk-4\.1\.so\.0(?:\.\d+)*$/

/**
 * The WebKitGTK library the bundle carries and the same library from the package installed
 * on this machine, by build ID. `identical` is the proof that the bundle holds that package.
 */
export const webkitEvidence = (root, packageName = 'libwebkit2gtk-4.1-0') => {
    const candidates = regularFiles(root).filter((file) => WEBKIT_LIB.test(path.basename(file)))
    // More than one candidate and the library the AppImage loads is not known: not proven.
    const bundled = candidates.length === 1 ? candidates[0] : undefined
    const version = spawnSync('dpkg-query', ['-W', '-f=${Version}', packageName], {
        encoding: 'utf8',
    })
    const listing = spawnSync('dpkg-query', ['-L', packageName], { encoding: 'utf8' })
    const installed =
        listing.status === 0
            ? listing.stdout
                  .split('\n')
                  .map((line) => line.trim())
                  .find((line) => WEBKIT_LIB.test(path.basename(line)))
            : undefined
    const bundledBuildId = bundled ? buildIdOf(bundled) : null
    const hostBuildId = installed ? buildIdOfListed(installed) : null
    return {
        package: packageName,
        hostVersion: version.status === 0 ? version.stdout : null,
        bundledFile: bundled ? relative(root, bundled) : null,
        candidates: candidates.length,
        bundledBuildId,
        hostBuildId,
        identical: bundledBuildId !== null && bundledBuildId === hostBuildId,
    }
}

const run = (command, args, options = {}) =>
    spawnSync(command, args, { encoding: 'utf8', ...options })

const withWorkFolder = (unpackInto) => {
    const work = mkdtempSync(join(tmpdir(), 'abi-floor-'))
    const cleanup = () => rmSync(work, { recursive: true, force: true })
    let unpacked
    try {
        unpacked = unpackInto(work)
    } catch (error) {
        cleanup()
        throw error
    }
    if (!unpacked) {
        cleanup()
        return null
    }
    return { depends: null, ...unpacked, cleanup }
}

const unpackDeb = (file) =>
    withWorkFolder((work) => {
        const root = join(work, 'deb')
        if (run('dpkg-deb', ['-x', resolve(file), root]).status !== 0) return null
        const depends = run('dpkg-deb', ['-f', resolve(file), 'Depends']).stdout?.trim() ?? null
        return { root, depends }
    })

const unpackAppImage = (file) =>
    withWorkFolder((work) => {
        // The source keeps its mode: a download without an executable bit still works, and an
        // artifact is never made more accessible than it was.
        const copy = join(work, 'image.AppImage')
        copyFileSync(resolve(file), copy)
        chmodSync(copy, 0o755)
        if (run(copy, ['--appimage-extract'], { cwd: work }).status !== 0) return null
        const root = join(work, 'squashfs-root')
        return lstatSync(root, { throwIfNoEntry: false }) ? { root } : null
    })

/** Unpacks one bundle; returns { root, depends, cleanup } or null if that fails. */
const unpack = (kind, file) => {
    if (kind === 'dir') {
        return lstatSync(file, { throwIfNoEntry: false })?.isDirectory()
            ? { root: resolve(file), depends: null, cleanup: () => {} }
            : null
    }
    return kind === 'deb' ? unpackDeb(file) : unpackAppImage(file)
}

/** Measures one bundle; returns its report entry or null if it could not be unpacked. */
export const measureBundle = (kind, file) => {
    const unpacked = unpack(kind, file)
    if (!unpacked) return null
    try {
        const { floor, features, scanned, unreadable } = scanTree(unpacked.root)
        const report = { kind, bundle: path.basename(file), scanned, floor, features, unreadable }
        if (unpacked.depends !== null) report.depends = unpacked.depends
        if (kind !== 'deb') report.webkit = webkitEvidence(unpacked.root)
        return report
    } finally {
        unpacked.cleanup()
    }
}

/** The version at the start of a Debian package version ("2.52.6-0ubuntu0.24.04.2" -> 2.52.6). */
const leadingVersion = (text) => /^(?:\d+:)?(\d+(?:\.\d+)*)/.exec(text ?? '')?.[1] ?? null

/**
 * An AppImage must carry the WebKitGTK it was built to carry: the same library as the
 * build host's package (build ID), and that package at least `minimum`. Evidence that is
 * missing counts against the bundle, never for it.
 */
export const webkitFindings = (report, minimum) => {
    if (minimum === undefined || !report.webkit) return []
    if (!report.webkit.identical) {
        return [
            `${report.bundle}: the bundled WebKitGTK is not shown to be the build host's package (build IDs differ or are missing, or the bundle holds more than one WebKitGTK library), so its version is unverified`,
        ]
    }
    const version = leadingVersion(report.webkit.hostVersion)
    if (version === null) return [`${report.bundle}: the WebKitGTK package version is unknown`]
    return compareVersions(version, minimum) < 0
        ? [
              `${report.bundle}: WebKitGTK ${version} is older than the required ${minimum}; the build host's libwebkit2gtk-4.1-0 package is what the AppImage carries, so check the runner image (noble-updates)`,
          ]
        : []
}

export const describe = (report) => {
    const parts = FAMILIES.filter((family) => report.floor[family]).map(
        (family) => `${family} >= ${report.floor[family].version} (${report.floor[family].file})`,
    )
    const webkit = report.webkit
        ? ` webkit=${report.webkit.identical ? (report.webkit.hostVersion ?? 'unknown') : 'unverified'} identical-to-host=${report.webkit.identical}`
        : ''
    return `[INFO] ${report.kind} ${report.bundle}: ${report.scanned} ELF files; ${parts.join('; ')}${webkit}`
}

/** What in a bundle's report must fail the run, as one line each. */
export const findingsOf = (report, ceilings, minWebkit) => [
    ...exceededCeilings(report.floor, ceilings).map(
        (hit) =>
            `${report.bundle} needs ${hit.family} ${hit.found.version} (${hit.found.file}${hit.found.via ? `, ${hit.found.via}` : ''}), above the ceiling ${hit.ceiling}`,
    ),
    ...(report.unreadable.length > 0
        ? [`${report.unreadable.length} ELF file(s) in ${report.bundle} could not be read`]
        : []),
    ...webkitFindings(report, minWebkit),
    ...unclassifiedFeatures(report.features).map(
        (feature) =>
            `${report.bundle}: ${feature.file} requires the loader feature ${feature.name}, whose glibc minimum is not known, so the floor is incomplete`,
    ),
]

/** One bundle's measurement; an error becomes a reason, so later bundles are still measured. */
const attempt = (kind, file) => {
    try {
        const report = measureBundle(kind, file)
        return report ? { report } : { reason: `could not unpack ${kind} ${file}` }
    } catch (error) {
        return { reason: `could not measure ${kind} ${file}: ${error.message}` }
    }
}

const CEILING_OPTIONS = {
    'max-glibc': 'GLIBC',
    'max-glibcxx': 'GLIBCXX',
    'max-cxxabi': 'CXXABI',
    'max-gcc': 'GCC',
}

export function main(argv = process.argv.slice(2)) {
    let values
    try {
        ;({ values } = parseArgs({
            args: argv,
            options: {
                appimage: { type: 'string', multiple: true, default: [] },
                deb: { type: 'string', multiple: true, default: [] },
                dir: { type: 'string', multiple: true, default: [] },
                out: { type: 'string' },
                'max-glibc': { type: 'string' },
                'max-glibcxx': { type: 'string' },
                'max-cxxabi': { type: 'string' },
                'max-gcc': { type: 'string' },
                'min-webkit': { type: 'string' },
            },
            strict: true,
            allowPositionals: false,
        }))
    } catch (error) {
        console.error(`[desktop-abi-floor] ${error.message}`)
        return 2
    }
    const inputs = [
        ...values.appimage.map((file) => ['appimage', file]),
        ...values.deb.map((file) => ['deb', file]),
        ...values.dir.map((file) => ['dir', file]),
    ]
    const ceilings = Object.fromEntries(
        Object.entries(CEILING_OPTIONS)
            .filter(([option]) => values[option] !== undefined)
            .map(([option, family]) => [family, values[option]]),
    )
    const numbers = [
        ...Object.values(ceilings),
        ...(values['min-webkit'] === undefined ? [] : [values['min-webkit']]),
    ]
    if (inputs.length === 0 || numbers.some((v) => !/^\d+(\.\d+)*$/.test(v))) {
        console.error(
            '[desktop-abi-floor] give at least one --appimage/--deb/--dir and numeric ceilings and --min-webkit',
        )
        return 2
    }
    const failures = []
    const bundles = []
    for (const [kind, file] of inputs) {
        const { report, reason } = attempt(kind, file)
        if (!report) {
            failures.push(reason)
            continue
        }
        console.log(describe(report))
        failures.push(...findingsOf(report, ceilings, values['min-webkit']))
        bundles.push(report)
    }
    for (const failure of failures) console.log(`[FAIL] ${failure}`)
    if (values.out) {
        const document = { schema: 1, ceilings, bundles, failures }
        writeFileSync(values.out, `${JSON.stringify(document, null, 2)}\n`)
    }
    return failures.length > 0 ? 1 : 0
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
    process.exitCode = main()
}
