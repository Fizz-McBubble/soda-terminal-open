import { afterEach, expect, it, vi } from 'vitest'
import { createWorker, current, name } from './serviceWorker.testFixture'

const request = {
  method: 'GET',
  mode: 'navigate',
  url: 'https://soda.example/system/scanner?mode=quick',
}
const disconnect = () => new TypeError('connection_reset')
afterEach(() => vi.useRealTimers())

it.each(['unreachable', 'missing-cache', 'corrupt-cache'])(
  'recovers the original live route once after a disconnect and %s',
  async (scenario) => {
    const worker = createWorker()
    await worker.dispatch('install')
    const cache = worker.entries.get(name(current))!
    if (scenario === 'missing-cache') cache.delete('/index.html')
    if (scenario === 'corrupt-cache') cache.set('/index.html', new Response('damaged'))
    worker.fetcher.mockClear().mockRejectedValueOnce(disconnect())
    if (scenario === 'unreachable') worker.fetcher.mockRejectedValueOnce(disconnect())
    const page = await worker.dispatch('fetch', { request })
    expect(await page?.text()).toBe(current + ':/system/scanner')
    expect(worker.fetcher.mock.calls.map(([target]) => target)).toEqual([
      request,
      '/_soda/health',
      request,
    ])
    expect(worker.fetcher.mock.calls[2][1]?.cache).toBe('no-store')
  },
)

it('does not retry after a verified fallback, a denied request, or a cancelled navigation', async () => {
  const worker = createWorker()
  await worker.dispatch('install')
  worker.fetcher.mockClear().mockRejectedValueOnce(disconnect())
  expect(await (await worker.dispatch('fetch', { request }))?.text()).toBe(current + ':/index.html')
  expect(worker.fetcher).toHaveBeenCalledTimes(2)
  worker.fetcher.mockClear().mockResolvedValueOnce(new Response('denied', { status: 403 }))
  expect((await worker.dispatch('fetch', { request }))?.status).toBe(403)
  expect(worker.fetcher).toHaveBeenCalledOnce()
  const controller = new AbortController()
  worker.fetcher.mockClear().mockImplementationOnce(async () => {
    controller.abort()
    throw disconnect()
  })
  const response = await worker.dispatch('fetch', {
    request: { ...request, signal: controller.signal },
  })
  expect(response?.type).toBe('error')
  expect(worker.fetcher).toHaveBeenCalledOnce()
})

it('limits a second disconnect to one retry and never falls back to unconfirmed HTML', async () => {
  const worker = createWorker()
  await worker.dispatch('install')
  worker.fetcher.mockClear().mockRejectedValue(disconnect())
  expect((await worker.dispatch('fetch', { request }))?.type).toBe('error')
  expect(worker.fetcher).toHaveBeenCalledTimes(3)
})

it('keeps a stalled retry within the original navigation deadline', async () => {
  vi.useFakeTimers()
  const worker = createWorker()
  worker.fetcher
    .mockImplementationOnce(
      () => new Promise<Response>((_, reject) => setTimeout(() => reject(disconnect()), 28_000)),
    )
    .mockRejectedValueOnce(disconnect())
    .mockImplementationOnce(() => new Promise<Response>(() => {}))
  const pending = worker.dispatch('fetch', { request })
  await vi.advanceTimersByTimeAsync(29_999)
  expect(worker.fetcher).toHaveBeenCalledTimes(3)
  expect(worker.fetcher.mock.calls[2][1]?.signal?.aborted).toBe(false)
  await vi.advanceTimersByTimeAsync(1)
  expect((await pending)?.type).toBe('error')
  expect(worker.fetcher.mock.calls[2][1]?.signal?.aborted).toBe(true)
  expect(vi.getTimerCount()).toBe(0)
})
