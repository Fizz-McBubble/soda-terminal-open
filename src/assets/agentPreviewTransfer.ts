import { catalogRequest } from './catalogTraffic'
import index from './agent-card-previews.json'

export const previewGroupBusy = Symbol('preview-group-busy')
type Fetcher = typeof fetch
type Job = {
  path: string
  done: (value: Response | null) => void
  busy: () => void
  signal: AbortSignal
}
type Schedule = (signal: AbortSignal, run: () => Promise<void>) => Promise<void>
const groups = new WeakMap<Fetcher, { items: Job[]; flush: () => void }>()
const prefix = 'https://fastcdn.hoyoverse.com/content-v2/nap/'

// Coalesce only visible, uncached cards. Keep the original per-image digest,
// decode, cache key and fallback path. Older servers can reject the group.
export function requestAgentPreview(
  url: string,
  fetcher: Fetcher,
  signal: AbortSignal,
  schedule: Schedule,
) {
  if (!url.startsWith(prefix) || !url.endsWith(index.variant)) return null
  const path = url.slice(prefix.length, -index.variant.length)
  return new Promise<Response | null>((done, reject) => {
    let group = groups.get(fetcher)
    if (!group) {
      const items: Job[] = []
      const flush = () => {
        if (groups.get(fetcher)?.items !== items) return
        groups.delete(fetcher)
        const jobs = items.filter((x) => !x.signal.aborted)
        const finish = () => items.forEach((x) => x.done(null))
        if (jobs.length < 2 || jobs.some((x) => x.signal !== jobs[0]!.signal)) return finish()
        void schedule(signal, async () => {
          const params = new URLSearchParams()
          for (const job of jobs) params.append('card', job.path)
          const send = () =>
            fetcher('/official-catalog-cache?' + params, {
              credentials: 'omit',
              priority: 'high',
              signal: AbortSignal.any([signal, AbortSignal.timeout(3500)]),
            })
          let response = await catalogRequest(fetcher, signal, send)
          if (response.status === 429 || response.status === 503) {
            await response.body?.cancel()
            response = await catalogRequest(fetcher, signal, send, 2)
            // A rejected group is not four absent or unsupported thumbnails.
            if (response.status === 429 || response.status === 503) {
              void response.body?.cancel().catch(() => {})
              for (const job of jobs) job.busy()
              return
            }
          }
          if (
            !response.ok ||
            !response.headers.get('content-type')?.startsWith('application/octet-stream')
          ) {
            await response.body?.cancel()
            return
          }
          const bytes = await response.arrayBuffer()
          const header = new DataView(bytes)
          let offset = jobs.length * 4
          const sizes = jobs.map((_, i) => header.getUint32(i * 4))
          if (
            sizes.some((n) => n > 96 * 1024) ||
            offset + sizes.reduce((s, n) => s + n, 0) !== bytes.byteLength
          )
            return
          for (const [i, size] of sizes.entries()) {
            if (size)
              jobs[i]!.done(
                new Response(bytes.slice(offset, offset + size), {
                  headers: { 'content-type': 'image/webp' },
                }),
              )
            offset += size
          }
        }).then(finish, finish)
      }
      group = { items, flush }
      groups.set(fetcher, group)
      setTimeout(flush, 40)
    }
    group.items.push({ path, signal, done, busy: () => reject(previewGroupBusy) })
    if (group.items.length === 4) group.flush()
  })
}
