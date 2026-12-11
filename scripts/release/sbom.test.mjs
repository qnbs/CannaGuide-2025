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
            ...components.map((component, index) => ({
                ref: component['bom-ref'],
                dependsOn: index + 3 < components.length ? [components[index + 3]['bom-ref']] : [],
            })),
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
    )
    const vitest = npm('vitest')
    bom.components.push(vitest)
    bom.dependencies.find((entry) => entry.ref === webRef).dependsOn.push(vitest['bom-ref'])
    bom.dependencies.push({ ref: vitest['bom-ref'], dependsOn: [] })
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

    assert.ok(validate().includes('dependency graph is missing or invalid'))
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

test('validation rejects components disconnected from the product dependency root', () => {
    const bom = finalizeWebSbom(pnpmWeb(), { version: VERSION })
    const orphan = npm('orphan-graph-regression')
    bom.components.push(orphan)
    bom.dependencies.push({ ref: orphan['bom-ref'], dependsOn: [] })

    assert.ok(
        validateSbom(bom, { product: 'web', version: VERSION }).errors.includes(
            'component orphan-graph-regression is unreachable from the product root',
        ),
    )
})

test('validation rejects duplicate dependency refs and combines their edges safely', () => {
    const bom = finalizeWebSbom(pnpmWeb(), { version: VERSION })
    const scopedTool = npm('duplicate-root-regression')
    scopedTool.group = '@types'
    scopedTool.purl = 'pkg:npm/%40types/duplicate-root-regression@1.0.0'
    scopedTool['bom-ref'] = scopedTool.purl
    bom.components.push(scopedTool)
    bom.dependencies.push({ ref: scopedTool['bom-ref'], dependsOn: [] })
    bom.dependencies.push({ ref: webRef, dependsOn: [scopedTool['bom-ref']] })

    const errors = validateSbom(bom, { product: 'web', version: VERSION }).errors
    assert.ok(errors.includes(`duplicate dependency entry ${webRef}`))
    assert.ok(errors.includes('dev tool in the product SBOM: @types/duplicate-root-regression'))
})

test('validation rejects inherited product names and direct web development dependencies', () => {
    const bom = finalizeWebSbom(pnpmWeb(), { version: VERSION })
    const invalidProduct = validateSbom(bom, { product: 'toString', version: VERSION })
    assert.deepEqual(invalidProduct.errors, ['unknown product: toString'])

    const tools = [
        npm('@testing-library/react'),
        npm('@vitest/coverage-v8'),
        npm('eslint-plugin-react'),
    ]
    const pnpmScopedTypes = npm('scope-reconstruction-regression')
    pnpmScopedTypes.group = '@types'
    pnpmScopedTypes.purl = 'pkg:npm/%40types/scope-reconstruction-regression@1.0.0'
    pnpmScopedTypes['bom-ref'] = pnpmScopedTypes.purl
    tools.push(pnpmScopedTypes)
    bom.components.push(...tools)
    const rootEntry = bom.dependencies.find((entry) => entry.ref === webRef)
    rootEntry.dependsOn.push(...tools.map((component) => component['bom-ref']))
    bom.dependencies.push(
        ...tools.map((component) => ({ ref: component['bom-ref'], dependsOn: [] })),
    )
    const errors = validateSbom(bom, { product: 'web', version: VERSION }).errors
    for (const name of ['@testing-library/react', '@vitest/coverage-v8', 'eslint-plugin-react']) {
        assert.ok(errors.includes(`dev tool in the product SBOM: ${name}`))
    }
    assert.ok(
        errors.includes('dev tool in the product SBOM: @types/scope-reconstruction-regression'),
    )
})

test('validation permits pnpm production-transitive @types/trusted-types from dompurify', () => {
    const bom = finalizeWebSbom(pnpmWeb(), { version: VERSION })
    const productionParent = bom.components[0]
    const previousParentRef = productionParent['bom-ref']
    const parentEntry = bom.dependencies.find((entry) => entry.ref === previousParentRef)
    const rootEntry = bom.dependencies.find((entry) => entry.ref === webRef)
    productionParent.name = 'dompurify'
    productionParent.version = '3.5.1'
    productionParent.purl = 'pkg:npm/dompurify@3.5.1'
    productionParent['bom-ref'] = productionParent.purl
    parentEntry.ref = productionParent['bom-ref']
    rootEntry.dependsOn = rootEntry.dependsOn.map((ref) =>
        ref === previousParentRef ? productionParent['bom-ref'] : ref,
    )

    const pnpmScopedTypes = npm('trusted-types')
    pnpmScopedTypes.group = '@types'
    pnpmScopedTypes.version = '2.0.7'
    pnpmScopedTypes.purl = 'pkg:npm/%40types/trusted-types@2.0.7'
    pnpmScopedTypes['bom-ref'] = pnpmScopedTypes.purl
    bom.components.push(pnpmScopedTypes)
    parentEntry.dependsOn.push(pnpmScopedTypes['bom-ref'])
    bom.dependencies.push({ ref: pnpmScopedTypes['bom-ref'], dependsOn: [] })

    assert.ok(!rootEntry.dependsOn.includes(pnpmScopedTypes['bom-ref']))
    assert.ok(rootEntry.dependsOn.includes(productionParent['bom-ref']))
    assert.ok(parentEntry.dependsOn.includes(pnpmScopedTypes['bom-ref']))
    const errors = validateSbom(bom, { product: 'web', version: VERSION }).errors
    assert.deepEqual(errors, [])
})

test('validation still rejects testing tools that are transitive in the production graph', () => {
    const bom = finalizeWebSbom(pnpmWeb(), { version: VERSION })
    const rootEntry = bom.dependencies.find((entry) => entry.ref === webRef)
    const productionParentRef = rootEntry.dependsOn[0]
    const productionParent = bom.dependencies.find((entry) => entry.ref === productionParentRef)
    const transitiveTool = npm('vitest')
    bom.components.push(transitiveTool)
    productionParent.dependsOn.push(transitiveTool['bom-ref'])
    bom.dependencies.push({ ref: transitiveTool['bom-ref'], dependsOn: [] })

    assert.ok(!rootEntry.dependsOn.includes(transitiveTool['bom-ref']))
    assert.ok(
        validateSbom(bom, { product: 'web', version: VERSION }).errors.includes(
            'dev tool in the product SBOM: vitest',
        ),
    )
})

test('desktop validation follows the bundled frontend actual bom-ref for direct dependencies', () => {
    const bom = desktop()
    const webRoot = bom.components.find((component) => component.purl === webRef)
    const previousWebRef = webRoot['bom-ref']
    const webRootRef = 'bundled-web-root-ref'
    webRoot['bom-ref'] = webRootRef
    for (const entry of bom.dependencies) {
        if (entry.ref === previousWebRef) entry.ref = webRootRef
        entry.dependsOn = entry.dependsOn.map((ref) => (ref === previousWebRef ? webRootRef : ref))
    }
    const webEntry = bom.dependencies.find((entry) => entry.ref === webRootRef)
    const scopedTool = npm('desktop-direct-regression')
    scopedTool.group = '@types'
    scopedTool.purl = 'pkg:npm/%40types/desktop-direct-regression@1.0.0'
    scopedTool['bom-ref'] = scopedTool.purl
    bom.components.push(scopedTool)
    webEntry.dependsOn.push(scopedTool['bom-ref'])
    bom.dependencies.push({ ref: scopedTool['bom-ref'], dependsOn: [] })

    assert.deepEqual(
        validateSbom(bom, {
            product: 'desktop',
            version: VERSION,
            cargoLockPackages: 534,
        }).errors,
        ['dev tool in the product SBOM: @types/desktop-direct-regression'],
    )
})

test('desktop validation rejects missing or ambiguous bundled frontend identity', () => {
    const missingIdentity = desktop()
    const missingRoot = missingIdentity.components.find((component) => component.purl === webRef)
    missingRoot.purl = 'pkg:npm/%40cannaguide/other@1.12.3'
    assert.ok(
        validateSbom(missingIdentity, {
            product: 'desktop',
            version: VERSION,
            cargoLockPackages: 534,
        }).errors.includes(
            `expected exactly one bundled web component with purl ${webRef}, found 0`,
        ),
    )

    const ambiguousIdentity = desktop()
    const webRoot = ambiguousIdentity.components.find((component) => component.purl === webRef)
    const duplicateRef = 'second-bundled-web-root-ref'
    ambiguousIdentity.components.push({ ...webRoot, 'bom-ref': duplicateRef })
    ambiguousIdentity.dependencies
        .find((entry) => entry.ref === ambiguousIdentity.metadata.component['bom-ref'])
        .dependsOn.push(duplicateRef)
    assert.ok(
        validateSbom(ambiguousIdentity, {
            product: 'desktop',
            version: VERSION,
            cargoLockPackages: 534,
        }).errors.includes(
            `expected exactly one bundled web component with purl ${webRef}, found 2`,
        ),
    )
})

test('npm scope matching ignores non-npm groups and rejects malformed npm groups safely', () => {
    const bom = finalizeWebSbom(pnpmWeb(), { version: VERSION })
    const rootEntry = bom.dependencies.find((entry) => entry.ref === webRef)
    const nonNpm = {
        type: 'library',
        group: '@types',
        name: 'trusted-types',
        version: '2.0.7',
        purl: 'pkg:cargo/trusted-types@2.0.7',
        'bom-ref': 'pkg:cargo/trusted-types@2.0.7',
    }
    const malformedNpm = { ...npm('react'), group: { scope: '@types' } }
    bom.components.push(nonNpm, malformedNpm)
    rootEntry.dependsOn.push(nonNpm['bom-ref'], malformedNpm['bom-ref'])
    bom.dependencies.push(
        { ref: nonNpm['bom-ref'], dependsOn: [] },
        { ref: malformedNpm['bom-ref'], dependsOn: [] },
    )

    const errors = validateSbom(bom, { product: 'web', version: VERSION }).errors
    assert.ok(errors.includes('component trusted-types has purl type cargo'))
    assert.ok(errors.includes('component react has an invalid npm group'))
    assert.ok(!errors.includes('dev tool in the product SBOM: @types/trusted-types'))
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

test('desktop validation requires a Cargo root PURL for the crate and release version', () => {
    const bom = desktop()
    const expectedPurl = 'pkg:cargo/cannaguide-desktop@1.12.1'
    assert.deepEqual(
        validateSbom(bom, { product: 'desktop', version: VERSION, cargoLockPackages: 534 }).errors,
        [],
    )

    for (const purl of [
        'pkg:cargo/another-crate@1.12.1?download_url=file://.',
        'pkg:cargo/cannaguide-desktop@1.12.0?download_url=file://.',
    ]) {
        bom.metadata.component.purl = purl
        const errors = validateSbom(bom, {
            product: 'desktop',
            version: VERSION,
            cargoLockPackages: 534,
        }).errors
        assert.ok(errors.includes(`root purl ${purl} is not ${expectedPurl}`))
    }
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

    assert.ok(check(desktop()).some((e) => /Cargo\.lock package count is required/.test(e)))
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
    const wrongRootVersion = cargoDesktop()
    wrongRootVersion.metadata.component.version = '1.12.0'
    assert.throws(() => merge(wrongRootVersion, pnpmWeb({ spec: '1.5' })), /release is 1\.12\.1/)
    const wrongRootPurl = cargoDesktop()
    wrongRootPurl.metadata.component.purl = 'pkg:cargo/not-cannaguide@1.12.1'
    assert.throws(
        () => merge(wrongRootPurl, pnpmWeb({ spec: '1.5' })),
        /desktop root PURL pkg:cargo\/not-cannaguide@1\.12\.1 is not pkg:cargo\/cannaguide-desktop@1\.12\.1/,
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

test('URL-only license declarations count as references, not license compatibility proof', () => {
    const web = finalizeWebSbom(pnpmWeb(), { version: VERSION })
    web.components[0].licenses = [{ license: { url: 'https://licenses.example.test/custom' } }]
    web.components[1].licenses = [
        { license: { id: 'MIT', url: 'https://licenses.example.test/mit' } },
    ]
    const validation = validateSbom(web, { product: 'web', version: VERSION })
    assert.deepEqual(validation.errors, [])
    assert.ok(validation.stats.licenseShare > 0.8)

    const inventory = createLicenseInventory(web, desktop())
    assert.match(inventory, /URL: https:\/\/licenses\.example\.test\/custom/)
    assert.match(inventory, /MIT, URL: https:\/\/licenses\.example\.test\/mit/)
    assert.match(
        inventory,
        /URL references are not treated as SPDX identifiers or proof of license compatibility/,
    )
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
