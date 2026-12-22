import { afterEach, expect, it, vi } from 'vitest'
import { catalogRequest, withCatalogLock } from './catalogTraffic'
import { requestAgentPreview } from './agentPreviewTransfer'
import previews from './agent-card-previews.json'

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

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
