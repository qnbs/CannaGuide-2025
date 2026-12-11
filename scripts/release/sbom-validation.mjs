import {
    DESKTOP_CRATE,
    LIMITS,
    WEB_PURL_PREFIX,
    hasLicense,
    isDevTool,
    purlType,
    share,
} from './sbom-shared.mjs'

const SPEC_VERSIONS = new Set(['1.5', '1.6', '1.7'])
const SERIAL = /^urn:uuid:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** Number of `[[package]]` entries in a Cargo.lock. */
export const countCargoLockPackages = (text) =>
    (String(text).match(/^\[\[package\]\]\s*$/gm) ?? []).length

const validateBomFormat = (bom, fail) => {
    if (bom?.bomFormat !== 'CycloneDX') fail('bomFormat is not CycloneDX')
    if (!SPEC_VERSIONS.has(bom?.specVersion)) fail(`unsupported specVersion ${bom?.specVersion}`)
    if (!SERIAL.test(bom?.serialNumber ?? '')) fail('serialNumber is not a urn:uuid')
}

const validateRootPresence = (root, fail) => {
    if (!root) fail('metadata.component is missing')
}

const validateRootApplication = (root, version, fail) => {
    if (!root) return
    if (root.type !== 'application') fail(`root type is ${root.type}, not application`)
    if (root.version !== version) fail(`root version ${root.version} is not ${version}`)
}

const validateWebRoot = (root, version, fail) => {
    if (root?.purl !== `${WEB_PURL_PREFIX}${version}`) {
        fail(`root purl ${root?.purl} is not ${WEB_PURL_PREFIX}${version}`)
    }
}

const validateDesktopRoot = (root, _version, fail) => {
    if (root?.name !== DESKTOP_CRATE) fail(`root name ${root?.name} is not ${DESKTOP_CRATE}`)
}

const PRODUCT_ROOT_VALIDATORS = { web: validateWebRoot, desktop: validateDesktopRoot }

const validateProductRoot = (bom, product, version, fail) => {
    const root = bom?.metadata?.component
    validateRootPresence(root, fail)
    validateRootApplication(root, version, fail)
    PRODUCT_ROOT_VALIDATORS[product](root, version, fail)
    return root
}

const validateComponentName = (component, fail) => {
    if (typeof component?.name !== 'string' || !component.name) {
        fail('a component has no name')
        return null
    }
    return component.name
}

const npmComponentName = (component, name) => {
    const scope = component.group
    if (!scope?.startsWith('@')) return name
    if (name.startsWith(`${scope}/`)) return name
    return `${scope}/${name}`
}

const validateComponentRef = (component, name, refs, fail) => {
    const ref = component['bom-ref']
    if (!ref) fail(`component ${name} has no bom-ref`)
    else if (refs.has(ref)) fail(`duplicate bom-ref ${ref}`)
    else refs.add(ref)
}

const componentType = (component, name, limits, fail) => {
    const type = purlType(component.purl)
    if (!type || !limits.purlTypes.includes(type)) {
        fail(`component ${name} has purl type ${type ?? 'none'}`)
        return null
    }
    return type
}

const inspectComponent = (component, refs, limits, fail) => {
    const name = validateComponentName(component, fail)
    if (!name) return null
    validateComponentRef(component, name, refs, fail)
    const packageName = npmComponentName(component, name)
    if (isDevTool(packageName)) fail(`dev tool in the product SBOM: ${packageName}`)
    return componentType(component, name, limits, fail)
}

const collectComponentStats = (components, root, limits, fail) => {
    const refs = new Set(root?.['bom-ref'] ? [root['bom-ref']] : [])
    const byType = {}
    const licensed = {}
    for (const component of components) {
        const type = inspectComponent(component, refs, limits, fail)
        if (!type) continue
        byType[type] = (byType[type] ?? 0) + 1
        if (hasLicense(component)) licensed[type] = (licensed[type] ?? 0) + 1
    }
    return { refs, byType, licensed }
}

const validateReference = (reference, owner, refs, fail) => {
    if (!refs.has(reference)) fail(`${owner} depends on unknown ref ${reference}`)
}

const validateDependencyEntry = (entry, refs, fail) => {
    if (!entry) {
        fail('dependency entry is missing')
        return
    }
    if (typeof entry.ref !== 'string') {
        fail('dependency entry has no ref')
        return
    }
    if (entry.ref.length === 0) {
        fail('dependency entry has no ref')
        return
    }
    if (!refs.has(entry.ref)) fail(`dependency entry for unknown ref ${entry.ref}`)
    for (const dependency of entry.dependsOn ?? [])
        validateReference(dependency, entry.ref, refs, fail)
}

const validateDependencyReferences = (dependencies, refs, fail) => {
    for (const entry of dependencies) validateDependencyEntry(entry, refs, fail)
}

const validateDependencyGraph = (dependencies, root, fail) => {
    if (!Array.isArray(dependencies)) {
        fail('dependency graph is missing or invalid')
        return []
    }
    if (dependencies.length === 0) {
        fail('dependency graph is empty')
        return dependencies
    }
    const rootRef = root?.['bom-ref']
    if (!rootRef) {
        fail('root component has no bom-ref')
        return dependencies
    }
    const rootEntry = dependencies.find((entry) => entry?.ref === rootRef)
    if (!rootEntry) fail('dependency graph has no entry for the root component')
    else if (!Array.isArray(rootEntry.dependsOn) || rootEntry.dependsOn.length === 0) {
        fail('root component has no direct dependencies')
    }
    return dependencies
}

const validateWebCoverage = ({ byType, licensed, limits, stats, fail }) => {
    const npm = byType.npm ?? 0
    if (npm < limits.minComponents) fail(`only ${npm} npm components (< ${limits.minComponents})`)
    const licenseShare = share(licensed.npm ?? 0, npm)
    stats.licenseShare = licenseShare
    if (licenseShare < limits.minLicenseShare) {
        fail(`license coverage ${licenseShare.toFixed(2)} < ${limits.minLicenseShare}`)
    }
}

const validateCargoLockCoverage = ({ cargo, cargoLockPackages, limits, stats, fail }) => {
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

const hasBundledWeb = (components, version) =>
    components.some((component) => component?.purl === `${WEB_PURL_PREFIX}${version}`)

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
    validateCargoLockCoverage({ cargo, cargoLockPackages, limits, stats, fail })
    const cargoLicenseShare = share(licensed.cargo ?? 0, cargo)
    stats.cargoLicenseShare = cargoLicenseShare
    if (cargoLicenseShare < limits.minCargoLicenseShare) {
        fail(
            `cargo license coverage ${cargoLicenseShare.toFixed(2)} < ${limits.minCargoLicenseShare}`,
        )
    }
    if (!hasBundledWeb(components, version)) fail('the bundled web app component is missing')
    if (npm < limits.minNpmComponents) {
        fail(`only ${npm} npm components of the bundled frontend (< ${limits.minNpmComponents})`)
    }
}

const PRODUCT_COVERAGE_VALIDATORS = { web: validateWebCoverage, desktop: validateDesktopCoverage }

/** Every reason the SBOM must not be published, plus the counts that were checked. */
export const validateSbom = (bom, { product, version, cargoLockPackages }) => {
    const errors = []
    const fail = (message) => errors.push(message)
    if (!Object.hasOwn(LIMITS, product))
        return { errors: [`unknown product: ${product}`], stats: {} }
    const limits = LIMITS[product]
    validateBomFormat(bom, fail)
    const root = validateProductRoot(bom, product, version, fail)
    const components = Array.isArray(bom?.components) ? bom.components : []
    const componentStats = collectComponentStats(components, root, limits, fail)
    const dependencies = validateDependencyGraph(bom?.dependencies, root, fail)
    validateDependencyReferences(dependencies, componentStats.refs, fail)
    const stats = {
        components: components.length,
        byType: componentStats.byType,
        licensed: componentStats.licensed,
    }
    PRODUCT_COVERAGE_VALIDATORS[product]({
        components,
        byType: componentStats.byType,
        licensed: componentStats.licensed,
        cargoLockPackages,
        version,
        limits,
        stats,
        fail,
    })
    return { errors, stats }
}
