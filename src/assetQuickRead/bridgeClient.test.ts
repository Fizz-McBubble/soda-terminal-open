import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  AssetQuickReadBridgeClient,
  assetQuickReadBridgeUrl,
  assetQuickReadBridgeUrls,
} from './bridgeClient'
import { assetFailureDiagnostic } from './diagnostics'
import { health, job, jobId, session, transport } from './bridgeClient.testFixture'

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})
describe('independent asset bridge client', () => {
  it('keeps the optional local game hint out of automatic feedback', async () => {
    const client = new AssetQuickReadBridgeClient(
      transport([
        { body: health },
        { body: session },
        { body: job },
        ...[null, true, false, 'invalid'].map((gameRunning) => ({ body: { ...job, gameRunning } })),
      ]),
    )
    await client.connect()
    for (const expected of [undefined, null, true, false]) {
      const status = await client.status(jobId)
      expect(status.gameRunning).toBe(expected)
      expect(JSON.stringify(assetFailureDiagnostic('waiting', undefined, status))).not.toContain(
        'gameRunning',
      )
    }
    await expect(client.status(jobId)).rejects.toThrow()
  })

  it('refuses a locally expired session before dispatching a read', async () => {
    const fetcher = transport([
      { body: health },
      { body: { ...session, expiresAt: new Date(0).toISOString() } },
    ])
    const client = new AssetQuickReadBridgeClient(fetcher)
    await client.connect()
    await expect(client.start('synthetic-directory', job.targetAccountId)).rejects.toMatchObject({
      diagnosticCode: 'token_invalid',
    })
    expect(fetcher).toHaveBeenCalledTimes(2)
  })
  it('preserves a native 401 after a service restart', async () => {
    const fetcher = transport([
      { body: health },
      { body: session },
      { status: 401, body: { error: { code: 'token_invalid' } } },
    ])
    const client = new AssetQuickReadBridgeClient(fetcher)
    await client.connect()
    await expect(client.start('synthetic-directory', job.targetAccountId)).rejects.toMatchObject({
      diagnosticCode: 'token_invalid',
    })
    expect(fetcher).toHaveBeenCalledTimes(3)
  })
  it('checks only the selected directory through the paired local bridge, without starting a job', async () => {
    const version = '1.1.4'
    const reply = { edition: 'global', liveSupported: false }
    const fetcher = transport([
      { body: { ...health, version, capabilities: [...health.capabilities, 'client_edition'] } },
      { body: { ...session, version } },
      { body: reply },
      { body: { edition: 'Asia', liveSupported: true } },
    ])
    const client = new AssetQuickReadBridgeClient(fetcher)
    await client.connect()
    const signal = new AbortController().signal
    await expect(client.clientEdition(' F:/Synthetic ', signal)).resolves.toEqual(reply)
    expect(fetcher.mock.calls[2]?.[0]).toBe(assetQuickReadBridgeUrl + '/client-edition')
    expect(fetcher.mock.calls[2]?.[1]?.body).toBe(
      JSON.stringify({ clientDirectory: 'F:/Synthetic' }),
    )
    await expect(client.clientEdition('F:/Synthetic', signal)).rejects.toThrow()
    expect(fetcher.mock.calls.every(([url]) => !String(url).includes('/jobs'))).toBe(true)
  })

  it('accepts CN and all four Global live regions while rejecting unresolved region labels', async () => {
    const response = (region: string) => ({
      body: {
        jobId,
        targetAccountId: 'account-synthetic',
        capturedAt: job.startedAt,
        snapshot: { source: { requested_game_region: region } },
        sha256: 'a'.repeat(64),
      },
    })
    const client = new AssetQuickReadBridgeClient(
      transport([
        { body: { ...health, capabilities: [...health.capabilities, 'global_regions'] } },
        { body: session },
        response('Global'),
        response('Asia'),
        response('America'),
        response('Europe'),
        response('TW,HK,MO'),
        response('CN'),
      ]),
    )
    await client.connect()
    await expect(client.result(jobId)).rejects.toThrow()
    for (const region of ['Asia', 'America', 'Europe', 'TW,HK,MO', 'CN']) {
      await expect(client.result(jobId)).resolves.toMatchObject(response(region).body)
    }
  })
  it('accepts only a blocked result with a known issue group from the bridge', async () => {
    const diagnostics = {
      candidateStatus: 'validation_failed',
      candidateIssueCount: 1,
      candidateIssueGroup: 'disc_reference',
    }
    const blocked = {
      ...job,
      state: 'error',
      phase: 'validation',
      code: 'candidate_validation_issues',
      diagnostics,
    }
    const malformed = [
      { ...blocked, candidateAvailable: true },
      { ...blocked, phase: 'capture' },
      { ...blocked, state: 'received' },
      { ...blocked, diagnostics: { ...diagnostics, candidateIssueGroup: 'private input' } },
      { ...blocked, diagnostics: { ...diagnostics, candidateIssueCount: 0 } },
    ]
    const client = new AssetQuickReadBridgeClient(
      transport([
        { body: health },
        { body: session },
        { body: blocked },
        ...malformed.map((body) => ({ body })),
      ]),
    )
    await client.connect()
    expect((await client.status(jobId)).diagnostics).toEqual(diagnostics)
    for (let i = 0; i < malformed.length; i++)
      await expect(client.status(jobId)).rejects.toThrow()
  })
  it('preserves reviewed candidate evidence and strips raw status or issue output from the job DTO', async () => {
    const details = {
      nativeErrorCode: 1450,
      childExitCode: 3221225477,
      candidateStatus: 'validation_failed',
      candidateIssueCount: 7,
    }
    const fetcher = transport([
      { body: health },
      { body: session },
      {
        status: 202,
        body: {
          ...job,
          diagnostics: {
            ...details,
            status: 'private raw status',
            issues: ['private issue body'],
            stderr: 'private output',
          },
        },
      },
    ])
    const client = new AssetQuickReadBridgeClient(fetcher)
    await client.connect()
    expect((await client.start('D:\\Synthetic Game', 'account-synthetic')).diagnostics).toEqual(
      details,
    )
  })
  it.each([
    { candidateStatus: 'private status' },
    { candidateIssueCount: 101 },
    { candidateIssueCount: 1.5 },
  ])('rejects unreviewed candidate evidence %o from the job DTO', async (diagnostics) => {
    const fetcher = transport([
      { body: health },
      { body: session },
      { status: 202, body: { ...job, diagnostics } },
    ])
    const client = new AssetQuickReadBridgeClient(fetcher)
    await client.connect()
    await expect(client.start('D:\\Synthetic Game', 'account-synthetic')).rejects.toThrow()
  })

  it.each(['1.0.0', '1.0.1', '1.0.2', '1.1.0', '1.1.1', '1.1.2', '1.1.3', '1.1.4', '1.1.5', '1.1.6', '1.1.7'])(
    'pairs with supported bridge %s',
    async (version) => {
      const fetcher = transport([
        { body: { ...health, version } },
        { body: { ...session, version } },
        { status: 202, body: job },
      ])
      const client = new AssetQuickReadBridgeClient(fetcher)
      await expect(client.connect()).resolves.toMatchObject({ version })
      await expect(client.start('D:\\Synthetic Game', 'account-synthetic')).resolves.toEqual(job)
    },
  )
  it.each(['1.1.7-private', '1.1.8', '1.1.9', '1.2.0', '2.0.0'])(
    'rejects unsupported bridge %s before pairing',
    async (version) => {
      const fetcher = transport([{ body: { ...health, version } }])
      await expect(new AssetQuickReadBridgeClient(fetcher).connect()).rejects.toThrow('版本不兼容')
      expect(fetcher).toHaveBeenCalledTimes(1)
    },
  )
  it('rejects an unknown session version without authorizing a capture', async () => {
    const fetcher = transport([
      { body: { ...health, version: '1.0.1' } },
      { body: { ...session, version: '2.0.0' } },
    ])
    const client = new AssetQuickReadBridgeClient(fetcher)
    await expect(client.connect()).rejects.toThrow()
    await expect(client.start('D:\\Synthetic Game', 'account-synthetic')).rejects.toThrow('先连接')
    expect(fetcher).toHaveBeenCalledTimes(2)
  })
  it('binds the native browser fetch receiver when using the default transport', async () => {
    const responses = [health, session]
    vi.stubGlobal('fetch', function (this: unknown) {
      if (this !== globalThis) throw new TypeError('Illegal invocation')
      return Promise.resolve(new Response(JSON.stringify(responses.shift()), { status: 200 }))
    })
    await expect(new AssetQuickReadBridgeClient().connect()).resolves.toEqual(health)
  })
  it('cannot start without a RAM session and never makes a protected request', async () => {
    const fetcher = transport([])
    await expect(
      new AssetQuickReadBridgeClient(fetcher).start('D:\\Synthetic Game', 'account-synthetic'),
    ).rejects.toThrow('先连接')
    expect(fetcher).not.toHaveBeenCalled()
  })
  it('validates health and carries RAM authorization only in a header', async () => {
    const fetcher = transport([{ body: health }, { body: session }, { status: 202, body: job }])
    const client = new AssetQuickReadBridgeClient(fetcher)
    await client.connect()
    expect(await client.start('D:\\Synthetic Game', 'account-synthetic')).toEqual(job)
    const [url, request] = fetcher.mock.calls[2]!
    expect(url).toBe(`${assetQuickReadBridgeUrl}/jobs`)
    expect(url).not.toContain(session.token)
    expect(request?.headers).toMatchObject({ Authorization: `Bearer ${session.token}` })
    expect(JSON.parse(request!.body as string)).toEqual({
      clientDirectory: 'D:\\Synthetic Game',
      targetAccountId: 'account-synthetic',
      riskAcknowledged: true,
    })
    expect(request).toMatchObject({ credentials: 'omit', redirect: 'error', cache: 'no-store' })
  })
  it('discovers a fixed fallback without sending account data or a token to the unavailable port', async () => {
    const fetcher = vi.fn<typeof fetch>(async (url) => {
      if (String(url).startsWith(assetQuickReadBridgeUrl)) throw new TypeError('excluded port')
      if (String(url).endsWith('/health')) return new Response(JSON.stringify(health))
      if (String(url).endsWith('/connect')) return new Response(JSON.stringify(session))
      return new Response(JSON.stringify(job), { status: 202 })
    })
    const client = new AssetQuickReadBridgeClient(fetcher)
    await client.connect()
    await client.start('D:\\Synthetic Game', 'account-synthetic')
    expect(fetcher.mock.calls.map(([url]) => url)).toEqual([
      `${assetQuickReadBridgeUrls[0]}/health`,
      `${assetQuickReadBridgeUrls[1]}/health`,
      `${assetQuickReadBridgeUrls[1]}/connect`,
      `${assetQuickReadBridgeUrls[1]}/jobs`,
    ])
    expect(fetcher.mock.calls[0]?.[1]?.headers).not.toHaveProperty('Authorization')
    expect(fetcher.mock.calls[1]?.[1]?.headers).not.toHaveProperty('Authorization')
  })
  it('rejects incompatible health before pairing or any start', async () => {
    const fetcher = transport([{ body: { ...health, protocolVersion: 9 } }])
    await expect(new AssetQuickReadBridgeClient(fetcher).connect()).rejects.toThrow()
    expect(fetcher).toHaveBeenCalledTimes(1)
  })
  it('does not silently retry a rejected start or expose arbitrary server errors', async () => {
    const fetcher = transport([
      { body: health },
      { body: session },
      { status: 409, body: { error: { code: 'game_running', privateBody: 'not exposed' } } },
    ])
    const client = new AssetQuickReadBridgeClient(fetcher)
    await client.connect()
    await expect(client.start('D:\\Synthetic Game', 'account-synthetic')).rejects.toThrow(
      '完全退出',
    )
    expect(fetcher).toHaveBeenCalledTimes(3)
  })
  it('stops a specific owned job and rejects a path-shaped identifier', async () => {
    const fetcher = transport([
      { body: health },
      { body: session },
      { body: { ...job, state: 'stopped' } },
    ])
    const client = new AssetQuickReadBridgeClient(fetcher)
    await client.connect()
    expect((await client.cancel(jobId)).state).toBe('stopped')
    await expect(client.cancel('../../other')).rejects.toThrow()
    expect(fetcher).toHaveBeenCalledTimes(3)
  })
})

it('launches only from explicit connect after probing, then pairs without starting a capture', async () => {
  vi.useFakeTimers()
  const fetcher = transport([{ body: health }, { body: session }])
  for (let index = 0; index < assetQuickReadBridgeUrls.length; index++)
    fetcher.mockRejectedValueOnce(new TypeError('service not running'))
  const launch = vi.fn()
  const pending = new AssetQuickReadBridgeClient(fetcher, launch).connect({ launchIfMissing: true })
  await vi.advanceTimersByTimeAsync(350)
  await expect(pending).resolves.toEqual(health)
  expect(launch).toHaveBeenCalledOnce()
  expect(fetcher.mock.calls.map((call) => call[0])).toEqual([
    `${assetQuickReadBridgeUrl}/health`,
    `${assetQuickReadBridgeUrls[1]}/health`,
    `${assetQuickReadBridgeUrls[2]}/health`,
    `${assetQuickReadBridgeUrl}/health`,
    `${assetQuickReadBridgeUrl}/connect`,
  ])
})
it('bounds even a non-settling transport and aborts a launch wait without pairing', async () => {
  vi.useFakeTimers()
  const fetcher = vi.fn<typeof fetch>().mockReturnValue(new Promise(() => {}))
  const launch = vi.fn()
  const abort = new AbortController()
  const pending = new AssetQuickReadBridgeClient(fetcher, launch).connect({
    launchIfMissing: true,
    signal: abort.signal,
  })
  await vi.advanceTimersByTimeAsync(3000)
  expect(launch).toHaveBeenCalledOnce()
  abort.abort()
  await expect(pending).rejects.toMatchObject({ name: 'AbortError' })
  await vi.advanceTimersByTimeAsync(4000)
  expect(fetcher).toHaveBeenCalledTimes(assetQuickReadBridgeUrls.length)
})
it('reaches the third fallback after two hanging ports within the total budget', async () => {
  vi.useFakeTimers()
  const fetcher = vi.fn<typeof fetch>((url) =>
    String(url).startsWith(assetQuickReadBridgeUrls[2]!)
      ? Promise.resolve(new Response(JSON.stringify(health)))
      : new Promise(() => {}),
  )
  const pending = new AssetQuickReadBridgeClient(fetcher).probe()
  await vi.advanceTimersByTimeAsync(2000)
  await expect(pending).resolves.toEqual(health)
  expect(fetcher.mock.calls.map(([url]) => url)).toEqual(
    assetQuickReadBridgeUrls.map((base) => `${base}/health`),
  )
})
it('accepts 1500ms health on the last port when earlier refusals leave the budget available', async () => {
  vi.useFakeTimers()
  const fetcher = vi.fn<typeof fetch>((url) => {
    if (!String(url).startsWith(assetQuickReadBridgeUrls[2]!))
      return Promise.reject(new TypeError('not listening'))
    if (String(url).endsWith('/health')) {
      return new Promise((resolve) =>
        setTimeout(
          () =>
            resolve(
              new Response(
                JSON.stringify({
                  service: 'soda-asset-quick-read',
                  version: '1.0.4',
                  protocolVersion: 1,
                  capabilities: ['asset_snapshot', 'cancel'],
                  state: 'idle',
                }),
              ),
            ),
          1500,
        ),
      )
    }
    return Promise.resolve(new Response(JSON.stringify({ ...session, version: '1.0.4' })))
  })
  const client = new AssetQuickReadBridgeClient(fetcher)
  const pending = client.connect()
  await vi.advanceTimersByTimeAsync(1000)
  await vi.advanceTimersByTimeAsync(500)
  await expect(pending).resolves.toMatchObject({ version: '1.0.4' })
  expect(fetcher).toHaveBeenCalledTimes(4)
})
it('does not let a late settling connection response overwrite an aborted or superseded session', async () => {
  vi.useFakeTimers()
  let resolveSession!: (res: Response) => void
  const fetcher = vi.fn<typeof fetch>(async (url) => {
    if (String(url).endsWith('/health')) {
      return new Response(JSON.stringify(health))
    }
    if (String(url).endsWith('/connect')) {
      return new Promise<Response>((resolve) => {
        resolveSession = resolve
      })
    }
    return new Response(JSON.stringify(job))
  })
  const client = new AssetQuickReadBridgeClient(fetcher)
  const abort = new AbortController()
  const pending1 = client.connect({ signal: abort.signal })
  await vi.waitFor(() => expect(resolveSession).toBeTypeOf('function'))
  abort.abort()
  await expect(pending1).rejects.toMatchObject({ cause: { name: 'AbortError' } })

  resolveSession(new Response(JSON.stringify(session)))
  await Promise.resolve()
  await expect(client.start('D:\\Synthetic Game', 'account-synthetic')).rejects.toThrow('先连接')
})

it('records the finite failed health-probe stage without exposing a local address', async () => {
  const fetcher = vi.fn<typeof fetch>().mockRejectedValue(new TypeError('private local detail'))
  const client = new AssetQuickReadBridgeClient(fetcher)
  const failure = await client.probe(undefined, 3000).catch((error: unknown) => error)
  expect(failure).toMatchObject({
    message: expect.not.stringContaining('private local detail'),
    diagnostic: {
      connectionStage: 'health_probe',
      protocolLaunchAttempted: false,
      healthProbeAttempts: assetQuickReadBridgeUrls.length,
    },
  })
})

it('classifies an incompatible connect response without exposing its private body', async () => {
  const fetcher = vi.fn<typeof fetch>(async (url) => {
    if (String(url).endsWith('/health')) return new Response(JSON.stringify(health))
    return new Response(JSON.stringify({ ['token']: 'private short token', version: 'private' }))
  })
  const client = new AssetQuickReadBridgeClient(fetcher)
  const failure = await client.connect().catch((error: unknown) => error)
  expect(failure).toMatchObject({
    diagnosticCode: 'bridge_incompatible',
    diagnostic: { connectionStage: 'connect_exchange' },
  })
  expect(JSON.stringify(failure)).not.toContain('private')
})

it('bounds the last health request by the remaining connection deadline and never pairs its late response', async () => {
  vi.useFakeTimers()
  let attempts = 0
  const launch = vi.fn()
  const fetcher = vi.fn<typeof fetch>(async (url) => {
    if (!String(url).endsWith('/health')) throw new Error('must not pair or capture')
    if (++attempts <= assetQuickReadBridgeUrls.length) throw new TypeError('not listening')
    return new Promise<Response>((resolve) =>
      setTimeout(() => resolve(new Response(JSON.stringify(health))), 1000),
    )
  })
  const client = new AssetQuickReadBridgeClient(fetcher, launch)
  const pending = client.connect({ launchIfMissing: true, timeoutMs: 1000 })
  const failed = expect(pending).rejects.toThrow('资产快读尚未启动')
  await vi.advanceTimersByTimeAsync(1000)
  await failed
  await vi.advanceTimersByTimeAsync(1000)
  expect(launch).toHaveBeenCalledOnce()
  expect(attempts).toBe(assetQuickReadBridgeUrls.length * 2)
  await expect(client.start('D:\\Synthetic Game', 'account-synthetic')).rejects.toThrow('先连接')
})

it('shares one deadline between service discovery and pairing even if the second request hangs', async () => {
  vi.useFakeTimers()
  const fetcher = vi
    .fn<typeof fetch>()
    .mockImplementationOnce(
      () =>
        new Promise<Response>((resolve) =>
          setTimeout(() => resolve(new Response(JSON.stringify(health))), 200),
        ),
    )
    .mockImplementationOnce(() => new Promise<Response>(() => {}))
  const client = new AssetQuickReadBridgeClient(fetcher)
  const failed = expect(client.connect({ timeoutMs: 900 })).rejects.toMatchObject({
    diagnostic: { connectionStage: 'connect_exchange' },
  })
  await vi.advanceTimersByTimeAsync(900)
  await failed
  expect(fetcher.mock.calls[1]?.[1]?.signal?.aborted).toBe(true)
  await expect(client.start('X:/Game', 'synthetic')).rejects.toThrow('先连接')
  expect(fetcher).toHaveBeenCalledTimes(2)
})

it('does not carry a session across a version change during pairing', async () => {
  const fetcher = transport([{ body: health }, { body: { ...session, version: '1.1.4' } }])
  const client = new AssetQuickReadBridgeClient(fetcher)
  await expect(client.connect()).rejects.toMatchObject({
    diagnostic: { connectionStage: 'connect_exchange' },
  })
  await expect(client.start('X:/Game', 'synthetic')).rejects.toThrow('先连接')
  expect(fetcher).toHaveBeenCalledTimes(2)
})

it('cannot redirect an existing session when an independent probe finds a second port', async () => {
  const fetcher = transport([{ body: health }, { body: session }, { body: health }, { body: job }])
  const client = new AssetQuickReadBridgeClient(fetcher)
  await client.connect()
  fetcher.mockRejectedValueOnce(new TypeError('offline'))
  await client.probe()
  await client.start('X:/Game', 'synthetic')
  expect(fetcher.mock.calls[3]?.[0]).toBe(assetQuickReadBridgeUrls[1] + '/health')
  expect(fetcher.mock.calls[3]?.[1]?.headers).not.toHaveProperty('Authorization')
  expect(String(fetcher.mock.calls[4]?.[0]).startsWith(assetQuickReadBridgeUrl + '/')).toBe(true)
})
