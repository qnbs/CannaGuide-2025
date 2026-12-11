const licenseLabels = (entry) =>
    [
        entry?.expression,
        entry?.license?.id,
        entry?.license?.name,
        entry?.license?.url ? `URL: ${entry.license.url}` : null,
    ].filter(Boolean)

const markdownCell = (value) =>
    String(value ?? '')
        .replaceAll('|', '\\|')
        .replaceAll('\n', ' ')

const componentRows = (product, bom) => {
    const components = [bom?.metadata?.component, ...(bom?.components ?? [])].filter(Boolean)
    return components.map((component) => {
        const licenses = Array.isArray(component.licenses) ? component.licenses : []
        const declared = licenses.flatMap(licenseLabels)
        const values = [...new Set(declared.length ? declared : ['NOASSERTION'])].sort()
        return {
            product,
            name: component.name ?? '(unnamed)',
            version: component.version ?? '',
            purl: component.purl ?? '',
            licenses: values,
        }
    })
}

const compareText = (left, right) => (left > right) - (left < right)

const compareRows = (left, right) =>
    compareText(left.product, right.product) ||
    compareText(left.name, right.name) ||
    compareText(left.version, right.version) ||
    compareText(left.purl, right.purl)

const sortRows = (rows) => rows.sort(compareRows)

const renderRow = (row) =>
    `| ${markdownCell(row.product)} | ${markdownCell(row.name)} | ${markdownCell(row.version)} | ${markdownCell(row.purl)} | ${markdownCell(row.licenses.join(', '))} |`

/** Create the human-readable declared-license inventory for both shipped products. */
export const createLicenseInventory = (webBom, desktopBom) => {
    const rows = sortRows([
        ...componentRows('PWA', webBom),
        ...componentRows('Desktop', desktopBom),
    ])
    return [
        '# CannaGuide third-party dependency license inventory',
        '',
        'This inventory lists license identifiers, expressions and URL references declared by the product SBOMs. URL references are not treated as SPDX identifiers or proof of license compatibility. The inventory does not contain full license texts or replace review of each dependency license. `NOASSERTION` means the component SBOM contains no declared license. The project `LICENSE` file is included in the PWA distribution archive.',
        '',
        '| Product | Component | Version | Package URL | Declared license |',
        '| --- | --- | --- | --- | --- |',
        ...rows.map(renderRow),
        '',
    ].join('\n')
}
