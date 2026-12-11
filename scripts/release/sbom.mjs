#!/usr/bin/env node
/**
 * Release SBOM command line entry point (GH #742).
 *
 *   finalize-web  --in <pnpm sbom output> --out <file> --version <x.y.z>
 *   merge-desktop --cargo <cargo-cyclonedx output> --web <pnpm sbom output>
 *                 --out <file> --version <x.y.z>
 *   license-inventory --web <file> --desktop <file> --out <file>
 *   validate      --file <sbom> --product web|desktop --version <x.y.z>
 *                 [--cargo-lock <Cargo.lock>]
 *
 * Product assembly, validation, and license-inventory rules live in focused
 * modules so each release gate remains small and independently testable.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { createLicenseInventory } from './sbom-license-inventory.mjs'
import { finalizeWebSbom, mergeDesktopSbom } from './sbom-compose.mjs'
import { countCargoLockPackages, validateSbom } from './sbom-validation.mjs'
import { DESKTOP_CRATE, DEV_TOOLS, LIMITS, SUPPLIER, WEB_PURL_PREFIX } from './sbom-shared.mjs'

export { DESKTOP_CRATE, DEV_TOOLS, LIMITS, SUPPLIER, WEB_PURL_PREFIX }
export { countCargoLockPackages, validateSbom }
export { createLicenseInventory, finalizeWebSbom, mergeDesktopSbom }

const parseArgs = (argv) => {
    const args = {}
    for (let index = 0; index < argv.length; index += 1) {
        const key = argv[index]
        if (!key.startsWith('--') || index + 1 >= argv.length) {
            throw new Error(`[FAIL] bad argument: ${key}`)
        }
        args[key.slice(2)] = argv[index + 1]
        index += 1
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

const finalizeWeb = (args) => {
    need(args, 'in', 'out', 'version')
    writeJson(args.out, finalizeWebSbom(readJson(args.in), { version: args.version }))
    console.log(`[OK] PWA SBOM written to ${args.out}`)
    return 0
}

const mergeDesktop = (args) => {
    need(args, 'cargo', 'web', 'out', 'version')
    const merged = mergeDesktopSbom(readJson(args.cargo), readJson(args.web), {
        version: args.version,
    })
    writeJson(args.out, merged)
    console.log(`[OK] desktop SBOM written to ${args.out}`)
    return 0
}

const writeLicenseInventory = (args) => {
    need(args, 'web', 'desktop', 'out')
    writeFileSync(args.out, createLicenseInventory(readJson(args.web), readJson(args.desktop)))
    return 0
}

const validateFile = (args) => {
    need(args, 'file', 'product', 'version')
    const cargoLockPackages = args['cargo-lock']
        ? countCargoLockPackages(readFileSync(args['cargo-lock'], 'utf8'))
        : undefined
    const result = validateSbom(readJson(args.file), {
        product: args.product,
        version: args.version,
        cargoLockPackages,
    })
    console.log(`[INFO] ${args.file}: ${JSON.stringify(result.stats)}`)
    for (const error of result.errors) console.log(`[FAIL] ${error}`)
    if (result.errors.length > 0) return 1
    console.log(`[OK] ${args.product} SBOM ${args.file} is valid for ${args.version}`)
    return 0
}

const COMMANDS = {
    'finalize-web': finalizeWeb,
    'merge-desktop': mergeDesktop,
    'license-inventory': writeLicenseInventory,
    validate: validateFile,
}

export const main = (argv) => {
    const [command, ...rest] = argv
    if (!Object.hasOwn(COMMANDS, command)) {
        throw new Error(`[FAIL] unknown command: ${command ?? '(none)'}`)
    }
    const handler = COMMANDS[command]
    return handler(parseArgs(rest))
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
    try {
        process.exitCode = main(process.argv.slice(2))
    } catch (error) {
        console.log(error instanceof Error ? error.message : String(error))
        process.exitCode = 1
    }
}
