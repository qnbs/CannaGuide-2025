const licenseLabel = (entry) =>
    entry?.expression ?? entry?.license?.id ?? entry?.license?.name ?? 'NOASSERTION'

const markdownCell = (value) =>
    String(value ?? '')
        .replaceAll('|', '\\|')
        .replaceAll('\n', ' ')

const componentRows = (product, bom) => {
    const components = [bom?.metadata?.component, ...(bom?.components ?? [])].filter(Boolean)
    return components.map((component) => {
        const licenses = Array.isArray(component.licenses) ? component.licenses : []
        const values = licenses.length
            ? [...new Set(licenses.map(licenseLabel))].sort()
            : ['NOASSERTION']
        return {
            product,
            name: component.name ?? '(unnamed)',
            version: component.version ?? '',
            purl: component.purl ?? '',
            licenses: values,
        }
    })
}

const sortRows = (rows) =>
    rows.sort((a, b) =>
        `${a.product}\0${a.name}\0${a.version}\0${a.purl}`.localeCompare(
            `${b.product}\0${b.name}\0${b.version}\0${b.purl}`,
        ),
    )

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
        'This inventory lists license identifiers and expressions declared by the product SBOMs. It does not contain full license texts or replace review of each dependency license. `NOASSERTION` means the component SBOM contains no declared license. The project `LICENSE` file is included in the PWA distribution archive.',
        '',
        '| Product | Component | Version | Package URL | Declared license |',
        '| --- | --- | --- | --- | --- |',
        ...rows.map(renderRow),
        '',
    ].join('\n')
}
