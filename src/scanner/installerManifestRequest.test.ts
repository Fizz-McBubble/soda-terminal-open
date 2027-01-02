import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import scanner from '../../public/downloads/scanner-installer-release.v1.json'
import quick from '../assetQuickRead/releaseManifest.json'
import { readAssetQuickReadInstallerRelease } from '../assetQuickRead/installerDownload'
import { readInstallerRelease } from './installerRelease'

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

for (const [tool, read, manifest] of [
  ['scanner', readInstallerRelease, scanner],
  ['quick', readAssetQuickReadInstallerRelease, quick],
] as const) {
  it.each(['headers', 'body', 'timeout', 'gateway'])(
    tool + ' retries the same manifest once after %s trouble',
    async (phase) => {
      const fetcher = vi.fn()
      if (phase === 'headers') fetcher.mockRejectedValueOnce(new TypeError('reset'))
      if (phase === 'body')
        fetcher.mockResolvedValueOnce(
          new Response(
            new ReadableStream({
              start(controller) {
                controller.error(new TypeError('interrupted'))
              },
            }),
          ),
        )
      if (phase === 'timeout') fetcher.mockReturnValueOnce(new Promise(() => {}))
      if (phase === 'gateway') fetcher.mockResolvedValueOnce(new Response(null, { status: 502 }))
      fetcher.mockResolvedValueOnce(Response.json(manifest))
      vi.stubGlobal('fetch', fetcher)
      const loaded = expect(read(new AbortController().signal)).resolves.toMatchObject({
        version: manifest.version,
        sha256: manifest.sha256,
      })
      await vi.advanceTimersByTimeAsync(phase === 'timeout' ? 16_000 : 1000)
      await loaded
      expect(fetcher).toHaveBeenCalledTimes(2)
      expect(fetcher.mock.calls[1][0]).toBe(fetcher.mock.calls[0][0])
      expect(fetcher.mock.calls[1][1]).toMatchObject({
        cache: 'no-store',
        credentials: 'omit',
        mode: 'same-origin',
        redirect: 'error',
      })
      if (phase === 'timeout') expect(fetcher.mock.calls[0][1].signal.aborted).toBe(true)
    },
  )

  it(tool + ' cancels the retry delay and never starts a second transfer', async () => {
    const controller = new AbortController()
    const fetcher = vi.fn().mockRejectedValue(new TypeError('reset'))
    vi.stubGlobal('fetch', fetcher)
    const rejected = expect(read(controller.signal)).rejects.toMatchObject({ name: 'AbortError' })
    await vi.advanceTimersByTimeAsync(10)
    controller.abort()
    await vi.advanceTimersByTimeAsync(60_000)
    await rejected
    expect(fetcher).toHaveBeenCalledOnce()
  })

  it(tool + ' stops after two transport failures', async () => {
    const fetcher = vi.fn().mockRejectedValue(new TypeError('reset'))
    vi.stubGlobal('fetch', fetcher)
    const rejected = expect(read(new AbortController().signal)).rejects.toThrow('reset')
    await vi.advanceTimersByTimeAsync(60_000)
    await rejected
    expect(fetcher).toHaveBeenCalledTimes(2)
  })

  it(
    tool + ' refuses denied, throttled, malformed and mismatched responses without retry',
    async () => {
      for (const response of [
        new Response(null, { status: 403 }),
        new Response(null, { status: 429 }),
        new Response(null, { status: 503, headers: { 'Retry-After': '10' } }),
        new Response('<html>error</html>'),
        Response.json({ ...manifest, sha256: 'invalid' }),
      ]) {
        const fetcher = vi.fn().mockResolvedValue(response)
        vi.stubGlobal('fetch', fetcher)
        const failed = expect(read(new AbortController().signal)).rejects.toThrow()
        await vi.advanceTimersByTimeAsync(1000)
        await failed
        expect(fetcher).toHaveBeenCalledOnce()
      }
    },
  )
}
