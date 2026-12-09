/**
 * The signed updater entry of one desktop bundle for latest.json, and the release gate for
 * the Linux AppImage (GH #987). Split from desktop-release-manifest.mjs, which plans the
 * release and calls this once per updater bundle.
 */
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'

import { verifyMinisign } from './minisign.mjs'

/** What the release may do with the updater entry of the Linux AppImage (GH #987). */
export const APPIMAGE_UPDATER_POLICIES = ['include', 'omit']

/**
 * The policy a run applies. A qualification run (no release tag) may treat an unset policy as
 * "omit" so that building and verifying stays possible; a release never does.
 */
export const effectivePolicy = (policy, whenUndecided) => {
    if (APPIMAGE_UPDATER_POLICIES.includes(policy) || whenUndecided !== 'omit') return policy
    console.warn(
        '[WARN] the AppImage updater policy is not set; this run omits the AppImage updater entries (a release would fail)',
    )
    return 'omit'
}

/**
 * The 24.04 AppImage needs glibc 2.39, and the updater would replace an installed AppImage
 * on Ubuntu 22.04 or Debian 12 with it; only the content of latest.json decides that. So a
 * release must record its choice in apps/desktop/updater-policy.json. Returns true when the
 * AppImage updater entry is not to be written: the policy is missing or invalid (a problem
 * is recorded) or it says "omit".
 */
const holdsAppImageUpdater = ({ spec, bundle, appImageUpdater: policy, problems, target }) => {
    if (bundle !== 'appimage' || spec.platform !== 'linux-x86_64') return false
    if (APPIMAGE_UPDATER_POLICIES.includes(policy)) return policy === 'omit'
    problems.push(
        `${target}: the AppImage updater policy is ${JSON.stringify(policy ?? 'undecided')}; set "linuxAppImage" in apps/desktop/updater-policy.json to "include" or "omit" (docs/release-process.md, release gate for the AppImage updater)`,
    )
    return true
}

/**
 * The signed updater entry of one bundle. Null when there is none to write: either a problem
 * is recorded in `problems`, or the AppImage policy is "omit" (nothing is recorded then).
 */
export const updaterEntry = (input) => {
    const { target, spec, shipped, bundle, pattern, problems } = input
    const matches = shipped.filter((file) => pattern.test(file))
    if (matches.length !== 1) {
        problems.push(
            `${target}: expected one ${bundle} updater bundle matching ${pattern}, found ${matches.length}`,
        )
        return null
    }
    const [file] = matches
    if (!existsSync(`${file}.sig`)) {
        problems.push(`${target}: updater bundle ${path.basename(file)} has no signature`)
        return null
    }
    const signature = readFileSync(`${file}.sig`, 'utf8').trim()
    const verified = verifyMinisign(readFileSync(file), signature, input.pubkey)
    if (!verified.ok) {
        problems.push(`${target}: updater signature of ${path.basename(file)} ${verified.reason}`)
        return null
    }
    if (holdsAppImageUpdater(input)) return null
    const name = input.assetName(file, input.version, spec.arch)
    return { signature, url: `${input.baseUrl}/${encodeURIComponent(name)}` }
}
