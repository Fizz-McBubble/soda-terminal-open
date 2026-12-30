import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createScannerAssistantRuntime } from './runtime'
import { scannerDistributionManifest } from './distribution'
import {
  presentConnectedScannerSnapshot,
  presentScannerHelperSnapshot,
} from './runtimeHelperVersion'
import { FakeEventSource, helperFetch, nativeIdentity, readySnapshot } from './runtime.testFixture'

const minimumFixture = vi.hoisted(() => ({ version: null as string | null }))
vi.mock('./distribution', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./distribution')>()
  return {
    ...actual,
    scannerDistributionManifest: {
      ...actual.scannerDistributionManifest,
      helper: {
        ...actual.scannerDistributionManifest.helper,
        get version() {
          return minimumFixture.version ?? actual.scannerDistributionManifest.helper.version
        },
      },
    },
  }
})

beforeEach(() => {
  minimumFixture.version = null
})

describe('scanner Helper version and update policy', () => {
  it('shows Esc only for a matching connected runtime and clears stale stop notices', () => {
    const current = {
      ...readySnapshot,
      capabilities: ['scan_escape'],
      stopReason: 'escape' as const,
      connectedVersions: { scanner: 'ZZZ-Scanner.Next-1.0.49-soda-r60' },
    }
    const present = (next: typeof readySnapshot, flags = ['scan_escape']) =>
      presentConnectedScannerSnapshot(next, '2.5.6', '1.5.2', flags)
    expect(present(current)).toMatchObject({ stopReason: 'escape', capabilities: ['scan_escape'] })
    const updated = {
      ...current,
      connectedVersions: { scanner: 'ZZZ-Scanner.Next-1.0.49-soda-r61' },
    }
    expect(
      presentConnectedScannerSnapshot(updated, '2.5.6', '1.5.3', ['scan_escape']),
    ).toMatchObject({
      stopReason: 'escape',
      capabilities: ['scan_escape'],
    })
    expect(present({ ...current, state: 'scanning' }).stopReason).toBeUndefined()
    for (const snapshot of [
      present(current, []),
      present(updated, []),
      present({ ...updated, connectedVersions: { scanner: 'ZZZ-Scanner.Next-1.0.49-soda-r62' } }),
      present({ ...current, connectedVersions: { scanner: 'ZZZ-Scanner.Next-1.0.49-soda-r59' } }),
      present({ ...current, readiness: { ...current.readiness, helperConnected: false } }),
    ]) {
      expect(snapshot.capabilities).toBeUndefined()
      expect(snapshot.stopReason).toBeUndefined()
    }
  })

  it.each([
    { ...nativeIdentity, version: '2.2.0' },
    { ...nativeIdentity, version: '99.0.0' },
    { ...nativeIdentity, version: '2.3.0' },
    { ...nativeIdentity, version: '2.5.7' },
    { ...nativeIdentity, version: '2.5.6', protocolVersion: 4 },
    { ...nativeIdentity, version: '2.5.5', protocolVersion: 4 },
    { ...nativeIdentity, version: ['2.3.9'] },
    { ...nativeIdentity, transport: 'node-compatibility' },
    { ...nativeIdentity, protocolVersion: 4 },
    { ...nativeIdentity, accountWriteEnabled: true },
    { ...nativeIdentity, importAccess: true },
    { ok: true },
  ])(
    'rejects incompatible helper capabilities before token or scan access: %j',
    async (identity) => {
      const fetchImpl = vi.fn<typeof fetch>(async () => new Response(JSON.stringify(identity)))
      const runtime = createScannerAssistantRuntime({ fetchImpl, maxReconnectAttempts: 1 })
      await expect(runtime.commands.retryConnection()).rejects.toThrow('画面扫描未就绪')
      await expect(runtime.commands.startScan()).rejects.toThrow('画面扫描未就绪')
      expect(fetchImpl.mock.calls).toHaveLength(2)
      expect(fetchImpl.mock.calls.every(([url]) => new URL(String(url)).pathname === '/')).toBe(
        true,
      )
    },
  )

  it.each([
    '2.3.4',
    '2.3.5',
    '2.3.6',
    '2.3.7',
    '2.3.8',
    '2.3.9',
    '2.3.20',
    '2.3.21',
    '2.4.0',
    '2.4.1',
    '2.4.2',
    '2.4.3',
    '2.4.4',
    '2.4.8',
    '2.4.9',
    '2.5.0',
    '2.5.1',
    '2.5.2',
    '2.5.3',
    '2.5.4',
    '2.5.5',
    '2.5.6',
    scannerDistributionManifest.helper.version,
  ])('connects to known Helper %s for updating and result recovery', async (version) => {
    const otherRequests = helperFetch()
    const fetchImpl = vi.fn<typeof fetch>((input, init) =>
      new URL(String(input)).pathname === '/'
        ? Promise.resolve(new Response(JSON.stringify({ ...nativeIdentity, version })))
        : otherRequests(input, init),
    )
    const runtime = createScannerAssistantRuntime({ fetchImpl, maxReconnectAttempts: 1 })
    await expect(runtime.commands.retryConnection()).resolves.toBeUndefined()
    expect(fetchImpl.mock.calls.map(([url]) => new URL(String(url)).pathname)).toEqual([
      '/',
      '/token',
      '/api/retry',
    ])
  })

  it.each(['2.3.1', '2.3.8', '2.3.9', '2.3.19'])(
    'requires outdated Helper %s below published 2.3.20 to update before a new scan, while keeping result recovery',
    async (version) => {
      const otherRequests = helperFetch()
      const fetchImpl = vi.fn<typeof fetch>((input, init) =>
        new URL(String(input)).pathname === '/'
          ? Promise.resolve(new Response(JSON.stringify({ ...nativeIdentity, version })))
          : otherRequests(input, init),
      )
      const runtime = createScannerAssistantRuntime({ fetchImpl, maxReconnectAttempts: 1 })
      await expect(runtime.commands.startScan()).rejects.toThrow('请更新画面扫描后再扫描')
      expect(otherRequests).not.toHaveBeenCalled()
      await expect(runtime.commands.requestResultFile()).resolves.toEqual(
        expect.objectContaining({ resultFileHandle: 'scanner-r10c-test' }),
      )
      expect(
        fetchImpl.mock.calls.some(([url]) => new URL(String(url)).pathname === '/api/start'),
      ).toBe(false)
    },
  )

  it.each(['2.3.20', '2.3.999', '2.4.0', '2.4.1', '2.4.2', '2.4.3'])(
    'requires Helper %s to update when tested against the 2.4.4 candidate minimum, while keeping result recovery',
    async (version) => {
      minimumFixture.version = '2.4.4'
      const otherRequests = helperFetch()
      const fetchImpl = vi.fn<typeof fetch>((input, init) =>
        new URL(String(input)).pathname === '/'
          ? Promise.resolve(new Response(JSON.stringify({ ...nativeIdentity, version })))
          : otherRequests(input, init),
      )
      const runtime = createScannerAssistantRuntime({ fetchImpl, maxReconnectAttempts: 1 })
      await expect(runtime.commands.startScan()).rejects.toThrow('请更新画面扫描后再扫描')
      expect(otherRequests).not.toHaveBeenCalled()
      await expect(runtime.commands.requestResultFile()).resolves.toEqual(
        expect.objectContaining({ resultFileHandle: 'scanner-r10c-test' }),
      )
      expect(
        fetchImpl.mock.calls.some(([url]) => new URL(String(url)).pathname === '/api/start'),
      ).toBe(false)
    },
  )

  it('shows an update even if an old Helper reports the current component as ready', async () => {
    FakeEventSource.latest = null
    const otherRequests = helperFetch()
    const fetchImpl = vi.fn<typeof fetch>((input, init) =>
      new URL(String(input)).pathname === '/'
        ? Promise.resolve(new Response(JSON.stringify({ ...nativeIdentity, version: '2.3.9' })))
        : otherRequests(input, init),
    )
    const runtime = createScannerAssistantRuntime({
      fetchImpl,
      EventSourceImpl: FakeEventSource as unknown as typeof EventSource,
    })
    const listener = vi.fn()
    const unsubscribe = runtime.subscribe(listener)
    await vi.waitFor(() => expect(FakeEventSource.latest).not.toBeNull())
    const stream = FakeEventSource.latest as FakeEventSource | null
    stream?.emit(readySnapshot)
    expect(listener).toHaveBeenLastCalledWith(
      expect.objectContaining({
        state: 'ready',
        readiness: expect.objectContaining({ helperConnected: true }),
        distribution: expect.objectContaining({ state: 'update_available', action: 'update' }),
      }),
    )
    unsubscribe()
  })

  it.each([
    scannerDistributionManifest.helper.version,
    '2.3.999',
    '2.4.0',
    '2.4.1',
    '2.4.2',
    '2.4.3',
    '2.4.4',
  ])('allows a newer compatible Helper %s to start without a downgrade prompt', async (version) => {
    // Freeze the older minimum this forward-compatibility matrix was defined
    // against. The current 2.4.4 minimum and old-version recovery stay above.
    minimumFixture.version = '2.3.9'
    const requests = helperFetch()
    const fetchImpl = vi.fn<typeof fetch>((input, init) =>
      new URL(String(input)).pathname === '/'
        ? Promise.resolve(new Response(JSON.stringify({ ...nativeIdentity, version })))
        : requests(input, init),
    )
    const runtime = createScannerAssistantRuntime({ fetchImpl })
    await expect(runtime.commands.startScan()).resolves.toBeUndefined()
    expect(
      fetchImpl.mock.calls.some(([url]) => new URL(String(url)).pathname === '/api/start'),
    ).toBe(true)
  })

  it('stops the previous release before pairing or starting a new scan', async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () =>
      Response.json({ ...nativeIdentity, version: '2.5.5', installerVersion: '1.5.1' }),
    )
    const runtime = createScannerAssistantRuntime({ fetchImpl })
    await expect(runtime.commands.startScan()).rejects.toThrow('请更新画面扫描后再扫描')
    expect(fetchImpl.mock.calls.map(([url]) => new URL(String(url)).pathname)).toEqual(['/'])
  })

  it('keeps the historical 1.4.9 start path at its reviewed Helper minimum', async () => {
    minimumFixture.version = '2.5.5'
    const requests = helperFetch()
    const fetchImpl = vi.fn<typeof fetch>((input, init) =>
      new URL(String(input)).pathname === '/'
        ? Promise.resolve(
            Response.json({ ...nativeIdentity, version: '2.5.5', installerVersion: '1.4.9' }),
          )
        : requests(input, init),
    )
    const runtime = createScannerAssistantRuntime({ fetchImpl })
    await expect(runtime.commands.startScan()).resolves.toBeUndefined()
    expect(fetchImpl.mock.calls.map(([url]) => new URL(String(url)).pathname)).toEqual([
      '/',
      '/token',
      '/api/start',
    ])
    const snapshot = presentScannerHelperSnapshot(readySnapshot, '2.5.5', {
      installer: '1.4.9',
      scanner: 'ZZZ-Scanner.Next-1.0.49-soda-r58',
      runtime: 'soda-scanner-zzz-next-ppocrv6-18-rc8-46-local-20261226',
    })
    expect(snapshot.distribution).toMatchObject({
      state: 'update_available',
      action: 'update',
      targetVersion: scannerDistributionManifest.runtime.version,
    })
  })

  it('classifies an old helper payload failure as repair, independently of its version', () => {
    const snapshot = {
      ...readySnapshot,
      state: 'connection_failed' as const,
      distribution: {
        ...readySnapshot.distribution!,
        state: 'repair_required' as const,
        action: 'repair' as const,
      },
      error: {
        diagnosticCode: 'helper_incompatible',
        userMessage: '当前锁定扫描组件尚未就绪。',
        recoveryAction: 'retry' as const,
      },
    }
    const result = presentScannerHelperSnapshot(
      snapshot,
      scannerDistributionManifest.helper.version,
    )
    expect(result.error?.diagnosticCode).toBe('runtime_repair_required')
    expect(result.distribution?.action).toBe('repair')
  })

  it('does not retry a scan if the restarted Helper requires updating', async () => {
    let identities = 0
    let scanRequests = 0
    const fetchImpl = vi.fn<typeof fetch>(async (input) => {
      switch (new URL(String(input)).pathname) {
        case '/':
          return new Response(
            JSON.stringify({
              ...nativeIdentity,
              version: ++identities === 1 ? scannerDistributionManifest.helper.version : '2.3.9',
            }),
          )
        case '/token':
          return new Response(JSON.stringify({ token: 's'.repeat(48) }))
        case '/api/start':
          scanRequests += 1
          return new Response(null, { status: 401 })
        default:
          throw new Error('unexpected request')
      }
    })
    const runtime = createScannerAssistantRuntime({ fetchImpl })
    await expect(runtime.commands.startScan()).rejects.toThrow('请更新画面扫描后再扫描')
    expect(identities).toBe(2)
    expect(scanRequests).toBe(1)
  })

  it('preserves ready state and displays compact update notice for installer-only upgrades', () => {
    const snapshot = {
      state: 'ready' as const,
      permission: 'granted' as const,
      readiness: {
        helperConnected: true,
        gameFrameReadable: true,
        accountWriteEnabled: false as const,
      },
      config: {
        scopeLabel: 'synthetic',
        localOnly: true as const,
        reviewPolicyLabel: 'synthetic',
        safeStopAvailable: true as const,
      },
      distribution: {
        state: 'ready' as const,
        installedVersion: scannerDistributionManifest.runtime.version,
        targetVersion: scannerDistributionManifest.runtime.version,
        progressPercent: null,
        action: 'none' as const,
        message: '连接就绪',
      },
    }
    const projected = presentScannerHelperSnapshot(
      snapshot,
      scannerDistributionManifest.helper.version,
      {
        installer: '1.1.5',
        helper: scannerDistributionManifest.helper.version,
        runtime: scannerDistributionManifest.runtime.version,
        scanner: scannerDistributionManifest.runtime.nativeCapture.componentVersion,
      },
    )
    expect(projected.readiness.helperConnected).toBe(true)
    expect(projected.distribution?.state).toBe('ready')
    expect(projected.distribution?.message).toContain('画面扫描有新版本')
  })

  it('blocks compatible runtime when helper or runtime layer itself is outdated', () => {
    const snapshot = {
      state: 'ready' as const,
      permission: 'granted' as const,
      readiness: {
        helperConnected: true,
        gameFrameReadable: true,
        accountWriteEnabled: false as const,
      },
      config: {
        scopeLabel: 'synthetic',
        localOnly: true as const,
        reviewPolicyLabel: 'synthetic',
        safeStopAvailable: true as const,
      },
      distribution: {
        state: 'ready' as const,
        installedVersion: scannerDistributionManifest.runtime.version,
        targetVersion: scannerDistributionManifest.runtime.version,
        progressPercent: null,
        action: 'none' as const,
        message: '连接就绪',
      },
    }
    const projected = presentScannerHelperSnapshot(snapshot, '2.3.15', {
      installer: '1.1.5',
      helper: '2.3.15',
      runtime: scannerDistributionManifest.runtime.version,
      scanner: scannerDistributionManifest.runtime.nativeCapture.componentVersion,
    })
    expect(projected.distribution?.state).toBe('update_available')
    expect(projected.distribution?.action).toBe('update')
  })
})
