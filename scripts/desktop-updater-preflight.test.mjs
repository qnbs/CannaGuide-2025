import assert from 'node:assert/strict'
import { createServer } from 'node:net'
import { test } from 'node:test'

import {
    assertFuseFilesystem,
    assertIsolatedLinks,
    expectUnreachable,
} from './desktop-updater-preflight.mjs'

const loopback = { ifname: 'lo', flags: ['LOOPBACK', 'UP'] }
const dummy = { ifname: 'updater0', linkinfo: { info_kind: 'dummy' } }

test('network isolation requires active loopback, an unconnected dummy and no other device', () => {
    assert.doesNotThrow(() => assertIsolatedLinks([loopback, dummy]))
    assert.throws(() => assertIsolatedLinks([loopback]), /only loopback and the synthetic link/)
    assert.throws(() => assertIsolatedLinks([loopback, dummy, { ifname: 'eth0' }]), /only loopback/)
    assert.throws(() => assertIsolatedLinks([{ ifname: 'lo', flags: [] }, dummy]), /must be active/)
    assert.throws(() => assertIsolatedLinks([loopback, { ifname: 'updater0' }]), /must be a dummy/)
})

test('an accepted direct TCP connection fails the isolation probe', async () => {
    const server = createServer((socket) => socket.end())
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
    try {
        await assert.rejects(
            expectUnreachable('127.0.0.1', 4, server.address().port),
            /direct IPv4 connection succeeded/,
        )
    } finally {
        await new Promise((resolve) => server.close(resolve))
    }
})

test('a path on an ordinary filesystem cannot count as a FUSE mount', () => {
    assert.doesNotThrow(() => assertFuseFilesystem(0x65735546))
    assert.throws(() => assertFuseFilesystem(0xef53), /mount must use FUSE/)
})
