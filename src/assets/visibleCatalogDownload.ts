import {
  createBrowserVisualAssetRuntime,
  visualAssetCachePrefix,
} from './visualAssetBrowserRuntime'
import { isPersonalCacheableVisualAsset } from './visualAssetCacheLookup'
import { throwIfAborted, waitForAbortable } from './visualAssetCacheRuntimeSupport'
import { visualAssetManifest } from './visualAssetManifestView'
import { automaticVisualAssetCacheName, downloadVisualAsset } from './visualAssetSharedDownload'
import type { VisualAsset } from './visualAssetSchemas'

let visibleDownloads: AbortController | null = null

export function enableVisibleCatalogDownloads() {
  if (visibleDownloads) return
  visibleDownloads = new AbortController()
  // The desktop coordinator loads lazily and may start after a visible cache miss.
  if (navigator.onLine !== false) window.dispatchEvent(new Event('soda-visual-downloads-enabled'))
}

/** A verified batch only permits a cache read. A restored connection or a
 * late service start can resume the normal visible-image request. */
export function observeVisibleImageRecovery(
  asset: VisualAsset,
  readInstalled: () => void,
  reconnect: () => void,
) {
  const onProgress = (event: Event) => {
    const hashes = event instanceof CustomEvent ? event.detail : undefined
    if (!(hashes instanceof Set) || hashes.has(asset.contentHash)) readInstalled()
  }
  window.addEventListener('soda-visual-assets-progress', onProgress)
  window.addEventListener('soda-visual-downloads-enabled', reconnect)
  window.addEventListener('online', reconnect)
  return () => {
    window.removeEventListener('soda-visual-assets-progress', onProgress)
    window.removeEventListener('soda-visual-downloads-enabled', reconnect)
    window.removeEventListener('online', reconnect)
  }
}

export function stopVisibleCatalogDownloads() {
  visibleDownloads?.abort()
  visibleDownloads = null
}

export async function loadVisibleCatalogImage(asset: VisualAsset, preview = false) {
  const signal = visibleDownloads?.signal
  if (!signal || navigator.onLine === false || !isPersonalCacheableVisualAsset(asset)) return null

  const runtime = createBrowserVisualAssetRuntime()
  const cacheName = automaticVisualAssetCacheName(visualAssetCachePrefix, visualAssetManifest)
  const save = async (response: Response) => {
    const cache = await waitForAbortable(runtime.cacheStorage.open(cacheName), signal)
    throwIfAborted(signal)
    await waitForAbortable(cache.put(asset.remoteUrl, response), signal)
    throwIfAborted(signal)
    const state = runtime.getState()
    if (state.automaticCache !== cacheName && state.activeCache !== cacheName) {
      runtime.setState({
        ...state,
        automaticCache: cacheName,
        previousAutomaticCache: state.automaticCache ?? state.previousAutomaticCache,
      })
    }
  }
  const download = downloadVisualAsset(
    asset,
    runtime,
    cacheName,
    save,
    signal,
    preview ? 'preview' : true,
  )
  const response = await waitForAbortable(download.image, signal)
  const blob = await waitForAbortable(response.clone().blob(), signal)
  return blob
}
