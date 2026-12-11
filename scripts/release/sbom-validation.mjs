import {
    DESKTOP_CRATE,
    desktopRootPurl,
    LIMITS,
    WEB_PURL_PREFIX,
    hasLicense,
    isDevTool,
    purlIdentity,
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

const validateWebRoot = (root, version, fail) => {
    if (root?.purl !== `${WEB_PURL_PREFIX}${version}`) {
        fail(`root purl ${root?.purl} is not ${WEB_PURL_PREFIX}${version}`)
    }
}

const validateDesktopRoot = (root, version, fail) => {
    if (root?.name !== DESKTOP_CRATE) fail(`root name ${root?.name} is not ${DESKTOP_CRATE}`)
    const expectedPurl = desktopRootPurl(version)
    if (purlIdentity(root?.purl) !== expectedPurl) {
        fail(`root purl ${root?.purl} is not ${expectedPurl}`)
    }
}

const PRODUCT_ROOT_VALIDATORS = { web: validateWebRoot, desktop: validateDesktopRoot }

const validateProductRoot = (bom, product, version, fail) => {
    const root = bom?.metadata?.component
    if (!root) {
        fail('metadata.component is missing')
        return root
    }
    if (root.type !== 'application') fail(`root type is ${root.type}, not application`)
    if (root.version !== version) fail(`root version ${root.version} is not ${version}`)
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
    if (purlType(component?.purl) !== 'npm') return null
    const scope = component.group
    if (typeof scope !== 'string') return name
    if (!scope.startsWith('@')) return name
    if (name.startsWith(`${scope}/`)) return name
    return `${scope}/${name}`
}

const isValidNpmGroup = (group) => typeof group === 'string' && /^@[a-z0-9._-]+$/i.test(group)

const validateNpmGroup = (component, name, type, fail) => {
    if (type !== 'npm') return
    const group = component.group
    if (group === undefined) return
    if (!isValidNpmGroup(group)) fail(`component ${name} has an invalid npm group`)
}

const validateComponentRef = (component, name, refs, fail) => {
    const ref = component['bom-ref']
    if (!ref) fail(`component ${name} has no bom-ref`)
    else if (refs.has(ref)) fail(`duplicate bom-ref ${ref}`)
    else refs.add(ref)
}

const componentType = (component, name, limits, fail) => {
    const type = purlType(component.purl)
    if (!limits.purlTypes.includes(type)) {
        fail(`component ${name} has purl type ${type ?? 'none'}`)
        return null
    }
    return type
}

const inspectComponent = (component, refs, limits, fail) => {
    const name = validateComponentName(component, fail)
    if (!name) return null
    validateComponentRef(component, name, refs, fail)
    const type = componentType(component, name, limits, fail)
    validateNpmGroup(component, name, type, fail)
    return type
}

const collectComponentStats = (components, root, limits, fail) => {
    const refs = new Set(root?.['bom-ref'] ? [root['bom-ref']] : [])
    const componentsByRef = new Map()
    const byType = {}
    const licensed = {}
    for (const component of components) {
        const type = inspectComponent(component, refs, limits, fail)
        if (!type) continue
        componentsByRef.set(component['bom-ref'], component)
        byType[type] = (byType[type] ?? 0) + 1
        if (hasLicense(component)) licensed[type] = (licensed[type] ?? 0) + 1
    }
    return { refs, componentsByRef, byType, licensed }
}

const validateReference = (reference, owner, refs, fail) => {
    if (!refs.has(reference)) fail(`${owner} depends on unknown ref ${reference}`)
}

const dependencyEntryRef = (entry, fail) => {
    const ref = entry?.ref
    if (typeof ref !== 'string' || ref.length === 0) {
        fail('dependency entry has no ref')
        return null
    }
    return ref
}

const validateDependencyEntry = (entry, refs, fail) => {
    if (!entry) {
        fail('dependency entry is missing')
        return
    }
    const ref = dependencyEntryRef(entry, fail)
    if (!ref) return
    if (!refs.has(ref)) fail(`dependency entry for unknown ref ${ref}`)
    for (const dependency of entry.dependsOn ?? []) validateReference(dependency, ref, refs, fail)
}

const validateUniqueDependencyRef = (ref, seen, fail) => {
    if (typeof ref !== 'string' || ref.length === 0) return
    if (seen.has(ref)) fail(`duplicate dependency entry ${ref}`)
    else seen.add(ref)
}

const validateDependencyReferences = (dependencies, refs, fail) => {
    const seen = new Set()
    for (const entry of dependencies) {
        validateDependencyEntry(entry, refs, fail)
        validateUniqueDependencyRef(entry?.ref, seen, fail)
    }
}

const indexDependencyEntries = (dependencies) => {
    const byRef = new Map()
    for (const entry of dependencies) {
        const ref = entry?.ref
        const targets = byRef.get(ref) ?? []
        targets.push(...(entry?.dependsOn ?? []))
        byRef.set(ref, targets)
    }
    return byRef
}

const reachableDependencyRefs = (dependencies, root) => {
    const dependencyMap = indexDependencyEntries(dependencies)
    const reachable = new Set()
    const pending = [root?.['bom-ref']].filter(Boolean)
    while (pending.length > 0) {
        const ref = pending.pop()
        if (reachable.has(ref)) continue
        reachable.add(ref)
        pending.push(...(dependencyMap.get(ref) ?? []))
    }
    return reachable
}

const isReachableComponent = (component, reachable) => {
    const ref = component?.['bom-ref']
    return !ref || reachable.has(ref)
}

const validateComponentReachability = (components, reachable, fail) => {
    for (const component of components) {
        if (!isReachableComponent(component, reachable)) {
            fail(`component ${component.name ?? '<unnamed>'} is unreachable from the product root`)
        }
    }
}

const isTransitiveTypeDeclaration = (component, packageName, directRefs) =>
    packageName.startsWith('@types/') && !directRefs.has(component['bom-ref'])

const validateDevTool = (component, directRefs, fail) => {
    const packageName = npmComponentName(component, component.name)
    if (!packageName || !isDevTool(packageName)) return
    if (isTransitiveTypeDeclaration(component, packageName, directRefs)) return
    fail(`dev tool in the product SBOM: ${packageName}`)
}

const findBundledWebRoot = (componentsByRef, root, fail) => {
    const expectedPurl = `${WEB_PURL_PREFIX}${root?.version}`
    const matches = [...componentsByRef.values()].filter(
        (component) => purlIdentity(component.purl) === expectedPurl,
    )
    if (matches.length !== 1) {
        fail(
            `expected exactly one bundled web component with purl ${expectedPurl}, found ${matches.length}`,
        )
        return null
    }
    return matches[0]
}

const productDirectRefs = ({ dependencies, root, product, componentsByRef, fail }) => {
    const dependencyMap = indexDependencyEntries(dependencies)
    const directRefs = new Set(dependencyMap.get(root?.['bom-ref']) ?? [])
    if (product === 'desktop') {
        const webRoot = findBundledWebRoot(componentsByRef, root, fail)
        for (const ref of dependencyMap.get(webRoot?.['bom-ref']) ?? []) directRefs.add(ref)
    }
    return directRefs
}

const validateDevTools = ({ componentsByRef, dependencies, root, product, fail }) => {
    const directRefs = productDirectRefs({ dependencies, root, product, componentsByRef, fail })
    for (const component of componentsByRef.values()) validateDevTool(component, directRefs, fail)
}

const validateRootDependencies = (rootEntry, fail) => {
    if (!rootEntry) {
        fail('dependency graph has no entry for the root component')
        return
    }
    if (!Array.isArray(rootEntry.dependsOn) || rootEntry.dependsOn.length === 0) {
        fail('root component has no direct dependencies')
    }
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
    validateRootDependencies(rootEntry, fail)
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

const validateBundledWebCoverage = ({ components, version, npm, limits, fail }) => {
    if (!hasBundledWeb(components, version)) fail('the bundled web app component is missing')
    if (npm < limits.minNpmComponents) {
        fail(`only ${npm} npm components of the bundled frontend (< ${limits.minNpmComponents})`)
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
    validateCargoLockCoverage({ cargo, cargoLockPackages, limits, stats, fail })
    const cargoLicenseShare = share(licensed.cargo ?? 0, cargo)
    stats.cargoLicenseShare = cargoLicenseShare
    if (cargoLicenseShare < limits.minCargoLicenseShare) {
        fail(
            `cargo license coverage ${cargoLicenseShare.toFixed(2)} < ${limits.minCargoLicenseShare}`,
        )
    }
    validateBundledWebCoverage({ components, version, npm, limits, fail })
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
    validateComponentReachability(components, reachableDependencyRefs(dependencies, root), fail)
    validateDevTools({
        componentsByRef: componentStats.componentsByRef,
        dependencies,
        root,
        product,
        fail,
    })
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
