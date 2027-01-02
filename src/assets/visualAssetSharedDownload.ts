import { withCatalogLock } from './catalogTraffic'
import { requestAgentPreview } from './agentPreviewTransfer'
import type { VisualAssetCacheRuntime } from './visualAssetBrowserRuntime'
import { fetchOfficialVisualAsset } from './visualAssetCacheLookup'
import {
  takeFetchedResponseBytes,
  throwIfAborted,
  waitForAbortable,
} from './visualAssetCacheRuntimeSupport'
import type { VisualAsset, VisualAssetManifest } from './visualAssetSchemas'

type Download = {
  image: Promise<Response>
  saved: Promise<void>
  start: () => Promise<void> | undefined
  promote: () => void
}
const downloadsByFetcher = new WeakMap<typeof fetch, Map<string, Download>>()

export function automaticVisualAssetCacheName(prefix: string, manifest: VisualAssetManifest) {
  return `${prefix}:automatic:${manifest.packVersion}:${manifest.contentHash.slice(-12)}`
}

let visibleSlot: Promise<void | undefined> = Promise.resolve()

// Previews don't occur in the original pack. Let them share all four transfer
// slots ahead of background downloads without increasing the tab's network limit.
const foreground: Array<() => void> = []
const background: Array<() => void> = []
let available = 4

async function inTransferSlot<T>(visible: boolean, signal: AbortSignal, run: () => Promise<T>) {
  if (available > 0) available--
  else await new Promise<void>((resume) => (visible ? foreground : background).push(resume))
  try {
    throwIfAborted(signal)
    return await run()
  } finally {
    const next = foreground.shift() ?? background.shift()
    if (next) next()
    else available++
  }
}

/** Share the verified response until its write settles, including across the two queues. */
export function downloadVisualAsset(
  asset: VisualAsset & { remoteUrl: string },
  runtime: VisualAssetCacheRuntime,
  cacheName: string,
  save: (response: Response) => Promise<void>,
  signal: AbortSignal,
  visible: boolean | 'preview' = false,
  shouldYield?: () => boolean,
): Download {
  throwIfAborted(signal)
  let pending = downloadsByFetcher.get(runtime.fetcher)
  if (!pending) {
    pending = new Map()
    downloadsByFetcher.set(runtime.fetcher, pending)
  }
  const key = `${cacheName}\n${asset.remoteUrl}\n${asset.contentHash}`
  const existing = pending.get(key)
  if (existing) {
    if (visible) existing.promote()
    else void existing.start()
    return existing
  }

  const fetchVerified = async (preview?: Response) => {
    const requestSignal = visible
      ? AbortSignal.any([signal, AbortSignal.timeout(visible === 'preview' ? 4000 : 15_000)])
      : signal
    const response =
      preview ??
      (await fetchOfficialVisualAsset(asset, runtime, {
        signal: requestSignal,
        priority: visible ? 'high' : 'low',
        shouldYield: () => shouldYield?.() ?? false,
      }))
    const bytes =
      takeFetchedResponseBytes(response) ??
      (await waitForAbortable(response.clone().arrayBuffer(), requestSignal))
    const digest = await waitForAbortable(runtime.digest(bytes), requestSignal)
    if (digest !== asset.contentHash) throw new Error(`${asset.name} 内容哈希不一致`)
    return response
  }
  let alreadyStored = false
  let start!: Download['start']
  const image = new Promise<Response>((resolve, reject) => {
    let started = false
    const cancelQueued = () => {
      started = true
      reject(signal.reason)
    }
    signal.addEventListener('abort', cancelQueued, { once: true })
    start = () => {
      if (started) return
      started = true
      signal.removeEventListener('abort', cancelQueued)
      const run = async () => {
        if (visible === 'preview') {
          const image = await requestAgentPreview(
            asset.remoteUrl,
            runtime.fetcher,
            signal,
            (groupSignal, fetchGroup) => inTransferSlot(true, groupSignal, fetchGroup),
          )
          if (image) return fetchVerified(image)
        }
        return inTransferSlot(Boolean(visible), signal, fetchVerified)
      }
      // A completed write can race a miss from another tab or a queued slot.
      // This lock never takes the pack lock. Keep it through the actual write,
      // while the first caller can already render the verified response.
      return withCatalogLock(
        signal,
        async () => {
          let cached: Response | undefined
          try {
            const cache = await waitForAbortable(runtime.cacheStorage.open(cacheName), signal)
            cached = await waitForAbortable(cache.match(asset.remoteUrl), signal)
            if (cached) {
              const bytes = await waitForAbortable(cached.clone().arrayBuffer(), signal)
              alreadyStored =
                (await waitForAbortable(runtime.digest(bytes), signal)) === asset.contentHash
            }
          } catch {
            // Denied storage must not block a visible image.
            throwIfAborted(signal)
          }
          throwIfAborted(signal)
          resolve(alreadyStored && cached ? cached : await run())
          await saved
        },
        'soda-terminal:image:' + cacheName + ':' + asset.contentHash,
      ).catch(reject)
    }
  })
  const saved = image.then((response) => {
    throwIfAborted(signal)
    if (!alreadyStored) return waitForAbortable(save(response.clone()), signal)
  })
  // A visible consumer joining a queued or throttled image needs the same
  // response immediately, even when automatic requests would otherwise yield.
  const download = {
    image,
    saved,
    start,
    promote: () => {
      shouldYield = undefined
    },
  }
  pending.set(key, download)
  const forget = () => pending.delete(key)
  void saved.then(forget, forget)
  // The three library workers can take queued visible work first. The extra slot
  // stays available while they finish existing downloads or check stored images.
  if (visible === true) visibleSlot = visibleSlot.then(start)
  else void start()
  return download
}
