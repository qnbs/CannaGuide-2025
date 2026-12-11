import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import {
    countCargoLockPackages,
    createLicenseInventory,
    finalizeWebSbom,
    main,
    mergeDesktopSbom,
    validateSbom,
    WEB_PURL_PREFIX,
} from './sbom.mjs'

const VERSION = '1.12.1'
const SERIAL = 'urn:uuid:00000000-0000-4000-8000-000000000000'
const SCRIPT = path.join(import.meta.dirname, 'sbom.mjs')
const SBOM_GENERATOR = path.join(import.meta.dirname, 'generate-sboms.sh')

const npm = (name, { licensed = true } = {}) => ({
    type: 'library',
    name,
    version: '1.0.0',
    purl: `pkg:npm/${name}@1.0.0`,
    'bom-ref': `pkg:npm/${name}@1.0.0`,
    ...(licensed ? { licenses: [{ license: { id: 'MIT' } }] } : {}),
})

const crate = (name, { licensed = true } = {}) => ({
    type: 'library',
    name,
    version: '0.1.0',
    purl: `pkg:cargo/${name}@0.1.0`,
    'bom-ref': `registry+https://github.com/rust-lang/crates.io-index#${name}@0.1.0`,
    ...(licensed ? { licenses: [{ expression: 'MIT OR Apache-2.0' }] } : {}),
})

const webRef = `${WEB_PURL_PREFIX}${VERSION}`

/** What `pnpm sbom --prod --filter @cannaguide/web` produces, reduced. */
const pnpmWeb = ({ count = 120, unlicensed = 0, spec = '1.7' } = {}) => {
    const components = Array.from({ length: count }, (_, i) =>
        npm(`dep-${i}`, { licensed: i >= unlicensed }),
    )
    return {
        bomFormat: 'CycloneDX',
        specVersion: spec,
        serialNumber: SERIAL,
        version: 1,
        metadata: {
            tools: { components: [{ type: 'application', name: 'pnpm', version: '11.19.0' }] },
            component: {
                type: 'library',
                name: 'web',
                group: '@cannaguide',
                version: VERSION,
                purl: webRef,
                'bom-ref': webRef,
                description: 'AI-powered cannabis cultivation guide - 800+ strains',
            },
        },
        components,
        dependencies: [
            { ref: webRef, dependsOn: components.map((c) => c['bom-ref']) },
            ...components.map((c) => ({ ref: c['bom-ref'], dependsOn: [] })),
        ],
    }
}

const rootCrateRef = 'path+file:///src/apps/desktop/src-tauri#cannaguide-desktop@1.12.1'

/** What `cargo cyclonedx --format json --spec-version 1.5 --target all` produces, reduced. */
const cargoDesktop = ({ count = 500, unlicensed = 0, version = VERSION } = {}) => {
    const components = Array.from({ length: count }, (_, i) =>
        crate(`crate-${i}`, { licensed: i >= unlicensed }),
    )
    return {
        bomFormat: 'CycloneDX',
        specVersion: '1.5',
        serialNumber: SERIAL,
        version: 1,
        metadata: {
            tools: [{ vendor: 'CycloneDX', name: 'cargo-cyclonedx', version: '0.5.10' }],
            component: {
                type: 'application',
                name: 'cannaguide-desktop',
                version,
                purl: `pkg:cargo/cannaguide-desktop@${version}?download_url=file://.`,
                'bom-ref': rootCrateRef,
            },
        },
        components,
        dependencies: [
            { ref: rootCrateRef, dependsOn: components.slice(0, 3).map((c) => c['bom-ref']) },
        ],
    }
}

const desktop = (options = {}) =>
    mergeDesktopSbom(cargoDesktop(options.cargo), pnpmWeb({ spec: '1.5', ...options.web }), {
        version: VERSION,
        serialNumber: SERIAL,
        timestamp: '2026-11-19T00:00:00.000Z',
    })

test('the PWA SBOM names the shipped application and passes validation', () => {
    const bom = finalizeWebSbom(pnpmWeb(), { version: VERSION })
    assert.equal(bom.metadata.component.type, 'application')
    assert.equal(bom.metadata.component.purl, webRef)
    assert.doesNotMatch(bom.metadata.component.description, /800\+/)
    assert.equal(bom.metadata.supplier.name, 'qnbs')
    const { errors, stats } = validateSbom(bom, { product: 'web', version: VERSION })
    assert.deepEqual(errors, [])
    assert.equal(stats.byType.npm, 120)
})

test('finalize refuses an SBOM of another package or another version', () => {
    const other = pnpmWeb()
    other.metadata.component.purl = 'pkg:npm/%40cannaguide/ui@1.12.1'
    assert.throws(() => finalizeWebSbom(other, { version: VERSION }), /not the @cannaguide\/web/)
    assert.throws(() => finalizeWebSbom(pnpmWeb(), { version: '1.12.2' }), /release is 1\.12\.2/)
})

test('validation fails closed on what the old whole-checkout scan contained', () => {
    const bom = finalizeWebSbom(pnpmWeb(), { version: VERSION })
    bom.components.push(
        { type: 'library', name: 'github.com/snyk/cli', purl: 'pkg:golang/github.com/snyk/cli@1' },
        { type: 'library', name: 'actions/checkout', purl: 'pkg:github/actions/checkout@v7' },
        { type: 'file', name: 'deno.lock' },
        npm('vitest'),
    )
    const { errors } = validateSbom(bom, { product: 'web', version: VERSION })
    assert.ok(errors.some((e) => /github\.com\/snyk\/cli has purl type golang/.test(e)))
    assert.ok(errors.some((e) => /actions\/checkout has purl type github/.test(e)))
    assert.ok(errors.some((e) => /deno\.lock has purl type none/.test(e)))
    assert.ok(errors.some((e) => /dev tool in the product SBOM: vitest/.test(e)))
})

test('validation checks identity, version, serial number and dependency references', () => {
    const bom = finalizeWebSbom(pnpmWeb(), { version: VERSION })
    bom.serialNumber = 'not-a-urn'
    bom.dependencies.push({ ref: webRef, dependsOn: ['pkg:npm/ghost@1.0.0'] })
    const { errors } = validateSbom(bom, { product: 'web', version: '1.13.0' })
    assert.ok(errors.includes('serialNumber is not a urn:uuid'))
    assert.ok(errors.some((e) => /root version 1\.12\.1 is not 1\.13\.0/.test(e)))
    assert.ok(errors.some((e) => /depends on unknown ref pkg:npm\/ghost/.test(e)))

    const raw = pnpmWeb()
    assert.ok(
        validateSbom(raw, { product: 'web', version: VERSION }).errors.includes(
            'root type is library, not application',
        ),
    )
})

test('validation rejects a missing, empty, or disconnected dependency graph', () => {
    const bom = finalizeWebSbom(pnpmWeb(), { version: VERSION })
    const validate = (dependencies) =>
        validateSbom({ ...bom, dependencies }, { product: 'web', version: VERSION }).errors

    assert.ok(validate(undefined).includes('dependency graph is missing or invalid'))
    assert.ok(validate([]).includes('dependency graph is empty'))
    assert.ok(
        validate([{ ref: webRef, dependsOn: [] }]).includes(
            'root component has no direct dependencies',
        ),
    )
    assert.ok(
        validate(bom.dependencies.filter((entry) => entry.ref !== webRef)).includes(
            'dependency graph has no entry for the root component',
        ),
    )
    assert.ok(validate([...bom.dependencies, null]).includes('dependency entry is missing'))
})

test('validation rejects inherited product names and direct web development dependencies', () => {
    const bom = finalizeWebSbom(pnpmWeb(), { version: VERSION })
    const invalidProduct = validateSbom(bom, { product: 'toString', version: VERSION })
    assert.deepEqual(invalidProduct.errors, ['unknown product: toString'])

    bom.components.push(
        npm('@testing-library/react'),
        npm('@types/react'),
        npm('@vitest/coverage-v8'),
        npm('eslint-plugin-react'),
    )
    const pnpmScopedTypes = npm('react')
    pnpmScopedTypes.group = '@types'
    pnpmScopedTypes.purl = 'pkg:npm/%40types/react@1.0.0'
    pnpmScopedTypes['bom-ref'] = pnpmScopedTypes.purl
    bom.components.push(pnpmScopedTypes)
    const errors = validateSbom(bom, { product: 'web', version: VERSION }).errors
    for (const name of [
        '@testing-library/react',
        '@types/react',
        '@vitest/coverage-v8',
        'eslint-plugin-react',
    ]) {
        assert.ok(errors.includes(`dev tool in the product SBOM: ${name}`))
    }
    assert.ok(errors.includes('dev tool in the product SBOM: @types/react'))
})

test('validation reports null desktop components without throwing', () => {
    const bom = desktop()
    bom.components.push(null)
    const result = validateSbom(bom, {
        product: 'desktop',
        version: VERSION,
        cargoLockPackages: 534,
    })
    assert.ok(result.errors.includes('a component has no name'))
})

test('the SBOM generator accepts the stable and prerelease versions supported by releases', () => {
    const script = readFileSync(SBOM_GENERATOR, 'utf8')
    const pattern = /! "\$1" =~ (.+?) \]\]/.exec(script)?.[1]
    assert.ok(pattern, 'generator validates its version argument')
    const accepts = (version) =>
        spawnSync('bash', ['-c', '[[ "$2" =~ $1 ]]', '--', pattern, version]).status === 0

    assert.equal(accepts('1.12.3'), true)
    assert.equal(accepts('1.12.4-rc.1'), true)
    assert.equal(accepts('v1.12.3'), false)
})

test('validation requires enough components and license coverage', () => {
    const few = finalizeWebSbom(pnpmWeb({ count: 20 }), { version: VERSION })
    assert.ok(
        validateSbom(few, { product: 'web', version: VERSION }).errors.some((e) =>
            /only 20 npm components/.test(e),
        ),
    )
    const unlicensed = finalizeWebSbom(pnpmWeb({ unlicensed: 60 }), { version: VERSION })
    assert.ok(
        validateSbom(unlicensed, { product: 'web', version: VERSION }).errors.some((e) =>
            /license coverage 0\.50/.test(e),
        ),
    )
})

test('the desktop SBOM is the crate graph plus the bundled frontend', () => {
    const bom = desktop()
    assert.equal(bom.specVersion, '1.5')
    assert.equal(bom.serialNumber, SERIAL)
    assert.equal(bom.metadata.component.name, 'cannaguide-desktop')
    assert.equal(bom.metadata.component.type, 'application')
    assert.ok(bom.components.some((c) => c.purl === webRef && c.type === 'application'))
    const rootDeps = bom.dependencies.find((d) => d.ref === rootCrateRef)
    assert.ok(rootDeps.dependsOn.includes(webRef), 'the app depends on its bundled frontend')
    assert.equal(rootDeps.dependsOn.length, 4)
    assert.deepEqual(
        bom.metadata.tools.components.map((t) => t.name),
        ['cargo-cyclonedx', 'pnpm'],
    )
    const { errors, stats } = validateSbom(bom, {
        product: 'desktop',
        version: VERSION,
        cargoLockPackages: 534,
    })
    assert.deepEqual(errors, [])
    assert.equal(stats.byType.cargo, 500)
    assert.equal(stats.byType.npm, 121)
})

test('desktop CycloneDX 1.5 converts newer author arrays to the supported author field', () => {
    const web = pnpmWeb({ spec: '1.5' })
    web.components[0].authors = [{ name: 'Package Author' }]
    const bom = mergeDesktopSbom(cargoDesktop(), web, {
        version: VERSION,
        serialNumber: SERIAL,
        timestamp: '2026-11-19T00:00:00.000Z',
    })
    const component = bom.components.find(
        (entry) => entry['bom-ref'] === web.components[0]['bom-ref'],
    )
    assert.equal(component.author, 'Package Author')
    assert.equal('authors' in component, false)
    assert.deepEqual(
        validateSbom(bom, { product: 'desktop', version: VERSION, cargoLockPackages: 534 }).errors,
        [],
    )
})

test('desktop CycloneDX 1.5 preserves email-only authors and compares duplicate source components', () => {
    const web = pnpmWeb({ spec: '1.5' })
    web.components[0].authors = [{ email: 'author@example.test' }]
    const bom = mergeDesktopSbom(cargoDesktop(), web, {
        version: VERSION,
        serialNumber: SERIAL,
        timestamp: '2026-11-19T00:00:00.000Z',
    })
    const component = bom.components.find(
        (entry) => entry['bom-ref'] === web.components[0]['bom-ref'],
    )
    assert.equal(component.author, 'author@example.test')

    const cargo = cargoDesktop({ count: 1 })
    const conflictingWeb = pnpmWeb({ spec: '1.5' })
    const shared = {
        type: 'library',
        name: 'duplicate',
        version: '1.0.0',
        purl: 'pkg:npm/duplicate@1.0.0',
        'bom-ref': 'duplicate-ref',
        authors: [{ name: 'Author', phone: '+1 555 0100' }],
    }
    cargo.components[0] = shared
    conflictingWeb.components[0] = {
        ...shared,
        authors: [{ name: 'Author', phone: '+1 555 0101' }],
    }
    assert.throws(
        () =>
            mergeDesktopSbom(cargo, conflictingWeb, {
                version: VERSION,
                serialNumber: SERIAL,
                timestamp: '2026-11-19T00:00:00.000Z',
            }),
        /conflicting components share bom-ref duplicate-ref/,
    )
})

test('desktop CycloneDX 1.7 retains structured author metadata', () => {
    const cargo = cargoDesktop()
    cargo.specVersion = '1.7'
    const web = pnpmWeb({ spec: '1.7' })
    const authors = [{ name: 'Package Author', email: 'author@example.test', phone: '+1 555 0100' }]
    web.components[0].authors = authors
    const bom = mergeDesktopSbom(cargo, web, {
        version: VERSION,
        serialNumber: SERIAL,
        timestamp: '2026-11-19T00:00:00.000Z',
    })
    const component = bom.components.find(
        (entry) => entry['bom-ref'] === web.components[0]['bom-ref'],
    )
    assert.deepEqual(component.authors, authors)
    assert.equal('author' in component, false)
})

test('desktop validation ties the crate count to Cargo.lock and requires crate licenses', () => {
    const check = (bom, cargoLockPackages) =>
        validateSbom(bom, { product: 'desktop', version: VERSION, cargoLockPackages }).errors

    assert.ok(
        check(desktop(), undefined).some((e) => /Cargo\.lock package count is required/.test(e)),
    )
    assert.ok(
        check(desktop(), 400).some((e) => /500 cargo components, but Cargo\.lock has 400/.test(e)),
    )
    assert.ok(
        check(desktop({ cargo: { count: 100 } }), 534).some((e) => /cover too little/.test(e)),
    )
    // The v1.12.0 SBOM: 0 of 532 crates carried a license.
    assert.ok(
        check(desktop({ cargo: { unlicensed: 500 } }), 534).some((e) =>
            /cargo license coverage 0\.00/.test(e),
        ),
    )
})

test('merge refuses another crate, another version or mixed spec versions', () => {
    const merge = (cargo, web) =>
        mergeDesktopSbom(cargo, web, { version: VERSION, serialNumber: SERIAL })
    const other = cargoDesktop()
    other.metadata.component.name = 'something-else'
    assert.throws(() => merge(other, pnpmWeb({ spec: '1.5' })), /not the cannaguide-desktop/)
    assert.throws(
        () => merge(cargoDesktop({ version: '1.12.0' }), pnpmWeb({ spec: '1.5' })),
        /release is 1\.12\.1/,
    )
    assert.throws(() => merge(cargoDesktop(), pnpmWeb({ spec: '1.7' })), /spec versions differ/)
})

test('countCargoLockPackages counts package entries only', () => {
    const lock = '# generated\nversion = 4\n\n[[package]]\nname = "a"\n\n[[package]]\nname = "b"\n'
    assert.equal(countCargoLockPackages(lock), 2)
    assert.equal(countCargoLockPackages(''), 0)
})

test('license inventory lists declared identifiers and makes missing values explicit', () => {
    const web = finalizeWebSbom(pnpmWeb(), { version: VERSION })
    const desktopBom = desktop()
    delete desktopBom.components[0].licenses
    const inventory = createLicenseInventory(web, desktopBom)
    assert.match(inventory, /MIT/)
    assert.match(inventory, /NOASSERTION/)
    assert.match(inventory, /does not contain full license texts/)
    assert.match(inventory, /\| PWA \| web \| 1\.12\.1 \|/)
})

test('license inventory uses deterministic code-unit field ordering', () => {
    const web = {
        metadata: { component: null },
        components: [npm('z-package'), npm('a-package'), npm('A-package')],
    }
    const inventory = createLicenseInventory(web, {})
    const names = inventory
        .split('\n')
        .filter((line) => line.startsWith('| PWA |'))
        .map((line) => line.split(' | ')[1])
    assert.deepEqual(names, ['A-package', 'a-package', 'z-package'])
})

test('the SBOM CLI rejects inherited object properties as commands', () => {
    assert.throws(() => main(['toString']), /unknown command: toString/)
})

test('the CLI writes, validates and exits non-zero on an invalid SBOM', (t) => {
    const dir = mkdtempSync(path.join(tmpdir(), 'sbom-cli-'))
    t.after(() => rmSync(dir, { recursive: true, force: true }))
    const file = (name) => path.join(dir, name)
    const run = (...args) => spawnSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8' })

    writeFileSync(file('raw.json'), JSON.stringify(pnpmWeb()))
    const finalized = run(
        'finalize-web',
        '--in',
        file('raw.json'),
        '--out',
        file('web.json'),
        '--version',
        VERSION,
    )
    assert.equal(finalized.status, 0, finalized.stdout)
    assert.equal(
        JSON.parse(readFileSync(file('web.json'), 'utf8')).metadata.component.type,
        'application',
    )

    const ok = run('validate', '--file', file('web.json'), '--product', 'web', '--version', VERSION)
    assert.equal(ok.status, 0, ok.stdout)
    assert.match(ok.stdout, /\[OK\] web SBOM/)

    const bad = run(
        'validate',
        '--file',
        file('raw.json'),
        '--product',
        'web',
        '--version',
        VERSION,
    )
    assert.equal(bad.status, 1)
    assert.match(bad.stdout, /\[FAIL\] root type is library/)

    writeFileSync(file('cargo.json'), JSON.stringify(cargoDesktop()))
    writeFileSync(file('web15.json'), JSON.stringify(pnpmWeb({ spec: '1.5' })))
    writeFileSync(file('Cargo.lock'), '[[package]]\n'.repeat(534))
    const merged = run(
        'merge-desktop',
        '--cargo',
        file('cargo.json'),
        '--web',
        file('web15.json'),
        '--out',
        file('desktop.json'),
        '--version',
        VERSION,
    )
    assert.equal(merged.status, 0, merged.stdout)
    const desktopOk = run(
        'validate',
        '--file',
        file('desktop.json'),
        '--product',
        'desktop',
        '--version',
        VERSION,
        '--cargo-lock',
        file('Cargo.lock'),
    )
    assert.equal(desktopOk.status, 0, desktopOk.stdout)

    const missingArg = run('validate', '--file', file('web.json'), '--product', 'web')
    assert.equal(missingArg.status, 1)
    assert.match(missingArg.stdout, /--version is required/)
    assert.equal(run('nonsense').status, 1)
})
