import { registerOfflineRecoveryCases } from './offlineRecoveryCases'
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
  it('reports only a complete matching install with an intact cached entry to an old tab', async () => {
    const worker = createWorker()
    const postMessage = vi.fn()
    const ask = (releaseId: string) =>
      worker.dispatch('message', {
        data: { type: 'soda-offline-release-check', releaseId },
        ports: [{ postMessage }],
      })
    await worker.dispatch('install')
    await worker.dispatch('activate')
    await ask(r1)
    expect(postMessage).toHaveBeenLastCalledWith({ releaseId: current, ready: false })
    await ask(current)
    expect(postMessage).toHaveBeenLastCalledWith({ releaseId: current, ready: true })
    worker.entries.get(name(current))!.delete('/index.html')
    await ask(current)
    expect(postMessage).toHaveBeenLastCalledWith({ releaseId: current, ready: false })
  })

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
    expect(await (await worker.asset(font, 'older'))?.text()).toBe(current + ':' + font)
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
      ).toHaveLength(operation === 'keys' ? 0 : 1)
      worker.entries.get(name(current))!.delete(workerAsset)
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
    'rejects a mixed-release critical asset %s without activation or unconfirmed legacy eviction',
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

  registerOfflineRecoveryCases()
})
