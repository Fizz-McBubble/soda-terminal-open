import { afterEach, describe, expect, it, vi } from 'vitest'
import { createScannerAssistantRuntime } from './runtime'
import { helperFetch, nativeIdentity, readySnapshot } from './runtime.testFixture'

const connectedReadySnapshot = {
  ...readySnapshot,
  connectedVersions: {
    helper: nativeIdentity.version,
    protocol: String(nativeIdentity.protocolVersion),
  },
}

const completed = {
  ...readySnapshot,
  state: 'completed' as const,
  summary: {
    resultFileHandle: 'scanner-r10c-test',
    resultStatus: 'needs_review' as const,
    reliable: 8,
    needsReview: 1,
    unreadable: 0,
    uniqueRecords: 9,
    totalSeconds: 12,
  },
}

function scannerSession(idleExit: boolean, failStreamSetup = false) {
  const fallback = helperFetch()
  const launchProtocol = vi.fn()
  const listener = vi.fn()
  let stream!: ReadableStreamDefaultController<Uint8Array>
  const fetchImpl = vi.fn<typeof fetch>(async (input, init) => {
    const path = new URL(String(input)).pathname
    if (path === '/')
      return Response.json({
        ...nativeIdentity,
        installerVersion: '99.0.0',
        capabilities: idleExit ? ['idle_exit', 'scan_escape'] : [],
      })
    if (path === '/api/events') {
      if (failStreamSetup) throw new TypeError('network')
      return new Response(
        new ReadableStream({
          start: (controller) => {
            stream = controller
          },
        }),
      )
    }
    if (path.startsWith('/api/result/')) return Response.json({ items: [] })
    return fallback(input, init)
  })
  const runtime = createScannerAssistantRuntime({
    fetchImpl,
    launchProtocol,
    reconnectDelayMs: 10,
    deferInitialConnection: true,
  })
  return {
    commands: runtime.commands,
    unsubscribe: runtime.subscribe(listener),
    fetchImpl,
    launchProtocol,
    listener,
    stream: () => stream,
  }
}

describe('scanner connection recovery', () => {
  afterEach(() => vi.restoreAllMocks())

  it('opens the authenticated stream with a browser-compatible fetch receiver', async () => {
    const session = scannerSession(true)
    try {
      await session.commands.retryConnection()
      const { calls, contexts } = session.fetchImpl.mock
      const events = calls.findIndex(([url]) => new URL(String(url)).pathname === '/api/events')
      expect(events).toBeGreaterThanOrEqual(0)
      // A mocked fetch accepts arbitrary receivers. Window.fetch throws before sending.
      expect([undefined, globalThis]).toContain(contexts[events])
      session.stream().enqueue(new TextEncoder().encode(`data: ${JSON.stringify(completed)}\n\n`))
      await vi.waitFor(() => expect(session.listener.mock.lastCall?.[0].state).toBe('completed'))
    } finally {
      session.unsubscribe()
    }
  })

  it.each([
    ['received', 'completed'],
    ['legacy received', 'completed'],
    ['idle', 'unchecked'],
    ['stopped', 'unchecked'],
    ['legacy idle', 'connection_failed'],
    ['scanning', 'connection_failed'],
    ['unread', 'connection_failed'],
    ['other handle', 'connection_failed'],
    ['authentication', 'connection_failed'],
    ['failed stream setup', 'connection_failed'],
  ])('keeps the result and connection states separate on %s', async (scenario, expected) => {
    vi.useFakeTimers()
    const fallback = helperFetch()
    const listener = vi.fn()
    const launchProtocol = vi.fn()
    let stream!: ReadableStreamDefaultController<Uint8Array>
    const fetchImpl = vi.fn<typeof fetch>(async (input, init) => {
      const path = new URL(String(input)).pathname
      if (path === '/')
        return Response.json({
          ...nativeIdentity,
          capabilities: scenario.startsWith('legacy') ? [] : ['idle_exit'],
        })
      if (path === '/api/events') {
        if (scenario === 'failed stream setup') throw new TypeError('network')
        return new Response(
          new ReadableStream({
            start(controller) {
              stream = controller
            },
          }),
        )
      }
      if (path.startsWith('/api/result/')) return Response.json({ items: [] })
      return fallback(input, init)
    })
    const runtime = createScannerAssistantRuntime({
      fetchImpl,
      launchProtocol,
      deferInitialConnection: true,
      reconnectDelayMs: 100,
    })
    const unsubscribe = runtime.subscribe(listener)
    try {
      await runtime.commands.retryConnection()
      await vi.advanceTimersByTimeAsync(0)
      const summary = {
        resultFileHandle: 'scanner-r10c-test',
        resultStatus: 'needs_review',
        reliable: 8,
        needsReview: 1,
        unreadable: 0,
        uniqueRecords: 9,
        totalSeconds: 12,
      }
      if (scenario === 'scanning' || scenario === 'stopped') await runtime.commands.startScan()
      if (scenario === 'stopped') await runtime.commands.safeStop()
      if (expected === 'completed' || scenario === 'unread' || scenario === 'other handle') {
        const completed = { ...readySnapshot, state: 'completed', summary }
        stream.enqueue(new TextEncoder().encode(`data: ${JSON.stringify(completed)}\n\n`))
        await vi.advanceTimersByTimeAsync(0)
        const file = await runtime.commands.requestResultFile()
        if (scenario !== 'unread')
          await runtime.commands.requestResultStaging(
            scenario === 'other handle' ? 'other' : file.resultFileHandle,
          )
      }
      const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(scenario === 'received')
      const requests = fetchImpl.mock.calls.length
      if (scenario === 'authentication') stream.error(new Error('helper_events_failed_401'))
      else if (scenario === 'legacy received') stream.error(new TypeError('network'))
      else if (scenario !== 'failed stream setup') stream.close()
      await vi.advanceTimersByTimeAsync(0)
      const last = listener.mock.calls.at(-1)?.[0]
      expect(last).toMatchObject({
        state: expected,
        readiness: { helperConnected: false, gameFrameReadable: false, accountWriteEnabled: false },
      })
      expect(launchProtocol).not.toHaveBeenCalled()
      if (expected === 'connection_failed') {
        expect(last.error.diagnosticCode).toBe('helper_unavailable')
        return
      }
      if (expected === 'completed') expect(last.summary).toEqual(summary)
      expect(last.error).toBeUndefined()
      hidden.mockReturnValue(false)
      document.dispatchEvent(new Event('visibilitychange'))
      await vi.advanceTimersByTimeAsync(500)
      expect(fetchImpl).toHaveBeenCalledTimes(requests)
      expect(launchProtocol).not.toHaveBeenCalled()
      await runtime.commands.openHelper(true)
      expect(launchProtocol).toHaveBeenCalledOnce()
      expect(listener.mock.calls.at(-1)?.[0].state).toBe('ready')
      const paths = fetchImpl.mock.calls.map(([url]) => new URL(String(url)).pathname)
      expect(paths.filter((path) => path === '/token')).toHaveLength(2)
      expect(paths.filter((path) => path === '/api/start')).toHaveLength(
        scenario === 'stopped' ? 1 : 0,
      )
    } finally {
      unsubscribe()
      vi.useRealTimers()
    }
  })

  it.each(['/', '/token', '/api/retry'])(
    'settles a stalled connection at %s and cancels its transport',
    async (stalledPath) => {
      let stalledSignal: AbortSignal | null = null
      const other = helperFetch()
      const fetchImpl = vi.fn<typeof fetch>((input, init) => {
        const path = new URL(String(input)).pathname
        if (path === stalledPath) {
          stalledSignal = init?.signal ?? null
          return new Promise(() => {})
        }
        return path === '/'
          ? Promise.resolve(new Response(JSON.stringify(nativeIdentity)))
          : other(input, init)
      })
      const runtime = createScannerAssistantRuntime({ fetchImpl, helperRequestTimeoutMs: 25 })
      await expect(runtime.commands.retryConnection()).rejects.toMatchObject({
        name: 'ScannerHelperTimeoutError',
      })
      expect((stalledSignal as AbortSignal | null)?.aborted).toBe(true)
      expect(
        fetchImpl.mock.calls.filter(([url]) => new URL(String(url)).pathname === stalledPath),
      ).toHaveLength(1)
      expect(fetchImpl.mock.calls.some(([url]) => String(url).includes('/api/start'))).toBe(false)
    },
  )

  it('cancels a token renewal during result reading without continuing with a late token', async () => {
    let completeToken!: (value: Response) => void
    let tokenSignal: AbortSignal | null = null
    const fetchImpl = vi.fn<typeof fetch>((input, init) => {
      if (new URL(String(input)).pathname === '/')
        return Promise.resolve(new Response(JSON.stringify(nativeIdentity)))
      tokenSignal = init?.signal ?? null
      return new Promise((resolve) => {
        completeToken = resolve
      })
    })
    const runtime = createScannerAssistantRuntime({ fetchImpl, resultRequestTimeoutMs: 25 })
    await expect(runtime.commands.requestResultFile()).rejects.toMatchObject({
      name: 'ScannerResultTimeoutError',
    })
    expect((tokenSignal as AbortSignal | null)?.aborted).toBe(true)
    completeToken(new Response(JSON.stringify({ token: 'x'.repeat(48) })))
    await new Promise((resolve) => setTimeout(resolve, 0))
    expect(fetchImpl.mock.calls.map(([url]) => new URL(String(url)).pathname)).toEqual([
      '/',
      '/token',
    ])
  })

  it('decodes split CRLF frames and ignores keepalive comments', async () => {
    const other = helperFetch()
    const data = `: keepalive\r\n\r\ndata: ${JSON.stringify(readySnapshot)}\r\n\r\n`
    const fetchImpl = vi.fn<typeof fetch>((input, init) => {
      const path = new URL(String(input)).pathname
      if (path === '/') return Promise.resolve(new Response(JSON.stringify(nativeIdentity)))
      if (path !== '/api/events') return other(input, init)
      return Promise.resolve(
        new Response(
          new ReadableStream({
            start(controller) {
              controller.enqueue(new TextEncoder().encode(data.slice(0, -1)))
              controller.enqueue(new TextEncoder().encode(data.slice(-1)))
            },
          }),
        ),
      )
    })
    const runtime = createScannerAssistantRuntime({ fetchImpl })
    const listener = vi.fn()
    const unsubscribe = runtime.subscribe(listener)
    try {
      await vi.waitFor(() => expect(listener).toHaveBeenCalledWith(connectedReadySnapshot))
      expect(listener).toHaveBeenCalledTimes(1)
    } finally {
      unsubscribe()
    }
  })

  it('reconnects a stream that closed while hidden when the page becomes visible', async () => {
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true)
    let streamCount = 0
    const other = helperFetch()
    const fetchImpl = vi.fn<typeof fetch>((input, init) => {
      const path = new URL(String(input)).pathname
      if (path === '/') return Promise.resolve(new Response(JSON.stringify(nativeIdentity)))
      if (path !== '/api/events') return other(input, init)
      streamCount += 1
      return Promise.resolve(
        new Response(
          new ReadableStream({
            start(controller) {
              if (streamCount === 1) controller.close()
              else
                controller.enqueue(
                  new TextEncoder().encode(`data: ${JSON.stringify(readySnapshot)}\n\n`),
                )
            },
          }),
        ),
      )
    })
    const runtime = createScannerAssistantRuntime({ fetchImpl })
    const listener = vi.fn()
    const unsubscribe = runtime.subscribe(listener)
    try {
      await new Promise((resolve) => setTimeout(resolve, 20))
      expect(streamCount).toBe(1)
      expect(listener).not.toHaveBeenCalled()
      hidden.mockReturnValue(false)
      document.dispatchEvent(new Event('visibilitychange'))
      await vi.waitFor(() => expect(listener).toHaveBeenCalledWith(connectedReadySnapshot))
      expect(streamCount).toBe(2)
    } finally {
      unsubscribe()
    }
  })

  it('publishes command responses even before the status stream produces a frame', async () => {
    const other = helperFetch()
    const fetchImpl = vi.fn<typeof fetch>((input, init) => {
      const path = new URL(String(input)).pathname
      if (path === '/') return Promise.resolve(new Response(JSON.stringify(nativeIdentity)))
      if (path === '/api/events') return Promise.resolve(new Response(new ReadableStream()))
      return other(input, init)
    })
    const runtime = createScannerAssistantRuntime({ fetchImpl, deferInitialConnection: true })
    const listener = vi.fn()
    const unsubscribe = runtime.subscribe(listener)
    try {
      await runtime.commands.retryConnection()
      expect(listener).toHaveBeenLastCalledWith(connectedReadySnapshot)
      await runtime.commands.startScan()
      expect(listener).toHaveBeenLastCalledWith(expect.objectContaining({ state: 'scanning' }))
      await runtime.commands.safeStop()
      expect(listener).toHaveBeenLastCalledWith(connectedReadySnapshot)
    } finally {
      unsubscribe()
    }
  })
  it.each(['headers', 'body'])(
    'reconnects after a status stream stalls in its %s',
    async (stall) => {
      const other = helperFetch()
      let streamCount = 0
      const fetchImpl = vi.fn<typeof fetch>((input, init) => {
        const path = new URL(String(input)).pathname
        if (path === '/') return Promise.resolve(new Response(JSON.stringify(nativeIdentity)))
        if (path !== '/api/events') return other(input, init)
        streamCount += 1
        if (streamCount === 1 && stall === 'headers') return new Promise(() => {})
        return Promise.resolve(
          new Response(
            new ReadableStream({
              start(controller) {
                if (streamCount > 1)
                  controller.enqueue(
                    new TextEncoder().encode(`data: ${JSON.stringify(readySnapshot)}\n\n`),
                  )
              },
            }),
          ),
        )
      })
      const runtime = createScannerAssistantRuntime({
        fetchImpl,
        helperRequestTimeoutMs: 25,
        streamIdleTimeoutMs: 25,
        reconnectDelayMs: 0,
      })
      const listener = vi.fn()
      const unsubscribe = runtime.subscribe(listener)
      try {
        await vi.waitFor(() => expect(listener).toHaveBeenCalledWith(connectedReadySnapshot))
        expect(streamCount).toBeGreaterThanOrEqual(2)
        const initialEventsRequest = fetchImpl.mock.calls.find(([url]) =>
          String(url).endsWith('/api/events'),
        )
        expect(initialEventsRequest?.[1]?.signal?.aborted).toBe(true)
      } finally {
        unsubscribe()
      }
    },
  )

  it('refuses to forward the helper token to an evidence URL outside the helper', async () => {
    const other = helperFetch()
    const fetchImpl = vi.fn<typeof fetch>((input, init) => {
      const path = new URL(String(input)).pathname
      if (path === '/') return Promise.resolve(new Response(JSON.stringify(nativeIdentity)))
      if (path.endsWith('/evidence/item'))
        return Promise.resolve(
          new Response(
            JSON.stringify({
              availability: 'available',
              detailSrc: 'https://invalid.example/image.png',
              cardSrc: '/api/result/handle/card',
              visualDetailHash: 'hash',
            }),
          ),
        )
      return other(input, init)
    })
    const runtime = createScannerAssistantRuntime({ fetchImpl })
    await expect(runtime.commands.requestResultEvidence('handle', 'item')).rejects.toThrow(
      'helper_evidence_origin_invalid',
    )
    expect(
      fetchImpl.mock.calls.every(
        ([url]) => new URL(String(url)).origin === 'http://127.0.0.1:43127',
      ),
    ).toBe(true)
  })
})
