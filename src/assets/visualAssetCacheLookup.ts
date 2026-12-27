import { catalogRequest, waitForCatalogRetry } from './catalogTraffic'
import type { VisualAsset, VisualAssetManifest } from './visualAssetSchemas'
import type { VisualAssetCacheRuntime, VisualAssetPackState } from './visualAssets'
import { getOfficialVisualAssetDownloadUrl } from './visualAssetDownloadSupport'
import { isCatalogVisualAsset } from './visualAssetCatalogSupport'
import { fetchWithTimeout } from './visualAssetCacheRuntimeSupport'

const visualAssetFetchTimeoutMs = 15_000
export const catalogRequestDeferred = Symbol('catalog-request-deferred')

export async function fetchOfficialVisualAsset(
  asset: VisualAsset & { remoteUrl: string },
  runtime: VisualAssetCacheRuntime,
  options?: { signal?: AbortSignal; priority?: RequestPriority; shouldYield?: () => boolean },
) {
  const url = getOfficialVisualAssetDownloadUrl(asset)
  const origin = new URL(asset.remoteUrl).origin
  let lastError: unknown
  let retriedFailure = false
  for (let attempt = 1; attempt <= 5; attempt += 1) {
    if (options?.signal?.aborted) {
      throw options.signal.reason ?? new DOMException('The operation was aborted', 'AbortError')
    }
    let response: Response | undefined
    try {
      response = await catalogRequest(
        runtime.fetcher,
        options?.signal,
        () => {
          // Recheck at dispatch, including after a rate-limit wait or a retry.
          if (options?.shouldYield?.()) throw catalogRequestDeferred
          return fetchWithTimeout(
            runtime.fetcher,
            url,
            { credentials: 'omit', signal: options?.signal, priority: options?.priority ?? 'auto' },
            visualAssetFetchTimeoutMs,
          )
        },
        attempt,
        origin,
      )
    } catch (error) {
      if (error === catalogRequestDeferred) throw error
      if (options?.signal?.aborted) {
        throw options.signal.reason ?? new DOMException('The operation was aborted', 'AbortError')
      }
      lastError =
        error instanceof DOMException &&
        (error.name === 'AbortError' || error.name === 'TimeoutError')
          ? new Error(`${asset.name} 下载失败（请求超时）`)
          : error
    }
    if (response) {
      const proxyError = response.headers.get('x-soda-asset-error')
      if (!proxyError && response.ok) return response
      const status = proxyError
        ? (response.headers.get('x-soda-upstream-status') ?? '502')
        : response.status
      lastError = new Error(`${asset.name} 下载失败（HTTP ${status}）`)
      if (response.status === 429) continue // catalogRequest coordinates the next probe
      if (
        response.headers.get('x-soda-asset-retry') === 'no' ||
        (!proxyError && response.status < 500)
      )
        throw lastError
    }
    // One shared, staggered retry for a network fault or a transient upstream
    // error. A bad image must not monopolize the serial foreground queue.
    if (retriedFailure || attempt === 5) throw lastError
    retriedFailure = true
    await waitForCatalogRetry(300 + Math.floor(Math.random() * 300), options?.signal)
  }
  throw lastError
}

export function getCacheNamesForAsset(
  asset: Pick<VisualAsset, 'entityType'>,
  state: VisualAssetPackState,
) {
  return [
    state.automaticCache,
    state.activeCaches?.[asset.entityType],
    asset.entityType === 'wengine' ? state.wEngineCache : null,
    state.activeCache,
    state.previousAutomaticCache,
  ].filter((cacheName): cacheName is string => Boolean(cacheName))
}

export async function openActiveVisualAssetCaches(
  state: VisualAssetPackState,
  runtime: VisualAssetCacheRuntime,
) {
  const cacheNames = new Set(
    [
      state.automaticCache,
      state.activeCache,
      state.wEngineCache,
      state.previousAutomaticCache,
      ...Object.values(state.activeCaches ?? {}),
    ].filter((cacheName): cacheName is string => Boolean(cacheName)),
  )
  return new Map(
    await Promise.all(
      [...cacheNames].map(
        async (cacheName) => [cacheName, await runtime.cacheStorage.open(cacheName)] as const,
      ),
    ),
  )
}

export async function findVerifiedCachedAsset(
  asset: VisualAsset & { remoteUrl: string },
  state: VisualAssetPackState,
  runtime: VisualAssetCacheRuntime,
  activeCaches?: ReadonlyMap<string, Cache>,
) {
  const cacheNames = getCacheNamesForAsset(asset, state)
  for (const cacheName of new Set(cacheNames)) {
    const cache = activeCaches?.get(cacheName) ?? (await runtime.cacheStorage.open(cacheName))
    if (typeof cache.match !== 'function') continue
    const response = await cache.match(asset.remoteUrl)
    if (!response) continue
    const actualHash = await runtime.digest(await response.clone().arrayBuffer())
    if (actualHash === asset.contentHash) return response
  }
  return null
}

export function getCacheableVisualAssets(manifest: VisualAssetManifest, scope: 'catalog' | 'all') {
  return manifest.assets
    .filter(isPersonalCacheableVisualAsset)
    .filter((item) => scope === 'all' || isCatalogVisualAsset(item))
}

export function isPersonalCacheableVisualAsset(
  asset: VisualAsset,
): asset is VisualAsset & { remoteUrl: string } {
  return (
    asset.status === 'verified' &&
    asset.cachePolicy === 'explicit-personal-cache' &&
    Boolean(asset.remoteUrl)
  )
}
