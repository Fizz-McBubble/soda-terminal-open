import { afterEach, expect, it, vi } from 'vitest'
import { catalogRequest, withCatalogLock } from './catalogTraffic'
import { requestAgentPreview } from './agentPreviewTransfer'
import previews from './agent-card-previews.json'
import { downloadVisualAsset } from './visualAssetSharedDownload'
import { automaticRuntime, assets } from './visualAssetsCacheIntegrityFixture'
import { synchronizeVisualAssetPack } from './visualAssets'
import display from './visual-assets-display.v1.json'
import { visualAssetManifestSchema } from './visualAssetSchemas'

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

it('rechecks the verified cache across tabs and after a finished write, never reuses stale bytes', async () => {
  const { runtime } = automaticRuntime()
  const asset = assets[0]!
  const cache = await runtime.cacheStorage.open('same-version')
  const save = (r: Response) => cache.put(asset.remoteUrl, r)
  const fetcher = vi.fn(async () => new Response(asset.contentHash))
  const first = { ...runtime, fetcher }
  const second = { ...runtime, fetcher: () => fetcher() }
  const queue = new Map<string, Promise<void>>()
  vi.stubGlobal('navigator', {
    locks: {
      request(name: string, _options: unknown, run: () => Promise<void>) {
        const next = (queue.get(name) ?? Promise.resolve()).then(run)
        queue.set(name, next)
        return next
      },
    },
  })
  const load = (tab: typeof runtime) =>
    downloadVisualAsset(asset, tab, 'same-version', save, new AbortController().signal).saved
  await Promise.all([load(first), load(first), load(second)])
  const simultaneous = fetcher.mock.calls.length
  await load(second)
  const cached = fetcher.mock.calls.length
  await save(new Response('stale'))
  await load(first)
  expect([simultaneous, cached, fetcher.mock.calls.length]).toEqual([1, 1, 2])
})

it('counts cold, warm and unchanged version upgrades with the real public manifest and synthetic payloads', async () => {
  const manifest = visualAssetManifestSchema.parse(display)
  const selected = manifest.assets.filter(
    (a) => a.remoteUrl && a.status === 'verified' && a.cachePolicy === 'explicit-personal-cache',
  )
  const hashes = new Map(selected.map((a) => [a.remoteUrl, a.contentHash]))
  const { runtime } = automaticRuntime()
  const fetcher = vi.fn(
    async (url: RequestInfo | URL) =>
      new Response(hashes.get(new URL(String(url), location.href).searchParams.get('source')!)),
  )
  runtime.fetcher = fetcher
  const run = async (pack = manifest) => {
    fetcher.mockClear()
    const result = await synchronizeVisualAssetPack(pack, runtime)
    expect(result.failed).toBe(0)
    return fetcher.mock.calls.length
  }
  expect(await run()).toBe(hashes.size)
  expect(await run()).toBe(0)
  expect(await run({ ...manifest, packVersion: manifest.packVersion + '-same' })).toBe(0)
  const changed = { ...selected[0]!, contentHash: 'sha256-' + 'e'.repeat(64) }
  hashes.set(changed.remoteUrl, changed.contentHash)
  expect(
    await run({
      ...manifest,
      packVersion: manifest.packVersion + '-next',
      assets: manifest.assets.map((a) => (a === selected[0] ? changed : a)),
    }),
  ).toBe(1)
}, 20000)

it.each([429, 503])(
  'prevents a busy preview group from fanning out after two HTTP %i responses',
  async (status) => {
    vi.useFakeTimers()
    const fetcher = vi.fn(
      async () => new Response(null, { status, headers: { 'retry-after': '1' } }),
    )
    const { runtime } = automaticRuntime()
    runtime.fetcher = fetcher
    const signal = new AbortController().signal
    const jobs = previews.paths.slice(0, 4).map(
      (path) =>
        downloadVisualAsset(
          {
            ...assets[0]!,
            sourceType: 'official',
            remoteUrl: 'https://fastcdn.hoyoverse.com/content-v2/nap/' + path + previews.variant,
          },
          runtime,
          'current',
          async () => {},
          signal,
          'preview',
        ).saved,
    )
    const done = Promise.allSettled(jobs)
    await vi.advanceTimersByTimeAsync(30000)
    expect((await done).every((r) => r.status === 'rejected')).toBe(true)
    expect(fetcher.mock.calls.length).toBe(2)
  },
)

function busy() {
  return new Response(null, { status: 429, headers: { 'retry-after': '1' } })
}

it('pauses new work, sends one probe at a time, and resumes after a successful retry', async () => {
  vi.useFakeTimers()
  const fetcher = vi.fn<typeof fetch>()
  const send = vi
    .fn(async () => new Response('ok'))
    .mockResolvedValueOnce(busy())
    .mockResolvedValueOnce(busy())
  await catalogRequest(fetcher, undefined, send)
  const jobs = [1, 2, 3].map(() => catalogRequest(fetcher, undefined, send))
  await vi.advanceTimersByTimeAsync(999)
  expect(send).toHaveBeenCalledTimes(1)
  await vi.advanceTimersByTimeAsync(1000)
  expect(send).toHaveBeenCalledTimes(2)
  await vi.advanceTimersByTimeAsync(1)
  expect((await Promise.all(jobs)).map((r) => r.status)).toEqual([429, 200, 200])
})

it('cancels a queued call without touching the network or clearing another caller’s cooldown', async () => {
  vi.useFakeTimers()
  const fetcher = vi.fn<typeof fetch>()
  const controller = new AbortController()
  const send = vi.fn(async () => busy())
  await catalogRequest(fetcher, undefined, send)
  const queued = catalogRequest(fetcher, controller.signal, send)
  controller.abort()
  await expect(queued).rejects.toMatchObject({ name: 'AbortError' })
  expect(send).toHaveBeenCalledOnce()
  expect(vi.getTimerCount()).toBe(0)
})

it('retries a throttled preview group together without fanning out to individual downloads', async () => {
  vi.useFakeTimers()
  const bytes = new Uint8Array([0, 0, 0, 1, 0, 0, 0, 1, 64, 65])
  const fetcher = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(busy())
    .mockResolvedValueOnce(
      new Response(bytes, { headers: { 'content-type': 'application/octet-stream' } }),
    )
  const { signal } = new AbortController()
  const images = previews.paths
    .slice(0, 2)
    .map((path) =>
      requestAgentPreview(
        'https://fastcdn.hoyoverse.com/content-v2/nap/' + path + previews.variant,
        fetcher,
        signal,
        (_, run) => run(),
      ),
    )
  await vi.advanceTimersByTimeAsync(1039)
  expect(fetcher).toHaveBeenCalledOnce()
  await vi.advanceTimersByTimeAsync(1)
  expect(await Promise.all((await Promise.all(images)).map((r) => r?.text()))).toEqual(['@', 'A'])
  expect(fetcher).toHaveBeenCalledTimes(2)
  expect(fetcher.mock.calls[1]?.[0]).toEqual(fetcher.mock.calls[0]?.[0])
})

it('only falls back when browser lock access is denied, never after a partial fill', async () => {
  const signal = new AbortController().signal
  const fill = vi.fn(async () => {})
  const denied = new DOMException('blocked', 'SecurityError')
  const request = vi
    .fn()
    .mockRejectedValueOnce(denied)
    .mockImplementationOnce((_name, _opts, run) => run())
  vi.stubGlobal('navigator', { locks: { request } })
  await withCatalogLock(signal, fill)
  expect(fill).toHaveBeenCalledOnce()
  fill.mockRejectedValueOnce(denied)
  await expect(withCatalogLock(signal, fill)).rejects.toBe(denied)
  expect(fill).toHaveBeenCalledTimes(2)
})
