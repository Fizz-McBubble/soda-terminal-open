import { createHash } from 'node:crypto'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  createWorker,
  current,
  manifest,
  name,
  r1,
  r2,
  workerAsset,
} from './serviceWorker.testFixture'

afterEach(() => vi.useRealTimers())

describe('public service worker release cache lifecycle', () => {
  it('retries stale HTML once on the same asset and never retries a forbidden response', async () => {
    const worker = createWorker()
    await worker.dispatch('install')
    const cache = worker.entries.get(name(current))!
    cache.delete(workerAsset)
    worker.fetcher
      .mockClear()
      .mockResolvedValueOnce(new Response('<html>', { headers: { 'content-type': 'text/html' } }))
    expect(await (await worker.asset(workerAsset))?.text()).toBe(`${current}:${workerAsset}`)
    expect(worker.fetcher).toHaveBeenCalledTimes(2)
    expect(worker.fetcher.mock.calls[1][1]).toMatchObject({ cache: 'reload' })
    cache.delete(workerAsset)
    worker.fetcher.mockClear().mockResolvedValueOnce(new Response(null, { status: 403 }))
    expect((await worker.asset(workerAsset))?.status).toBe(403)
    expect(worker.fetcher).toHaveBeenCalledOnce()
  })

  it('verifies immutable downloads reused by a new background install', async () => {
    const worker = createWorker()
    await worker.dispatch('install')
    expect(worker.fetcher).toHaveBeenCalledWith(
      workerAsset,
      expect.objectContaining({ cache: 'default', priority: 'low' }),
    )
    expect(worker.fetcher).toHaveBeenCalledWith(
      '/index.html',
      expect.objectContaining({ cache: 'no-store', priority: 'low' }),
    )
    expect(await worker.entries.get(name(current))!.get(workerAsset)!.clone().text()).toBe(
      `${current}:${workerAsset}`,
    )
  })

  it('recovers only verified static modules when a preview server varies by Origin', async () => {
    const worker = createWorker()
    await worker.dispatch('install')
    worker.setOnline(false)
    const cache = worker.entries.get(name(current))!
    const put = (content: string, vary = 'Origin') =>
      cache.set(workerAsset, new Response(content, { headers: { Vary: vary } }))
    const original = `${current}:${workerAsset}`
    put(original)
    expect(await (await worker.asset(workerAsset))?.text()).toBe(original)
    put(original, 'Origin, Cookie')
    await expect(worker.asset(workerAsset)).rejects.toThrow('network_unavailable')
    put('damaged')
    await expect(worker.asset(workerAsset)).rejects.toThrow('network_unavailable')
  })

  it('installs unchanged hashed files from the preceding release without downloading them again', async () => {
    const worker = createWorker({ old: [r2], fail: workerAsset })
    const previous = worker.entries.get(name(r2))!
    const priorManifest = manifest(r2)
    priorManifest.criticalAssetSha256[workerAsset] =
      manifest(current).criticalAssetSha256[workerAsset]
    previous.set('/offline-shell-manifest.json', Response.json(priorManifest))
    previous.set(workerAsset, new Response(`${current}:${workerAsset}`))
    await worker.dispatch('install')
    expect(worker.fetcher.mock.calls.some(([path]) => path === workerAsset)).toBe(false)
    expect(worker.fetcher.mock.calls.some(([path]) => path === '/index.html')).toBe(true)
    expect(worker.skipWaiting).toHaveBeenCalledOnce()
    expect(worker.entries.has(name(r2))).toBe(true)
    worker.setOnline(false)
    expect(await (await worker.asset(workerAsset))?.text()).toBe(`${current}:${workerAsset}`)
  })

  it('uses only verified, unchanged UI media from a prior installation', async () => {
    const worker = createWorker({ old: [r2] })
    const icon = '/assets/soda-brand-icon.png'
    const guide = '/assets/soda-guide-can-hQfKD8da.webp'
    const font = '/assets/inter-latin-5.3.2.woff2'
    const media = [icon, guide, font]
    const digest = (text: string) => createHash('sha256').update(text).digest('hex')
    const release = (id: string) => {
      const before = manifest(id)
      return {
        ...before,
        assets: [...before.assets, ...media],
        criticalAssets: [...before.criticalAssets, ...media],
        criticalAssetSha256: {
          ...before.criticalAssetSha256,
          [icon]: digest(current + ':' + icon),
          [guide]: digest(current + ':' + guide),
          [font]: digest(id + ':' + font),
        },
      }
    }
    worker.fetcher.mockResolvedValueOnce(Response.json(release(current)))
    const prior = worker.entries.get(name(r2))!
    prior.set('/offline-shell-manifest.json', Response.json(release(r2)))
    prior.set(icon, new Response(current + ':' + icon))
    prior.set(guide, new Response('damaged'))
    prior.set(font, new Response(r2 + ':' + font))
    await worker.dispatch('install')
    const requested = worker.fetcher.mock.calls.map(([path]) => path)
    expect(requested).not.toContain(icon)
    expect(requested).toContain(guide)
    expect(requested).toContain(font)
    worker.setOnline(false)
    for (const path of media)
      expect(await (await worker.asset(path))?.text()).toBe(current + ':' + path)
    await worker.tag('older', r2)
    expect(await (await worker.asset(font, 'older'))?.text()).toBe(r2 + ':' + font)
    worker.entries.get(name(current))!.delete(guide)
    await expect(worker.asset(guide)).rejects.toThrow('network_unavailable')
  })

  it('only downloads a deferred fragment on first use and rejects damaged previous bytes', async () => {
    const worker = createWorker({ old: [r2] })
    const fragment = '/assets/worker-team-details-0-deadbeef.js'
    const bytes = `${current}:${fragment}`
    const expected = createHash('sha256').update(bytes).digest('hex')
    worker.fetcher.mockResolvedValueOnce(
      Response.json({
        ...manifest(current),
        assets: [...manifest(current).assets, fragment],
        onDemandAssetSha256: { [fragment]: expected },
      }),
    )
    worker.entries.get(name(r2))!.set(fragment, new Response('damaged'))
    await worker.dispatch('install')
    expect(worker.entries.get(name(current))!.has(fragment)).toBe(false)
    expect(await (await worker.asset(fragment))?.text()).toBe(bytes)
    worker.setOnline(false)
    expect(await (await worker.asset(fragment))?.text()).toBe(bytes)
    expect(
      worker.fetcher.mock.calls.filter(
        ([arg]) => typeof arg !== 'string' && arg.url.endsWith(fragment),
      ),
    ).toHaveLength(1)
  })

  it('keeps a fully warmed unchanged index on update without a network fetch', async () => {
    const worker = createWorker({ old: [r2] })
    const fragment = '/assets/worker-team-evidence-0123abcd.js'
    const extras = {
      assets: [...manifest(current).assets, fragment],
      onDemandAssetSha256: {
        [fragment]: createHash('sha256').update('existing data').digest('hex'),
      },
    }
    const previous = worker.entries.get(name(r2))!
    previous.set('/offline-shell-manifest.json', Response.json({ ...manifest(r2), ...extras }))
    previous.set(fragment, new Response('existing data'))
    worker.fetcher.mockResolvedValueOnce(Response.json({ ...manifest(current), ...extras }))
    await worker.dispatch('install')
    expect(worker.fetcher.mock.calls.some(([path]) => path === fragment)).toBe(false)
    expect(await worker.entries.get(name(current))!.get(fragment)!.clone().text()).toBe(
      'existing data',
    )
  })

  it('carries verified fragments independently across two upgrades, even with a broken sibling', async () => {
    const fragment = (i: number) => '/assets/worker-team-details-' + i + '-abcd1234.js'
    const paths = [0, 1, 2, 3, 4].map(fragment)
    const pins = Object.fromEntries(
      paths.map((p) => [
        p,
        createHash('sha256')
          .update('valid:' + p)
          .digest('hex'),
      ]),
    )
    const withIndex = (id: string) => ({
      ...manifest(id),
      assets: [...manifest(id).assets, ...paths],
      onDemandAssetSha256: pins,
    })
    const first = createWorker({ release: r2, old: [r1] })
    const old = first.entries.get(name(r1))!
    const oldPins = { ...pins, [fragment(1)]: createHash('sha256').update('old').digest('hex') }
    old.set(
      '/offline-shell-manifest.json',
      Response.json({ ...withIndex(r1), onDemandAssetSha256: oldPins }),
    )
    old.set(fragment(0), new Response('corrupt'))
    old.set(fragment(1), new Response('old'))
    // Fragment 2 was never opened. Fragment 3 is valid and was already cached.
    old.set(fragment(3), new Response('valid:' + fragment(3)))
    old.set(fragment(4), new Response('valid:' + fragment(4)))
    first.fetcher.mockResolvedValueOnce(Response.json(withIndex(r2)))
    await first.dispatch('install')
    const carried = first.entries.get(name(r2))!
    expect(paths.filter((p) => carried.has(p))).toEqual([fragment(3), fragment(4)])
    expect(await old.get(fragment(0))!.clone().text()).toBe('corrupt')
    const next = createWorker()
    next.entries.set(name(r2), carried)
    next.fetcher.mockResolvedValueOnce(Response.json(withIndex(current)))
    await next.dispatch('install')
    for (const worker of [first, next]) {
      expect(
        worker.fetcher.mock.calls.some(([p]) => typeof p === 'string' && paths.includes(p)),
      ).toBe(false)
    }
    expect(paths.filter((p) => next.entries.get(name(current))!.has(p))).toEqual([
      fragment(3),
      fragment(4),
    ])
    next.setOnline(false)
    expect(await (await next.asset(fragment(3)))?.text()).toBe('valid:' + fragment(3))
    await expect(next.asset(fragment(1))).rejects.toThrow('network_unavailable')
  })

  it('keeps at most six install requests active and starts the next file while a slow peer is pending', async () => {
    const worker = createWorker()
    const base = manifest(current)
    const paths = Array.from({ length: 9 }, (_, i) => '/assets/mod-' + i + '-abcd1234.js')
    const all = [...base.criticalAssets, ...paths]
    const criticalAssetSha256 = Object.fromEntries(
      all.map((p) => [p, createHash('sha256').update(p).digest('hex')]),
    )
    const pending: Array<() => void> = []
    const seen: string[] = []
    let controlled = true
    let active = 0
    let peak = 0
    worker.fetcher
      .mockResolvedValueOnce(
        Response.json({
          ...base,
          assets: all,
          criticalAssets: all,
          criticalAssetSha256,
        }),
      )
      .mockImplementation(async (p) => {
        if (typeof p !== 'string') throw new Error('unexpected request')
        seen.push(p)
        peak = Math.max(peak, ++active)
        if (controlled) await new Promise<void>((done) => pending.push(done))
        active--
        return new Response(p)
      })
    const installing = worker.dispatch('install')
    try {
      await vi.waitFor(() => expect(seen).toHaveLength(6))
      pending.shift()!()
      await vi.waitFor(() => expect(seen).toHaveLength(7))
      expect(peak).toBe(6)
      expect(worker.skipWaiting).not.toHaveBeenCalled()
    } finally {
      controlled = false
      for (const finish of pending) finish()
      await installing
    }
    expect(seen).toEqual(all)
    expect(worker.skipWaiting).toHaveBeenCalledOnce()
  })

  it('checks prior bytes against the new digest before reusing them and never alters the previous cache', async () => {
    const worker = createWorker({ old: [r2] })
    const previous = worker.entries.get(name(r2))!
    const priorManifest = manifest(r2)
    priorManifest.criticalAssetSha256[workerAsset] =
      manifest(current).criticalAssetSha256[workerAsset]
    previous.set('/offline-shell-manifest.json', Response.json(priorManifest))
    previous.set(workerAsset, new Response('damaged'))
    await worker.dispatch('install')
    expect(worker.fetcher.mock.calls.filter(([path]) => path === workerAsset)).toHaveLength(1)
    expect(await previous.get(workerAsset)?.clone().text()).toBe('damaged')
    expect(await worker.entries.get(name(current))!.get(workerAsset)!.clone().text()).toBe(
      `${current}:${workerAsset}`,
    )
  })

  it.each([408, 429, 500, 502, 503, 'network'] as const)(
    'retries one transient critical download (%s) with the same URL and verified hash',
    async (transient) => {
      const worker = createWorker({ old: [r2], transient })
      await worker.dispatch('install')
      const calls = worker.fetcher.mock.calls.filter(([path]) => path === workerAsset)
      expect(calls).toHaveLength(2)
      expect(await worker.entries.get(name(current))!.get(workerAsset)!.clone().text()).toBe(
        `${current}:${workerAsset}`,
      )
      expect(worker.skipWaiting).toHaveBeenCalledOnce()
      expect(worker.entries.has(name(r2))).toBe(true)
    },
  )

  it.each(['stall', 'body-stall'] as const)(
    'bounds a critical %s before its sole retry',
    async (transient) => {
      vi.useFakeTimers()
      const worker = createWorker({ transient })
      const install = worker.dispatch('install')
      await vi.advanceTimersByTimeAsync(60001)
      await install
      expect(worker.fetcher.mock.calls.filter(([path]) => path === workerAsset)).toHaveLength(2)
      expect(worker.skipWaiting).toHaveBeenCalledOnce()
    },
  )

  it('does not retry a missing critical asset', async () => {
    const worker = createWorker({ old: [r2], transient: 404 })
    await expect(worker.dispatch('install')).rejects.toThrow('critical_asset_unavailable')
    expect(worker.fetcher.mock.calls.filter(([path]) => path === workerAsset)).toHaveLength(1)
    expect(worker.entries.has(name(current))).toBe(false)
    expect(worker.entries.has(name(r2))).toBe(true)
  })

  it.each(['interrupted', 'evicted', 'damaged'])(
    'repairs a %s same-release cache before activating',
    async (state) => {
      const worker = createWorker({ old: [current, r2] })
      const cache = worker.entries.get(name(current))!
      const retained = cache.get('/index.html')
      if (state === 'interrupted') cache.delete('/offline-shell-manifest.json')
      if (state === 'damaged') cache.set(workerAsset, new Response('damaged-worker'))
      else cache.delete(workerAsset)
      await worker.dispatch('install')
      expect(worker.skipWaiting).toHaveBeenCalledOnce()
      expect(cache.get('/index.html')).toBe(retained)
      expect(await cache.get(workerAsset)!.clone().text()).toBe(`${current}:${workerAsset}`)
      expect(cache.has('/offline-shell-manifest.json')).toBe(true)
      expect(worker.cacheApi.delete).not.toHaveBeenCalled()
      expect(worker.fetcher).toHaveBeenCalledWith(
        workerAsset,
        expect.objectContaining({ cache: 'no-store', signal: expect.any(AbortSignal) }),
      )
      expect(worker.fetcher).not.toHaveBeenCalledWith('/index.html', { cache: 'no-store' })
      await worker.tag('new', current)
      worker.setOnline(false)
      expect(await (await worker.asset(workerAsset))!.text()).toBe(`${current}:${workerAsset}`)
    },
  )

  it('never refills an evicted critical asset with bytes from another release', async () => {
    const worker = createWorker()
    await worker.dispatch('install')
    worker.entries.get(name(current))!.delete(workerAsset)
    worker.fetcher.mockResolvedValueOnce(new Response('wrong-release-worker'))
    await expect(worker.asset(workerAsset)).rejects.toThrow('critical_asset_release_mismatch')
    expect(worker.entries.get(name(current))!.has(workerAsset)).toBe(false)
  })

  it.each(['open', 'keys'] as const)(
    'recovers online with checked bytes when Cache Storage %s becomes unavailable',
    async (operation) => {
      const worker = createWorker()
      await worker.dispatch('install')
      // A cached immutable hit no longer needs cache enumeration. Evict these
      // entries to exercise the unavailable-cache network recovery boundary.
      if (operation === 'keys') {
        worker.entries.get(name(current))!.delete(workerAsset)
        worker.entries.get(name(current))!.delete('/assets/entry-abcd1234.js')
      }
      worker.cacheApi[operation].mockRejectedValue(
        new DOMException('Cache disabled', 'SecurityError'),
      )
      worker.fetcher.mockClear()
      expect(await (await worker.asset(workerAsset))!.text()).toBe(`${current}:${workerAsset}`)
      expect(await (await worker.asset('/assets/entry-abcd1234.js'))!.text()).toBe(
        `${current}:/assets/entry-abcd1234.js`,
      )
      expect(
        worker.fetcher.mock.calls.filter(([request]) => request === '/offline-shell-manifest.json'),
      ).toHaveLength(1)
      worker.fetcher.mockResolvedValueOnce(new Response('wrong-release-worker'))
      await expect(worker.asset(workerAsset)).rejects.toThrow('critical_asset_release_mismatch')
    },
  )

  it('refuses a different online release when cache access is unavailable', async () => {
    const worker = createWorker()
    await worker.dispatch('install')
    worker.cacheApi.open.mockRejectedValue(new DOMException('Cache disabled', 'SecurityError'))
    worker.fetcher.mockResolvedValueOnce(Response.json(manifest(r2)))
    await expect(worker.asset(workerAsset)).rejects.toThrow('invalid_public_manifest')
    expect(await (await worker.asset(workerAsset))!.text()).toBe(`${current}:${workerAsset}`)
  })

  it.each(['/index.html', workerAsset, '/assets/entry-abcd1234.js'])(
    'rejects a mixed-release critical asset %s without activating or losing the legacy predecessor',
    async (corrupt) => {
      const worker = createWorker({ old: [r2], legacyOld: true, corrupt })
      await expect(worker.dispatch('install')).rejects.toThrow('critical_asset_release_mismatch')
      expect(worker.fetcher.mock.calls.filter(([path]) => path === corrupt)).toHaveLength(1)
      expect(worker.skipWaiting).not.toHaveBeenCalled()
      expect(worker.entries.has(name(current))).toBe(false)
      expect(await worker.entries.get(name(r2))!.get('/index.html')!.clone().text()).toBe(
        `${r2}:/index.html`,
      )
    },
  )

  it('rejects an unhashed new manifest before touching the release cache', async () => {
    const worker = createWorker({ old: [r2], invalidHash: true })
    await expect(worker.dispatch('install')).rejects.toThrow('invalid_public_manifest')
    expect(worker.skipWaiting).not.toHaveBeenCalled()
    expect(worker.entries.has(name(current))).toBe(false)
    expect(worker.entries.has(name(r2))).toBe(true)
  })

  it('preserves an existing same-release cache when reinstall validation fails', async () => {
    const worker = createWorker({ old: [current, r2], corrupt: workerAsset })
    const cache = worker.entries.get(name(current))!
    cache.set(workerAsset, new Response('mismatched-worker'))
    cache.set('/index.html', new Response('damaged-index'))
    await expect(worker.dispatch('install')).rejects.toThrow('critical_asset_release_mismatch')
    expect(worker.skipWaiting).not.toHaveBeenCalled()
    expect(await cache.get('/index.html')!.clone().text()).toBe('damaged-index')
    expect(await cache.get(workerAsset)!.clone().text()).toBe('mismatched-worker')
    expect(worker.cacheApi.delete).not.toHaveBeenCalled()
  })

  it('installs every execution asset and supports a new calculation after the page goes offline without warming decoration', async () => {
    const worker = createWorker()
    await worker.dispatch('install')
    await worker.dispatch('activate')
    expect(worker.entries.get(name(current))?.has(workerAsset)).toBe(true)
    expect(worker.entries.get(name(current))?.has('/assets/decorative-abcd1234.png')).toBe(false)
    worker.setOnline(false)
    const page = await worker.dispatch('fetch', {
      clientId: 'new',
      request: { method: 'GET', mode: 'navigate', url: 'https://soda.example/account' },
    })
    expect(await page?.text()).toBe(`${current}:/index.html`)
    expect(await (await worker.asset(workerAsset))?.text()).toBe(`${current}:${workerAsset}`)
    expect(await (await worker.asset('/assets/lazy-abcd1234.js'))?.text()).toBe(
      `${current}:/assets/lazy-abcd1234.js`,
    )
    expect(worker.fetcher).not.toHaveBeenCalledWith('/assets/decorative-abcd1234.png')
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

  it('survives legacy pruning during install and serves each tagged tab its own bytes', async () => {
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
    expect(await (await worker.asset(workerAsset, 'old'))?.text()).toBe(`${r1}:${workerAsset}`)
    expect(await (await worker.asset(workerAsset, 'new'))?.text()).toBe(`${current}:${workerAsset}`)
    worker.tabs.shift()
    await worker.tag('new', current)
    expect([...worker.entries.keys()]).toEqual([name(current)])
  })

  it('retires only identified legacy shells when the last unknown tab has left', async () => {
    const worker = createWorker({
      old: [r1], legacyNames: true, legacyOld: true, tabs: [{ id: 'unknown' }, { id: 'new' }],
    })
    const legacy = 'soda-public-shell-' + r1
    for (const key of ['soda-radio-v1', 'soda-public-shell-other-app', 'catalog-images'])
      await worker.cacheApi.open(key)
    await worker.dispatch('install')
    await worker.dispatch('activate')
    await worker.tag('new', current)
    expect(worker.entries.has(legacy)).toBe(true)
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

  it('keeps current, immediate predecessor and an active older tab, then prunes after that tab closes', async () => {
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
    expect(worker.cacheApi.delete).not.toHaveBeenCalled()
    await worker.tag('old', r1)
    await worker.tag('new', current)
    expect([...worker.entries.keys()]).toEqual([name(r1), name(r2), name(current)])
    worker.setOnline(false)
    expect(await (await worker.asset('/assets/entry-abcd1234.js', 'old'))?.text()).toBe(
      `${r1}:/assets/entry-abcd1234.js`,
    )
    worker.tabs.shift()
    await worker.tag('new', current)
    expect([...worker.entries.keys()]).toEqual([name(r2), name(current)])
  })

  it('retains every old cache while any tab has an unknown release, then limits current-page fallback', async () => {
    const worker = createWorker({
      old: [r1, r2],
      tabs: [{ id: 'unknown' }, { id: 'new', release: current }],
    })
    await worker.dispatch('install')
    await worker.dispatch('activate')
    await worker.tag('new', current)
    expect([...worker.entries.keys()]).toEqual([name(r1), name(r2), name(current)])
    worker.setOnline(false)
    // A mutable URL still belongs to the old, not-yet-tagged page.
    worker.entries.get(name(r2))!.set('/assets/legacy-entry.js', new Response('old mutable entry'))
    expect(await (await worker.asset('/assets/legacy-entry.js', 'unknown'))?.text()).toBe(
      'old mutable entry',
    )
    worker.tabs.shift()
    await worker.tag('new', current)
    expect(worker.entries.has(name(r1))).toBe(false)
  })

  it('shares the release lookup and manifest across a burst of uncached route chunks', async () => {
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
    expect(worker.cacheApi.keys).toHaveBeenCalledTimes(1)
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
    // A tagged older page keeps its own release even before any network fetch.
    await worker.tag('unknown', r1)
    expect(await (await worker.asset(workerAsset, 'unknown'))?.text()).toBe(`${r1}:${workerAsset}`)
  })

  it('discards a failed new install and preserves the last complete release for rollback', async () => {
    const worker = createWorker({ old: [r2], fail: workerAsset })
    await expect(worker.dispatch('install')).rejects.toThrow('network_unavailable')
    expect(worker.fetcher.mock.calls.filter(([path]) => path === workerAsset)).toHaveLength(2)
    expect(worker.entries.has(name(current))).toBe(false)
    expect(worker.entries.has(name(r2))).toBe(true)
    expect(worker.cacheApi.delete).toHaveBeenCalledWith(name(current))
  })

  it('retains the newer release as predecessor when a deployment rolls back', async () => {
    const worker = createWorker({
      release: r2,
      old: [r1, r2, current],
      tabs: [{ id: 'rollback', release: r2 }],
    })
    await worker.dispatch('install')
    await worker.dispatch('activate')
    await worker.tag('rollback', r2)
    expect([...worker.entries.keys()]).toEqual([name(r2), name(current)])
    worker.setOnline(false)
    expect(await (await worker.asset('/assets/entry-abcd1234.js', 'rollback'))?.text()).toBe(
      `${r2}:/assets/entry-abcd1234.js`,
    )
  })
})
