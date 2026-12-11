import { randomUUID } from 'node:crypto'
import { DESKTOP_CRATE, SUPPLIER, WEB_PURL_PREFIX } from './sbom-shared.mjs'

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

const mergeDependency = (byRef, entry) => {
    if (!entry?.ref) return
    const dependencies = byRef.get(entry.ref) ?? new Set()
    for (const dependency of entry.dependsOn ?? []) dependencies.add(dependency)
    byRef.set(entry.ref, dependencies)
}

const mergeDependencies = (lists) => {
    const byRef = new Map()
    for (const entry of lists.flat()) mergeDependency(byRef, entry)
    return [...byRef].map(([ref, dependencies]) => ({ ref, dependsOn: [...dependencies] }))
}

const authorLabel = (author) => {
    const name = typeof author?.name === 'string' ? author.name.trim() : ''
    const email = typeof author?.email === 'string' ? author.email.trim() : ''
    const url = typeof author?.url === 'string' ? author.url.trim() : ''
    if (name)
        return [name, email ? `<${email}>` : '', url ? `(${url})` : ''].filter(Boolean).join(' ')
    return email || url
}

/** CycloneDX 1.5 uses `author` (string); newer pnpm SBOMs emit `authors` (objects). */
const componentForSpec = (component, specVersion) => {
    if (specVersion !== '1.5') return component
    const { authors = [], ...compatible } = component
    if (!Array.isArray(authors) || authors.length === 0) return compatible
    const names = [compatible.author, ...authors.map(authorLabel)]
        .filter((name) => typeof name === 'string' && name.trim())
        .map((name) => name.trim())
    return names.length > 0 ? { ...compatible, author: [...new Set(names)].join(', ') } : compatible
}

const validateDesktopCrate = (root) => {
    if (root?.name !== DESKTOP_CRATE) {
        throw new Error(
            `[FAIL] not the ${DESKTOP_CRATE} SBOM: ${root?.name ?? 'no root component'}`,
        )
    }
}

const validateDesktopVersion = (root, version) => {
    if (root.version !== version) {
        throw new Error(`[FAIL] desktop SBOM is for ${root.version}, the release is ${version}`)
    }
}

const validateMatchingSpecs = (cargoBom, webBom) => {
    if (cargoBom.specVersion !== webBom?.specVersion) {
        throw new Error(
            `[FAIL] spec versions differ: cargo ${cargoBom.specVersion}, web ${webBom?.specVersion}`,
        )
    }
}

const validateDesktopInputs = (cargoBom, webBom, version) => {
    const root = cargoBom?.metadata?.component
    validateDesktopCrate(root)
    validateDesktopVersion(root, version)
    validateMatchingSpecs(cargoBom, webBom)
    return root
}

const addComponent = (source, components, byRef, specVersion) => {
    const component = componentForSpec(source, specVersion)
    const ref = component['bom-ref']
    if (!ref) {
        throw new Error(`[FAIL] component ${component.name ?? '<unnamed>'} has no bom-ref`)
    }
    const previous = byRef.get(ref)
    if (!previous) {
        byRef.set(ref, source)
        components.push(component)
        return
    }
    if (JSON.stringify(previous) !== JSON.stringify(source)) {
        throw new Error(`[FAIL] conflicting components share bom-ref ${ref}`)
    }
}

const mergeComponents = (cargoComponents, webRoot, webComponents, specVersion) => {
    const components = []
    const byRef = new Map()
    const inputs = [...cargoComponents, webRoot, ...webComponents]
    for (const component of inputs) addComponent(component, components, byRef, specVersion)
    return components
}

const requireRootRefs = (root, webRoot) => {
    const rootRef = root['bom-ref']
    const webRef = webRoot['bom-ref']
    if (!rootRef || !webRef) throw new Error('[FAIL] a root component has no bom-ref')
    return { rootRef, webRef }
}

/**
 * The desktop SBOM: the crate graph of cannaguide-desktop with the bundled
 * frontend (the web app and its production dependencies) as a dependency of
 * the application. Both inputs must use the same spec version.
 */
export const mergeDesktopSbom = (cargoBom, webBom, { version, serialNumber, timestamp }) => {
    const root = validateDesktopInputs(cargoBom, webBom, version)
    const webRoot = finalizeWebSbom(webBom, { version }).metadata.component
    const { rootRef, webRef } = requireRootRefs(root, webRoot)
    const components = mergeComponents(
        cargoBom.components ?? [],
        webRoot,
        webBom.components ?? [],
        cargoBom.specVersion,
    )
    const dependencies = mergeDependencies([
        cargoBom.dependencies ?? [],
        webBom.dependencies ?? [],
        [{ ref: rootRef, dependsOn: [webRef] }],
    ])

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
                ...componentForSpec(root, cargoBom.specVersion),
                type: 'application',
                description: 'CannaGuide 2025 desktop app (Tauri)',
                supplier: SUPPLIER,
            },
        },
        components,
        dependencies,
    }
}
