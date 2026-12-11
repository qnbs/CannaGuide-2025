#!/usr/bin/env node
/**
 * Release SBOMs, one per shipped product (GH #742).
 *
 *   finalize-web  --in <pnpm sbom output> --out <file> --version <x.y.z>
 *   merge-desktop --cargo <cargo-cyclonedx output> --web <pnpm sbom output>
 *                 --out <file> --version <x.y.z>
 *   license-inventory --web <file> --desktop <file> --out <file>
 *   validate      --file <sbom> --product web|desktop --version <x.y.z>
 *                 [--cargo-lock <Cargo.lock>]
 *
 * The PWA SBOM is the production dependency graph of @cannaguide/web
 * (`pnpm sbom --prod`). The desktop SBOM is the Rust crate graph of
 * cannaguide-desktop (`cargo cyclonedx`, licenses from crate metadata) plus the
 * bundled frontend's production graph. Neither contains CI workflows, dev or
 * test tooling, or tool binaries that happen to sit in the checkout.
 *
 * `validate` fails closed: a release SBOM that is not about the product, the
 * version or the dependency set it claims stops the release. It checks the
 * structure this pipeline relies on; the CycloneDX JSON schema itself is
 * checked separately with cyclonedx-cli.
 */
import { randomUUID } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

export const WEB_PURL_PREFIX = 'pkg:npm/%40cannaguide/web@'
export const DESKTOP_CRATE = 'cannaguide-desktop'
export const SUPPLIER = { name: 'qnbs', url: ['https://github.com/qnbs/CannaGuide-2025'] }
const SPEC_VERSIONS = new Set(['1.5', '1.6', '1.7'])
const SERIAL = /^urn:uuid:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** Build, lint and test tools: never part of a shipped product. */
export const DEV_TOOLS = new Set([
    'vitest',
    'eslint',
    'prettier',
    'vite',
    'turbo',
    'husky',
    'playwright',
    '@playwright/test',
    'typescript-eslint',
    '@stryker-mutator/core',
    'lint-staged',
])

/** The thresholds a release SBOM must meet, per product. */
export const LIMITS = {
    web: { minComponents: 100, minLicenseShare: 0.8, purlTypes: ['npm'] },
    desktop: {
        minNpmComponents: 100,
        minCargoShareOfLock: 0.8,
        minCargoLicenseShare: 0.95,
        purlTypes: ['cargo', 'npm'],
    },
}

const purlType = (purl) => /^pkg:([a-z0-9.+-]+)\//i.exec(purl ?? '')?.[1]?.toLowerCase()

const hasLicense = (component) =>
    Array.isArray(component.licenses) &&
    component.licenses.some(
        (entry) => entry?.expression || entry?.license?.id || entry?.license?.name,
    )

const share = (part, whole) => (whole === 0 ? 0 : part / whole)

/** Number of `[[package]]` entries in a Cargo.lock. */
export const countCargoLockPackages = (text) =>
    (String(text).match(/^\[\[package\]\]\s*$/gm) ?? []).length

/** The PWA SBOM: pnpm's output, named and typed as the shipped application. */
export const finalizeWebSbom = (bom, { version }) => {
    const component = bom?.metadata?.component
    if (!component?.purl?.startsWith(WEB_PURL_PREFIX)) {
        throw new Error(`[FAIL] not the @cannaguide/web SBOM: ${component?.purl ?? 'no root purl'}`)
    }
    if (component.version !== version) {
        throw new Error(`[FAIL] web SBOM is for ${component.version}, the release is ${version}`)
    }
    return {
        ...bom,
        metadata: {
            ...bom.metadata,
            supplier: SUPPLIER,
            component: {
                ...component,
                type: 'application',
                description: 'CannaGuide 2025 web app (offline-first PWA)',
                supplier: SUPPLIER,
            },
        },
    }
}

const toolComponents = (tools) => {
    if (!tools) return []
    if (Array.isArray(tools)) {
        return tools.map(({ name, version, vendor }) => ({
            type: 'application',
            name,
            ...(version ? { version } : {}),
            ...(vendor ? { publisher: vendor } : {}),
        }))
    }
    return Array.isArray(tools.components) ? tools.components : []
}

const mergeDependencies = (lists) => {
    const byRef = new Map()
    for (const entry of lists.flat()) {
        if (!entry?.ref) continue
        const seen = byRef.get(entry.ref) ?? new Set()
        for (const dep of entry.dependsOn ?? []) seen.add(dep)
        byRef.set(entry.ref, seen)
    }
    return [...byRef].map(([ref, deps]) => ({ ref, dependsOn: [...deps] }))
}

/** CycloneDX 1.5 uses `author` (string); newer pnpm SBOMs emit `authors` (objects). */
const componentForCycloneDx15 = (component) => {
    const { authors = [], ...compatible } = component
    if (!Array.isArray(authors) || authors.length === 0) return compatible
    const names = [compatible.author, ...authors.map((author) => author?.name)]
        .filter((name) => typeof name === 'string' && name.trim())
        .map((name) => name.trim())
    return names.length > 0 ? { ...compatible, author: [...new Set(names)].join(', ') } : compatible
}

const validateDesktopInputs = (cargoBom, webBom, version) => {
    const root = cargoBom?.metadata?.component
    if (root?.name !== DESKTOP_CRATE) {
        throw new Error(
            `[FAIL] not the ${DESKTOP_CRATE} SBOM: ${root?.name ?? 'no root component'}`,
        )
    }
    if (root.version !== version) {
        throw new Error(`[FAIL] desktop SBOM is for ${root.version}, the release is ${version}`)
    }
    if (cargoBom.specVersion !== webBom?.specVersion) {
        throw new Error(
            `[FAIL] spec versions differ: cargo ${cargoBom.specVersion}, web ${webBom?.specVersion}`,
        )
    }
    return root
}

const mergeComponents = (cargoComponents, webRoot, webComponents) => {
    const components = []
    const byRef = new Map()
    for (const source of [...cargoComponents, webRoot, ...webComponents]) {
        const component = componentForCycloneDx15(source)
        const ref = component['bom-ref']
        if (!ref) {
            throw new Error(`[FAIL] component ${component.name ?? '<unnamed>'} has no bom-ref`)
        }
        const previous = byRef.get(ref)
        if (previous) {
            if (JSON.stringify(previous) !== JSON.stringify(component)) {
                throw new Error(`[FAIL] conflicting components share bom-ref ${ref}`)
            }
            continue
        }
        byRef.set(ref, component)
        components.push(component)
    }
    return components
}

const validateSbomIdentity = (bom, { product, version }, fail) => {
    if (bom?.bomFormat !== 'CycloneDX') fail('bomFormat is not CycloneDX')
    if (!SPEC_VERSIONS.has(bom?.specVersion)) fail(`unsupported specVersion ${bom?.specVersion}`)
    if (!SERIAL.test(bom?.serialNumber ?? '')) fail('serialNumber is not a urn:uuid')

    const root = bom?.metadata?.component
    if (!root) fail('metadata.component is missing')
    if (root && root.type !== 'application') fail(`root type is ${root.type}, not application`)
    if (root && root.version !== version) fail(`root version ${root.version} is not ${version}`)
    if (product === 'web' && root?.purl !== `${WEB_PURL_PREFIX}${version}`) {
        fail(`root purl ${root?.purl} is not ${WEB_PURL_PREFIX}${version}`)
    }
    if (product === 'desktop' && root?.name !== DESKTOP_CRATE) {
        fail(`root name ${root?.name} is not ${DESKTOP_CRATE}`)
    }
    return root
}

const collectComponentStats = (components, root, limits, fail) => {
    const refs = new Set(root?.['bom-ref'] ? [root['bom-ref']] : [])
    const byType = {}
    const licensed = {}
    for (const component of components) {
        if (typeof component?.name !== 'string' || !component.name) {
            fail('a component has no name')
            continue
        }
        const ref = component['bom-ref']
        if (!ref) fail(`component ${component.name} has no bom-ref`)
        else if (refs.has(ref)) fail(`duplicate bom-ref ${ref}`)
        else refs.add(ref)
        if (DEV_TOOLS.has(component.name)) fail(`dev tool in the product SBOM: ${component.name}`)
        const type = purlType(component.purl)
        if (!type || !limits.purlTypes.includes(type)) {
            fail(`component ${component.name} has purl type ${type ?? 'none'}`)
            continue
        }
        byType[type] = (byType[type] ?? 0) + 1
        if (hasLicense(component)) licensed[type] = (licensed[type] ?? 0) + 1
    }
    return { refs, byType, licensed }
}

const validateDependencyReferences = (dependencies, refs, fail) => {
    for (const entry of dependencies) {
        if (!refs.has(entry.ref)) fail(`dependency entry for unknown ref ${entry.ref}`)
        for (const dep of entry.dependsOn ?? []) {
            if (!refs.has(dep)) fail(`${entry.ref} depends on unknown ref ${dep}`)
        }
    }
}

const validateWebCoverage = (byType, licensed, limits, stats, fail) => {
    const npm = byType.npm ?? 0
    if (npm < limits.minComponents) fail(`only ${npm} npm components (< ${limits.minComponents})`)
    const licenseShare = share(licensed.npm ?? 0, npm)
    stats.licenseShare = licenseShare
    if (licenseShare < limits.minLicenseShare) {
        fail(`license coverage ${licenseShare.toFixed(2)} < ${limits.minLicenseShare}`)
    }
}

const validateCargoLockCoverage = (cargo, cargoLockPackages, limits, stats, fail) => {
    if (!Number.isInteger(cargoLockPackages) || cargoLockPackages <= 0) {
        fail('the Cargo.lock package count is required for the desktop SBOM')
        return
    }
    stats.cargoLockPackages = cargoLockPackages
    if (cargo > cargoLockPackages) {
        fail(`${cargo} cargo components, but Cargo.lock has ${cargoLockPackages}`)
    }
    if (share(cargo, cargoLockPackages) < limits.minCargoShareOfLock) {
        fail(`${cargo} cargo components cover too little of Cargo.lock (${cargoLockPackages})`)
    }
}

const validateDesktopCoverage = ({
    components,
    byType,
    licensed,
    cargoLockPackages,
    version,
    limits,
    stats,
    fail,
}) => {
    const cargo = byType.cargo ?? 0
    const npm = byType.npm ?? 0
    validateCargoLockCoverage(cargo, cargoLockPackages, limits, stats, fail)
    const cargoLicenseShare = share(licensed.cargo ?? 0, cargo)
    stats.cargoLicenseShare = cargoLicenseShare
    if (cargoLicenseShare < limits.minCargoLicenseShare) {
        fail(
            `cargo license coverage ${cargoLicenseShare.toFixed(2)} < ${limits.minCargoLicenseShare}`,
        )
    }
    if (!components.some((component) => component.purl === `${WEB_PURL_PREFIX}${version}`)) {
        fail('the bundled web app component is missing')
    }
    if (npm < limits.minNpmComponents) {
        fail(`only ${npm} npm components of the bundled frontend (< ${limits.minNpmComponents})`)
    }
}

/**
 * The desktop SBOM: the crate graph of cannaguide-desktop with the bundled
 * frontend (the web app and its production dependencies) as a dependency of
 * the application. Both inputs must use the same spec version.
 */
export const mergeDesktopSbom = (cargoBom, webBom, { version, serialNumber, timestamp }) => {
    const root = validateDesktopInputs(cargoBom, webBom, version)
    const webRoot = finalizeWebSbom(webBom, { version }).metadata.component
    const rootRef = root['bom-ref']
    const webRef = webRoot['bom-ref']
    if (!rootRef || !webRef) throw new Error('[FAIL] a root component has no bom-ref')
    const components = mergeComponents(cargoBom.components ?? [], webRoot, webBom.components ?? [])

    return {
        bomFormat: 'CycloneDX',
        specVersion: cargoBom.specVersion,
        serialNumber: serialNumber ?? `urn:uuid:${randomUUID()}`,
        version: 1,
        metadata: {
            timestamp: timestamp ?? new Date().toISOString(),
            tools: {
                components: [
                    ...toolComponents(cargoBom.metadata?.tools),
                    ...toolComponents(webBom.metadata?.tools),
                ],
            },
            supplier: SUPPLIER,
            component: {
                ...componentForCycloneDx15(root),
                type: 'application',
                description: 'CannaGuide 2025 desktop app (Tauri)',
                supplier: SUPPLIER,
            },
        },
        components,
        dependencies: mergeDependencies([
            cargoBom.dependencies ?? [],
            webBom.dependencies ?? [],
            [{ ref: rootRef, dependsOn: [webRef] }],
        ]),
    }
}

/** Every reason the SBOM must not be published, plus the counts that were checked. */
export const validateSbom = (bom, { product, version, cargoLockPackages }) => {
    const errors = []
    const fail = (message) => errors.push(message)
    const limits = LIMITS[product]
    if (!limits) return { errors: [`unknown product: ${product}`], stats: {} }
    const root = validateSbomIdentity(bom, { product, version }, fail)
    const components = Array.isArray(bom?.components) ? bom.components : []
    const { refs, byType, licensed } = collectComponentStats(components, root, limits, fail)
    validateDependencyReferences(bom?.dependencies ?? [], refs, fail)
    const stats = { components: components.length, byType, licensed }
    if (product === 'web') {
        validateWebCoverage(byType, licensed, limits, stats, fail)
    } else {
        validateDesktopCoverage({
            components,
            byType,
            licensed,
            cargoLockPackages,
            version,
            limits,
            stats,
            fail,
        })
    }
    return { errors, stats }
}

const licenseLabel = (entry) =>
    entry?.expression ?? entry?.license?.id ?? entry?.license?.name ?? 'NOASSERTION'

const markdownCell = (value) =>
    String(value ?? '')
        .replaceAll('|', '\\|')
        .replaceAll('\n', ' ')

export const createLicenseInventory = (webBom, desktopBom) => {
    const rows = []
    for (const [product, bom] of [
        ['PWA', webBom],
        ['Desktop', desktopBom],
    ]) {
        const components = [bom?.metadata?.component, ...(bom?.components ?? [])].filter(Boolean)
        for (const component of components) {
            const licenses = Array.isArray(component.licenses) ? component.licenses : []
            const values = licenses.length
                ? [...new Set(licenses.map(licenseLabel))].sort()
                : ['NOASSERTION']
            rows.push({
                product,
                name: component.name ?? '(unnamed)',
                version: component.version ?? '',
                purl: component.purl ?? '',
                licenses: values,
            })
        }
    }
    rows.sort((a, b) =>
        `${a.product}\0${a.name}\0${a.version}\0${a.purl}`.localeCompare(
            `${b.product}\0${b.name}\0${b.version}\0${b.purl}`,
        ),
    )
    const lines = [
        '# CannaGuide third-party dependency license inventory',
        '',
        'This inventory lists license identifiers and expressions declared by the product SBOMs. It does not contain full license texts or replace review of each dependency license. `NOASSERTION` means the component SBOM contains no declared license. The project `LICENSE` file is included in the PWA distribution archive.',
        '',
        '| Product | Component | Version | Package URL | Declared license |',
        '| --- | --- | --- | --- | --- |',
        ...rows.map(
            (row) =>
                `| ${markdownCell(row.product)} | ${markdownCell(row.name)} | ${markdownCell(row.version)} | ${markdownCell(row.purl)} | ${markdownCell(row.licenses.join(', '))} |`,
        ),
        '',
    ]
    return lines.join('\n')
}

const parseArgs = (argv) => {
    const args = {}
    for (let i = 0; i < argv.length; i += 1) {
        const key = argv[i]
        if (!key.startsWith('--') || i + 1 >= argv.length) {
            throw new Error(`[FAIL] bad argument: ${key}`)
        }
        args[key.slice(2)] = argv[i + 1]
        i += 1
    }
    return args
}

const need = (args, ...keys) => {
    for (const key of keys) {
        if (!args[key]) throw new Error(`[FAIL] --${key} is required`)
    }
}

const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'))
const writeJson = (file, value) => writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`)

export const main = (argv) => {
    const [command, ...rest] = argv
    const args = parseArgs(rest)
    if (command === 'finalize-web') {
        need(args, 'in', 'out', 'version')
        writeJson(args.out, finalizeWebSbom(readJson(args.in), { version: args.version }))
        console.log(`[OK] PWA SBOM written to ${args.out}`)
        return 0
    }
    if (command === 'merge-desktop') {
        need(args, 'cargo', 'web', 'out', 'version')
        const merged = mergeDesktopSbom(readJson(args.cargo), readJson(args.web), {
            version: args.version,
        })
        writeJson(args.out, merged)
        console.log(`[OK] desktop SBOM written to ${args.out}`)
        return 0
    }
    if (command === 'license-inventory') {
        need(args, 'web', 'desktop', 'out')
        writeFileSync(args.out, createLicenseInventory(readJson(args.web), readJson(args.desktop)))
        return 0
    }
    if (command === 'validate') {
        need(args, 'file', 'product', 'version')
        const cargoLockPackages = args['cargo-lock']
            ? countCargoLockPackages(readFileSync(args['cargo-lock'], 'utf8'))
            : undefined
        const { errors, stats } = validateSbom(readJson(args.file), {
            product: args.product,
            version: args.version,
            cargoLockPackages,
        })
        console.log(`[INFO] ${args.file}: ${JSON.stringify(stats)}`)
        for (const error of errors) console.log(`[FAIL] ${error}`)
        if (errors.length > 0) return 1
        console.log(`[OK] ${args.product} SBOM ${args.file} is valid for ${args.version}`)
        return 0
    }
    throw new Error(`[FAIL] unknown command: ${command ?? '(none)'}`)
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
    try {
        process.exitCode = main(process.argv.slice(2))
    } catch (error) {
        console.log(error instanceof Error ? error.message : String(error))
        process.exitCode = 1
    }
}
