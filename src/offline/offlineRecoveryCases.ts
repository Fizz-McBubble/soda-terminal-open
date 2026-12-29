import { expect, it, vi } from 'vitest'
import { createWorker, current, name, r1, r2, workerAsset } from './serviceWorker.testFixture'

export function registerOfflineRecoveryCases() {
  const request = { method: 'GET', mode: 'navigate', url: 'https://soda.example/' }
  const health = '/_soda/health'
  const live = { status: 'edge_ready', releaseId: current }
  it.each(['damaged', 'incomplete'])(
    'retires a confirmed stale shell across restarts even when its replacement is %s',
    async (failure) => {
      const old = createWorker({ release: r2, tabs: [{ id: 'first' }, { id: 'second' }] })
      await old.dispatch('install')
      await old.dispatch('activate')
      const { entries } = old
      const keep = ['soda-radio-v1', 'downloads', 'accounts', name('other-app')]
      for (const key of keep) await old.cacheApi.open(key)
      old.registration.installing = {}
      old.fetcher.mockClear()
      for (let i = 0; i < 2; i++) {
        old.fetcher.mockResolvedValueOnce(Response.json(live))
        expect(await (await old.asset(health))?.json()).toEqual(live)
      }
      expect(old.fetcher).toHaveBeenCalledTimes(2)
      for (const tab of old.tabs) {
        expect(tab.postMessage.mock.calls).toEqual([
          [{ type: 'soda-offline-release-query' }],
          [{ type: 'soda-offline-release-required', releaseId: current }],
        ])
      }
      expect(entries.has(name(r2))).toBe(false)
      expect([...entries.values()].some((cache) => cache.has(health))).toBe(false)
      old.setOnline(false)
      expect((await old.dispatch('fetch', { request }))?.type).toBe('error')
      await expect(old.asset(workerAsset)).rejects.toThrow('network_unavailable')
      const damaged = failure === 'damaged'
      const broken = createWorker({ entries, [damaged ? 'corrupt' : 'fail']: workerAsset })
      await expect(broken.dispatch('install')).rejects.toThrow(
        damaged ? 'critical_asset_release_mismatch' : 'network_unavailable',
      )
      expect(broken.skipWaiting).not.toHaveBeenCalled()
      expect(entries.has(name(current))).toBe(false)
      // Even restoring a complete cache (e.g. a failed deletion) cannot revive the old worker.
      const restarted = createWorker({ release: r2, entries, old: [r2] })
      restarted.setOnline(false)
      expect((await restarted.dispatch('fetch', { request }))?.type).toBe('error')
      const postMessage = vi.fn()
      await restarted.dispatch('message', {
        data: { type: 'soda-offline-release-check', releaseId: r2 },
        ports: [{ postMessage }],
      })
      expect(postMessage).toHaveBeenCalledWith({ releaseId: r2, ready: false })
      await expect(restarted.dispatch('install')).rejects.toThrow('retired_release')
      const fixed = createWorker({ entries })
      await fixed.dispatch('install')
      await fixed.dispatch('activate')
      fixed.setOnline(false)
      expect(await (await fixed.dispatch('fetch', { request }))?.text()).toBe(
        current + ':/index.html',
      )
      expect(entries.has(name(r2))).toBe(false)
      for (const key of keep) expect(entries.has(key)).toBe(true)
    },
  )

  it('ignores tab claims and untrusted health responses without retiring the current offline page', async () => {
    const worker = createWorker({ release: r2, tabs: [{ id: 'new-page' }] })
    await worker.dispatch('install')
    await worker.dispatch('activate')
    await worker.tag('new-page', current)
    expect(worker.tabs[0].postMessage.mock.calls).toEqual([
      [{ type: 'soda-offline-release-query' }],
    ])
    worker.fetcher.mockClear()
    expect(await worker.asset(health + '?release=' + current)).toBeUndefined()
    expect(
      await worker.dispatch('fetch', {
        request: { ...request, mode: 'cors', url: 'https://other.example' + health },
      }),
    ).toBeUndefined()
    expect(worker.fetcher).not.toHaveBeenCalled()
    for (const response of [
      Response.json(live, { status: 403 }),
      Response.json({ ...live, status: 'error' }),
      Response.json({ ...live, releaseId: 'bad' }),
      new Response(JSON.stringify(live)),
      new Response('invalid', { headers: { 'content-type': 'application/json' } }),
      Response.json({ ...live, releaseId: r2 }),
    ]) {
      worker.fetcher.mockResolvedValueOnce(response)
      await worker.asset(health)
    }
    worker.setOnline(false)
    expect(await (await worker.dispatch('fetch', { request }))?.text()).toBe(r2 + ':/index.html')
    expect(worker.cacheApi.delete).not.toHaveBeenCalled()
  })

  it('serves verified HTML offline without the CDN redirect flag rejected by navigation', async () => {
    const worker = createWorker({ redirectedIndex: true })
    await worker.dispatch('install')
    const cached = await (await worker.cacheApi.open(name(current))).match('/index.html')
    expect(cached?.redirected).toBe(true)
    worker.setOnline(false)
    const response = await worker.dispatch('fetch', {
      clientId: 'new',
      request: { method: 'GET', mode: 'navigate', url: 'https://soda.example/account' },
    })
    expect(response?.redirected).toBe(false)
    expect(response?.status).toBe(200)
    expect(response?.headers.get('content-type')).toBe('text/plain;charset=UTF-8')
    expect(await response?.text()).toBe(`${current}:/index.html`)
  })

  it.each([408, 429, 502, 503])(
    'uses the confirmed same release when navigation returns HTTP %s',
    async (status) => {
      const worker = createWorker()
      await worker.dispatch('install')
      worker.fetcher.mockResolvedValueOnce(new Response('edge temporarily unavailable', { status }))
      const response = await worker.dispatch('fetch', {
        request: { method: 'GET', mode: 'navigate', url: 'https://soda.example/system/scanner' },
      })
      expect(response?.status).toBe(200)
      expect(await response?.text()).toBe(`${current}:/index.html`)
    },
  )

  it.each([2250, 9000])('returns only the live page even after %d ms', async (delay) => {
    vi.useFakeTimers()
    const worker = createWorker({ release: r2 })
    await worker.dispatch('install')
    worker.fetcher.mockClear()
    const navigate = (path: string) =>
      worker.dispatch('fetch', {
        request: { method: 'GET', mode: 'navigate', url: 'https://soda.example' + path },
      })
    worker.fetcher.mockResolvedValueOnce(new Response(current))
    expect(await (await navigate('/'))?.text()).toBe(current)
    await vi.advanceTimersByTimeAsync(1501)
    expect(worker.fetcher).toHaveBeenCalledOnce()
    worker.fetcher.mockImplementationOnce(
      () =>
        new Promise<Response>((resolve) => setTimeout(() => resolve(new Response(current)), delay)),
    )
    const next = navigate('/loadouts/team')
    await vi.advanceTimersByTimeAsync(delay + 1)
    expect(await (await next)?.text()).toBe(current)
    expect(worker.fetcher.mock.calls.map(([, options]) => options?.cache)).toEqual([
      'no-store',
      'no-store',
    ])
    expect(worker.fetcher.mock.calls[1][1]?.signal?.aborted).toBe(false)
    expect(worker.cacheApi.delete).not.toHaveBeenCalled()
  })

  it.each(['invalid', 'unavailable', 'stalled', 'different'])(
    'keeps the HTTP error when the current release is %s',
    async (state) => {
      vi.useFakeTimers()
      const worker = createWorker({ release: r2 })
      await worker.dispatch('install')
      worker.fetcher.mockResolvedValueOnce(new Response('unavailable', { status: 503 }))
      if (state === 'invalid') worker.fetcher.mockResolvedValueOnce(new Response('not json'))
      if (state === 'unavailable') worker.fetcher.mockRejectedValueOnce(new TypeError('offline'))
      if (state === 'stalled')
        worker.fetcher.mockImplementationOnce(() => new Promise<Response>(() => {}))
      if (state === 'different')
        worker.fetcher.mockResolvedValueOnce(
          Response.json({ status: 'edge_ready', releaseId: current }),
        )
      const navigation = worker.dispatch('fetch', {
        request: { method: 'GET', mode: 'navigate', url: 'https://soda.example/' },
      })
      await vi.advanceTimersByTimeAsync(3001)
      const response = await navigation
      expect(response?.status).toBe(503)
      expect(await response?.text()).toBe('unavailable')
      expect(worker.fetcher).toHaveBeenLastCalledWith(
        '/_soda/health',
        expect.objectContaining({ cache: 'no-store', credentials: 'omit', redirect: 'error' }),
      )
      if (state === 'stalled')
        expect(worker.fetcher.mock.calls.at(-1)?.[1]?.signal?.aborted).toBe(true)
    },
  )

  it('never sends an already updated client back to the previous controller document', async () => {
    const worker = createWorker({ release: r2, tabs: [{ id: 'live' }] })
    await worker.dispatch('install')
    const request = { method: 'GET', mode: 'navigate', url: 'https://soda.example/' }
    worker.fetcher.mockResolvedValueOnce(new Response(current))
    const page = await worker.dispatch('fetch', { request, resultingClientId: 'live' })
    expect(await page?.text()).toBe(current)
    await worker.tag('live', current)
    expect(worker.tabs[0].postMessage).not.toHaveBeenCalled()
    worker.fetcher.mockResolvedValueOnce(new Response('busy', { status: 429 }))
    expect((await worker.dispatch('fetch', { request }))?.status).toBe(429)
    worker.setOnline(false)
    expect((await worker.dispatch('fetch', { request }))?.type).toBe('error')
  })

  it('does not equate a network exception with an offline browser', async () => {
    const worker = createWorker({ release: r2 })
    await worker.dispatch('install')
    worker.fetcher
      .mockRejectedValueOnce(new TypeError('network'))
      .mockResolvedValueOnce(Response.json({ status: 'edge_ready', releaseId: current }))
    const page = await worker.dispatch('fetch', {
      request: { method: 'GET', mode: 'navigate', url: 'https://soda.example/' },
    })
    expect(page?.type).toBe('error')
  })

  it('never returns an unconfirmed document if both requests stall', async () => {
    vi.useFakeTimers()
    const worker = createWorker()
    await worker.dispatch('install')
    worker.fetcher.mockClear().mockImplementation(() => new Promise<Response>(() => {}))
    const result = vi.fn()
    const navigation = worker
      .dispatch('fetch', {
        request: { method: 'GET', mode: 'navigate', url: 'https://soda.example/' },
      })
      .then((response) => {
        result()
        return response
      })
    await vi.advanceTimersByTimeAsync(32999)
    expect(result).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(2)
    expect((await navigation)?.type).toBe('error')
    expect(worker.fetcher.mock.calls.map(([, options]) => options?.signal?.aborted)).toEqual([
      true,
      true,
    ])
  })

  it('recovers a stalled navigation after a bounded wait without clearing local data', async () => {
    vi.useFakeTimers()
    const worker = createWorker()
    await worker.dispatch('install')
    worker.fetcher.mockImplementationOnce(() => new Promise<Response>(() => {}))
    let result: Response | undefined
    const navigation = worker
      .dispatch('fetch', {
        request: { method: 'GET', mode: 'navigate', url: 'https://soda.example/assets/account' },
      })
      .then((response) => {
        result = response
      })
    await vi.advanceTimersByTimeAsync(30001)
    // The timeout is virtual; SHA-256 verification still finishes on Node's native crypto queue.
    await navigation
    expect(result?.status).toBe(200)
    expect(await result?.text()).toBe(`${current}:/index.html`)
    expect(worker.cacheApi.delete).not.toHaveBeenCalled()
  })

  it.each(['missing', 'corrupt', 'reload', 'other-route'])(
    'keeps the online navigation alive for %s',
    async (scenario) => {
      vi.useFakeTimers()
      const worker = createWorker()
      await worker.dispatch('install')
      const cache = worker.entries.get(name(current))!
      if (scenario === 'missing') cache.delete('/index.html')
      if (scenario === 'corrupt') cache.set('/index.html', new Response('damaged'))
      worker.fetcher.mockImplementationOnce(
        () =>
          new Promise<Response>((resolve) => setTimeout(() => resolve(new Response('live')), 2500)),
      )
      const navigation = worker.dispatch('fetch', {
        request: {
          method: 'GET',
          mode: 'navigate',
          cache: scenario === 'reload' ? 'reload' : 'default',
          url: 'https://soda.example/' + (scenario === 'other-route' ? 'private' : 'loadouts/team'),
        },
      })
      await vi.advanceTimersByTimeAsync(2501)
      expect(await (await navigation)?.text()).toBe('live')
    },
  )

  it('does not mask denied routes or use a damaged cached page as recovery', async () => {
    const worker = createWorker()
    await worker.dispatch('install')
    const navigate = () =>
      worker.dispatch('fetch', {
        request: {
          method: 'GET',
          mode: 'navigate',
          url: 'https://soda.example/private/continuity.json',
        },
      })
    worker.fetcher.mockResolvedValueOnce(new Response('not found', { status: 404 }))
    expect((await navigate())?.status).toBe(404)
    worker.entries.get(name(current))!.set('/index.html', new Response('damaged page'))
    worker.fetcher.mockResolvedValueOnce(new Response('unavailable', { status: 503 }))
    expect((await navigate())?.status).toBe(503)
  })

  it('survives legacy pruning during install and serves only the activated release', async () => {
    const worker = createWorker({
      old: [r1, r2],
      legacyNames: true,
      tabs: [{ id: 'old' }, { id: 'new' }],
    })
    const legacy = 'soda-public-shell-'
    const fetcher = worker.fetcher.getMockImplementation()!
    let duringInstall = false
    worker.fetcher.mockImplementation(async (request, options) => {
      if (request === '/index.html') {
        duringInstall = worker.entries.has(name(current))
        // A still-active legacy controller can prune every unfinished cache it sees.
        for (const key of await worker.cacheApi.keys()) {
          if (
            key.startsWith(legacy) &&
            !worker.entries.get(key)?.has('/offline-shell-manifest.json')
          )
            await worker.cacheApi.delete(key)
        }
      }
      return fetcher(request, options)
    })
    await worker.dispatch('install')
    expect(duringInstall).toBe(true)
    expect(worker.entries.get(name(current))?.has('/offline-shell-manifest.json')).toBe(true)
    await worker.dispatch('activate')
    await worker.tag('old', r1)
    await worker.tag('new', current)
    worker.setOnline(false)
    expect(await (await worker.asset(workerAsset, 'old'))?.text()).toBe(`${current}:${workerAsset}`)
    expect(await (await worker.asset(workerAsset, 'new'))?.text()).toBe(`${current}:${workerAsset}`)
    worker.tabs.shift()
    await worker.tag('new', current)
    expect([...worker.entries.keys()]).toEqual([name(current)])
  })

  it('retires only identified legacy shells even before the last unknown tab has left', async () => {
    const worker = createWorker({
      old: [r1],
      legacyNames: true,
      legacyOld: true,
      tabs: [{ id: 'unknown' }, { id: 'new' }],
    })
    const legacy = 'soda-public-shell-' + r1
    for (const key of ['soda-radio-v1', 'soda-public-shell-other-app', 'catalog-images'])
      await worker.cacheApi.open(key)
    await worker.dispatch('install')
    await worker.dispatch('activate')
    await worker.tag('new', current)
    expect(worker.entries.has(legacy)).toBe(false)
    worker.tabs.shift()
    await worker.tag('new', current)
    expect(worker.cacheApi.delete.mock.calls).toEqual([[legacy]])
    expect(worker.entries.has(name(current))).toBe(true)
    worker.setOnline(false)
    const page = await worker.dispatch('fetch', {
      request: { method: 'GET', mode: 'navigate', url: 'https://soda.example/system/scanner' },
    })
    expect(await page?.text()).toBe(current + ':/index.html')
  })

  it.each(['installing', 'waiting'] as const)(
    'does not prune the %s successor when an old tab tags itself',
    async (state) => {
      const worker = createWorker({ release: r2, tabs: [{ id: 'old' }] })
      await worker.dispatch('install')
      worker.registration[state] = {}
      const pending = await worker.cacheApi.open(name(current))
      await pending.put('/index.html', new Response('partial'))
      await worker.tag('old', r2)
      expect(worker.entries.has(name(current))).toBe(true)
      expect(worker.cacheApi.delete).not.toHaveBeenCalled()
    },
  )

  it('keeps only the current release and notifies a mismatched tab once at activation', async () => {
    const worker = createWorker({
      old: [r1, r2],
      tabs: [
        { id: 'old', release: r1 },
        { id: 'new', release: current },
      ],
    })
    await worker.dispatch('install')
    await worker.dispatch('activate')
    expect(worker.isClaimed()).toBe(true)
    expect(worker.tabs[0].postMessage).toHaveBeenCalledWith({ type: 'soda-offline-release-query' })
    expect(worker.cacheApi.delete.mock.calls).toEqual([[name(r1)], [name(r2)]])
    await worker.tag('old', r1)
    await worker.tag('old', r1)
    await worker.tag('new', current)
    expect(worker.tabs[0].postMessage.mock.calls).toEqual([
      [{ type: 'soda-offline-release-query' }],
      [{ type: 'soda-offline-release-required', releaseId: current }],
    ])
    expect(worker.tabs[1].postMessage).toHaveBeenCalledOnce()
    expect([...worker.entries.keys()]).toEqual([name(current)])
    worker.setOnline(false)
    expect(await (await worker.asset('/assets/entry-abcd1234.js', 'old'))?.text()).toBe(
      `${current}:/assets/entry-abcd1234.js`,
    )
    worker.tabs.shift()
    await worker.tag('new', current)
    expect([...worker.entries.keys()]).toEqual([name(current)])
  })

  it('never serves a stale mutable entry even to an unknown tab', async () => {
    const worker = createWorker({
      old: [r1, r2],
      tabs: [{ id: 'unknown' }, { id: 'new', release: current }],
    })
    await worker.dispatch('install')
    worker.entries.get(name(r2))!.set('/assets/legacy-entry.js', new Response('old mutable entry'))
    await worker.dispatch('activate')
    await worker.tag('new', current)
    expect([...worker.entries.keys()]).toEqual([name(current)])
    worker.setOnline(false)
    await expect(worker.asset('/assets/legacy-entry.js', 'unknown')).rejects.toThrow(
      'network_unavailable',
    )
    worker.tabs.shift()
    await worker.tag('new', current)
    expect(worker.entries.has(name(r1))).toBe(false)
  })

  it('shares the manifest without enumerating old caches across a burst of uncached route chunks', async () => {
    const worker = createWorker({ old: [r2] })
    await worker.dispatch('install')
    await worker.tag('new', current)
    worker.cacheApi.keys.mockClear()
    const reads = vi.spyOn(worker.entries.get(name(current))!, 'get')
    const files = Array.from({ length: 8 }, (_, i) => `/assets/route-${i}-deadbeef.js`)
    const results = await Promise.all(files.map((file) => worker.asset(file)))
    expect(await Promise.all(results.map((result) => result?.text()))).toEqual(
      files.map((file) => current + ':' + file),
    )
    expect(worker.cacheApi.keys).not.toHaveBeenCalled()
    expect(reads.mock.calls.filter(([key]) => key === '/offline-shell-manifest.json')).toHaveLength(
      1,
    )
  })

  it('serves untagged immutable current hits without searching old releases or tabs', async () => {
    const worker = createWorker({ old: [r1, r2], tabs: [{ id: 'unknown' }] })
    await worker.dispatch('install')
    await worker.dispatch('activate')
    worker.cacheApi.keys.mockClear()
    worker.cacheApi.open.mockClear()
    worker.fetcher.mockClear()
    for (const path of ['/assets/entry-abcd1234.js', workerAsset])
      expect(await (await worker.asset(path, 'unknown'))?.text()).toBe(`${current}:${path}`)
    expect(worker.cacheApi.keys).not.toHaveBeenCalled()
    expect(worker.cacheApi.open).toHaveBeenCalledTimes(2)
    expect(worker.fetcher).not.toHaveBeenCalled()
    // A tag cannot restore the prior release.
    await worker.tag('unknown', r1)
    expect(await (await worker.asset(workerAsset, 'unknown'))?.text()).toBe(
      `${current}:${workerAsset}`,
    )
  })

  it('discards a failed new install without evicting an unconfirmed live controller', async () => {
    const worker = createWorker({ old: [r2], fail: workerAsset })
    await expect(worker.dispatch('install')).rejects.toThrow('network_unavailable')
    expect(worker.fetcher.mock.calls.filter(([path]) => path === workerAsset)).toHaveLength(2)
    expect(worker.entries.has(name(current))).toBe(false)
    expect(worker.entries.has(name(r2))).toBe(true)
    expect(worker.cacheApi.delete).toHaveBeenCalledWith(name(current))
  })

  it('keeps only the activated release after an operator rolls back a deployment', async () => {
    const worker = createWorker({
      release: r2,
      old: [r1, r2, current],
      tabs: [{ id: 'rollback', release: r2 }],
    })
    await worker.dispatch('install')
    await worker.dispatch('activate')
    await worker.tag('rollback', r2)
    expect([...worker.entries.keys()]).toEqual([name(r2)])
    worker.setOnline(false)
    expect(await (await worker.asset('/assets/entry-abcd1234.js', 'rollback'))?.text()).toBe(
      `${r2}:/assets/entry-abcd1234.js`,
    )
  })
}
