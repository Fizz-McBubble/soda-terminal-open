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
}
const downloadsByFetcher = new WeakMap<typeof fetch, Map<string, Download>>()

export function automaticVisualAssetCacheName(prefix: string, manifest: VisualAssetManifest) {
  return `${prefix}:automatic:${manifest.packVersion}:${manifest.contentHash.slice(-12)}`
}

const VISIBLE_LANES = 3
const visibleLanes: Promise<void | undefined>[] = Array.from({ length: VISIBLE_LANES }, () =>
  Promise.resolve(),
)
let nextVisibleLane = 0
let activeVisibleDownloads = 0
const visibleDrainWaiters = new Set<() => void>()
let lastBackgroundFetchAt = 0
const BACKGROUND_PACING_MS = 220

function notifyVisibleDrained() {
  if (activeVisibleDownloads > 0 || visibleDrainWaiters.size === 0) return
  for (const resolve of visibleDrainWaiters) resolve()
  visibleDrainWaiters.clear()
}

async function waitForBackgroundTurn(signal: AbortSignal, isRealNetwork: boolean) {
  while (activeVisibleDownloads > 0) {
    throwIfAborted(signal)
    const drained = new Promise<void>((resolve) => {
      visibleDrainWaiters.add(resolve)
    })
    await waitForAbortable(drained, signal)
  }
  if (!isRealNetwork) return
  const waitMs = lastBackgroundFetchAt + BACKGROUND_PACING_MS - Date.now()
  if (waitMs > 0) {
    const paced = new Promise<void>((resolve) => {
      setTimeout(resolve, waitMs)
    })
    await waitForAbortable(paced, signal)
  }
  lastBackgroundFetchAt = Date.now()
}

/** Share the verified response until its write settles, including across the two queues. */
export function downloadVisualAsset(
  asset: VisualAsset & { remoteUrl: string },
  runtime: VisualAssetCacheRuntime,
  cacheName: string,
  save: (response: Response) => Promise<void>,
  signal: AbortSignal,
  visible = false,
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
    if (!visible) void existing.start()
    return existing
  }

  const isRealNetwork =
    typeof globalThis.fetch === 'function' && runtime.fetcher === globalThis.fetch
  const fetchVerified = async () => {
    if (visible) {
      activeVisibleDownloads += 1
    } else {
      await waitForBackgroundTurn(signal, isRealNetwork)
    }
    try {
      const requestSignal = visible
        ? AbortSignal.any([signal, AbortSignal.timeout(15_000)])
        : signal
      const response = await fetchOfficialVisualAsset(asset, runtime, { signal: requestSignal })
      const bytes =
        takeFetchedResponseBytes(response) ??
        (await waitForAbortable(response.clone().arrayBuffer(), requestSignal))
      const digest = await waitForAbortable(runtime.digest(bytes), requestSignal)
      if (digest !== asset.contentHash) throw new Error(`${asset.name} 内容哈希不一致`)
      return response
    } finally {
      if (visible) {
        activeVisibleDownloads = Math.max(0, activeVisibleDownloads - 1)
        notifyVisibleDrained()
      }
    }
  }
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
      return fetchVerified().then(resolve, reject)
    }
  })
  const saved = image.then((response) => {
    throwIfAborted(signal)
    return waitForAbortable(save(response.clone()), signal)
  })
  const download = { image, saved, start }
  pending.set(key, download)
  const forget = () => pending.delete(key)
  void saved.then(forget, forget)
  // Visible on-screen cards share 3 parallel high-priority lanes while background library
  // sync yields cleanly whenever visible images are in flight.
  if (visible) {
    const lane = nextVisibleLane++ % VISIBLE_LANES
    visibleLanes[lane] = visibleLanes[lane]!.then(start)
  } else {
    void start()
  }
  return download
}
