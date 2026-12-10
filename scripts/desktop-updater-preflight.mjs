import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { closeSync, openSync, readFileSync, statfsSync } from 'node:fs'
import { connect } from 'node:net'
import { arch } from 'node:os'
import { join } from 'node:path'

import { describeApp, launchApp, requireRunning, waitFor } from './desktop-updater-harness.mjs'

const command = (file, args, options = {}) =>
    execFileSync(file, args, { encoding: 'utf8', timeout: 5000, ...options }).trim()

export function expectUnreachable(host, family, port = 443) {
    return new Promise((resolve, reject) => {
        const socket = connect({ host, family, port })
        socket.setTimeout(1500, () =>
            socket.destroy(new Error(`direct IPv${family} probe timed out`)),
        )
        socket.on('error', (error) => {
            if (['EACCES', 'ENETUNREACH', 'EHOSTUNREACH', 'EAFNOSUPPORT'].includes(error.code))
                return resolve()
            reject(error)
        })
        socket.once('connect', () =>
            socket.destroy(new Error(`direct IPv${family} connection succeeded`)),
        )
    })
}

export function assertIsolatedLinks(links) {
    assert.deepEqual(
        links.map((link) => link.ifname).sort(),
        ['lo', 'updater0'],
        'the namespace must contain only loopback and the synthetic link',
    )
    assert.ok(
        links.find((link) => link.ifname === 'lo').flags.includes('UP'),
        'loopback must be active',
    )
    assert.equal(
        links.find((link) => link.ifname === 'updater0').linkinfo?.info_kind,
        'dummy',
        'synthetic link must be a dummy device',
    )
}

async function checkIsolatedNetwork() {
    assertIsolatedLinks(JSON.parse(command('ip', ['-json', '-details', 'link', 'show'])))
    // Documentation-only addresses. Even a failed isolation check must not contact a real service.
    await expectUnreachable('192.0.2.1', 4)
    await expectUnreachable('2001:db8::1', 6)
    command(
        'python3',
        [
            '-I',
            '-c',
            'from gi.repository import Gio\nassert Gio.NetworkMonitor.get_default().get_network_available(), "GLib reports offline"',
        ],
        { env: { PATH: '/usr/bin:/bin', GIO_USE_NETWORK_MONITOR: 'netlink' } },
    )
}

function checkSession(probe) {
    command('xdpyinfo', [])
    command('gdbus', [
        'call',
        '--session',
        '--dest',
        'org.a11y.Bus',
        '--object-path',
        '/org/a11y/bus',
        '--method',
        'org.a11y.Bus.GetAddress',
    ])
    probe.apps()
    if (probe.lastError()) throw new Error(`AT-SPI preflight failed: ${probe.lastError()}`)
    command('openssl', ['version'])
}

function logLibraries(root, log) {
    const libraryPath = join(root, 'usr/lib')
    const environment = { PATH: '/usr/bin:/bin', LC_ALL: 'C', LD_LIBRARY_PATH: libraryPath }
    for (const [label, binary] of [
        ['app', join(root, 'usr/bin/cannaguide-desktop')],
        ['WebKitGTK', join(libraryPath, 'libwebkit2gtk-4.1.so.0')],
    ]) {
        const dependencies = command('ldd', [binary], { env: environment })
        const missing = dependencies.split('\n').filter((line) => line.includes('not found'))
        assert.equal(missing.length, 0, `${label} libraries unavailable: ${missing.join(' ')}`)
        const host = dependencies.split('\n').filter((line) => /=> \/(usr\/)?lib/.test(line))
        log(
            `${label} host libraries:\n${host.map((line) => line.trim().replace(/ \(0x[0-9a-f]+\)$/, '')).join('\n')}`,
        )
    }
    // WebKitGTK also loads the GL dispatch libraries at runtime.
    const graphics = ['libEGL.so.1', 'libGL.so.1', 'libGLESv2.so.2']
    command(
        'python3',
        [
            '-I',
            '-c',
            'import ctypes, sys\nfor library in sys.argv[1:]:\n    ctypes.CDLL(library)',
            ...graphics,
        ],
        { env: environment },
    )
    log(`Runtime graphics libraries loaded: ${graphics.join(', ')}`)
    const webkit = join(libraryPath, 'libwebkit2gtk-4.1.so.0')
    log(
        command('readelf', ['-n', webkit])
            .split('\n')
            .find((line) => line.includes('Build ID'))
            ?.trim() ?? 'WebKitGTK ELF build ID unavailable',
    )
}

async function checkFuseMount(appimage, env, probe, log) {
    try {
        closeSync(openSync('/dev/fuse', 'r+'))
    } catch (error) {
        throw new Error(`native FUSE requires read/write access to /dev/fuse: ${error.message}`)
    }
    const mount = launchApp(appimage, env, ['--appimage-mount'])
    try {
        const root = await waitFor(
            () => {
                requireRunning(mount, probe)
                return mount
                    .output()
                    .toString()
                    .match(/^\/[^\r\n]+(?=\r?\n)/m)?.[0]
            },
            10_000,
            100,
        )
        assert.ok(root, `AppImage mount did not supply a path (${describeApp(mount, probe)})`)
        assertFuseFilesystem(
            statfsSync(root).type,
            `AppImage mount must use FUSE (${describeApp(mount, probe)})`,
        )
        log('AppImage mode: FUSE (verified mount)')
        logLibraries(root, log)
    } finally {
        await mount.stop(2000)
    }
}

export function assertFuseFilesystem(type, message = 'AppImage mount must use FUSE') {
    assert.equal(type, 0x65735546, message)
}

/** Run before the app creates saved state. Native CI requires FUSE and isolated network access. */
export async function preflight({ appimage, env, probe, log, extractAndRun, isolatedNetwork }) {
    const os = readFileSync('/etc/os-release', 'utf8').match(/^PRETTY_NAME=(.*)$/m)?.[1]
    log(`Runtime: ${os ?? 'Linux'} / ${arch()} / ${command('getconf', ['GNU_LIBC_VERSION'])}`)
    if (isolatedNetwork) {
        await checkIsolatedNetwork()
        log('Network: no uplink; GLib reports online; direct IPv4 and IPv6 probes rejected')
    } else {
        log('Network: proxy observations only; direct egress is not tested')
    }
    checkSession(probe)
    if (extractAndRun) log('AppImage mode: extract-and-run (explicit local diagnostic)')
    else await checkFuseMount(appimage, env, probe, log)
}
