import { getVisualAsset, resolveCachedVisualAsset, type VisualAsset } from './visualAssets'
import { previewGroupBusy } from './agentPreviewTransfer'
import { prioritizeVisualAsset } from './visualAssetDownloadOrder'
import { loadVisibleCatalogImage } from './visibleCatalogDownload'
import { resolveVisualAssetSlot, type VisualAssetSlotSpec } from './visualAssetSlots'
import {
  createLatestVisualSelection as createLatestSelection,
  type VisualEntityImageRequest,
} from './visualSelectionQueue'

export type { VisualEntityImageRequest }

// A catalog image can appear in dozens of candidate slots at once. Cache its
// verified blob URL for the browser session so one card unmounting cannot
// revoke the URL another visible card is still painting.
export const sessionVisualSources = new Map<string, string>()
const pendingVisualSources = new Map<string, Promise<string | null>>()
type ImageConsumer = () => boolean
const pendingVisibleSources = new Map<
  string,
  {
    consumers: ImageConsumer[]
    resolution: Promise<string | null>
  }
>()

// A queued badge or export may depend on the serial full-image lane. Keep
// previews moving independently. Both lanes share four network slots downstream.
function imageLane(available = 4) {
  const waiting: { key: string; resume: () => void }[] = []
  return { waiting, available }
}
const originals = imageLane()
// A transfer contains at most four verified thumbnails.
const cards = imageLane(32)

// A failed consumer must be able to read a fresh blob without revoking a URL
// that another mounted consumer is still displaying.
const retiredVisualSources = new Set<string>()
let sourceGeneration = 0

/** Cache replacement/removal invalidates both decoded URLs and in-flight reads. */
export function invalidateSessionVisualSources() {
  sourceGeneration += 1
  pendingVisualSources.clear()
  pendingVisibleSources.clear()
  for (const source of sessionVisualSources.values()) URL.revokeObjectURL(source)
  for (const source of retiredVisualSources) URL.revokeObjectURL(source)
  retiredVisualSources.clear()
  sessionVisualSources.clear()
}

export function forgetFailedSessionVisualSource(assetKey: string, source: string) {
  if (sessionVisualSources.get(assetKey) !== source) return
  sessionVisualSources.delete(assetKey)
  retiredVisualSources.add(source)
}

if (typeof window !== 'undefined') {
  window.addEventListener('soda-visual-assets-ready', invalidateSessionVisualSources)
}
if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    window.removeEventListener('soda-visual-assets-ready', invalidateSessionVisualSources)
    invalidateSessionVisualSources()
  })
}

export function visualSourceKey(asset: VisualAsset) {
  return `${asset.remoteUrl ?? ''}:${asset.contentHash}`
}

async function decodeVisualSource(source: string) {
  if (typeof Image === 'undefined') return source
  const image = new Image()
  image.src = source
  if (typeof image.decode !== 'function') return source
  await image.decode()
  return source
}

export async function resolveSessionVisualSource(asset: VisualAsset, promote = true) {
  if (!asset.remoteUrl) return null
  const key = visualSourceKey(asset)
  const existing = sessionVisualSources.get(key)
  if (existing) return existing
  if (promote) prioritizeVisualAsset(asset.remoteUrl)
  const pending = pendingVisualSources.get(key)
  if (pending) return pending

  const generation = sourceGeneration
  let allocatedUrl: string | null = null
  const resolution = resolveCachedVisualAsset(asset, decodeVisualSource)
    .then(async (objectUrl) => {
      if (!objectUrl) return null
      allocatedUrl = objectUrl
      if (generation !== sourceGeneration) {
        URL.revokeObjectURL(objectUrl)
        return null
      }
      sessionVisualSources.set(key, objectUrl)
      return objectUrl
    })
    .catch(() => {
      if (allocatedUrl) URL.revokeObjectURL(allocatedUrl)
      return null
    })
  pendingVisualSources.set(key, resolution)
  try {
    return await resolution
  } finally {
    if (pendingVisualSources.get(key) === resolution) pendingVisualSources.delete(key)
  }
}

/** A mounted slot can display verified bytes while the shared cache write completes. */
export async function resolveVisibleSessionVisualSource(
  asset: VisualAsset,
  isActive: ImageConsumer,
  foreground = false,
  cardOriginal?: VisualAsset,
) {
  const generation = sourceGeneration
  const cached = await resolveSessionVisualSource(asset, false)
  if (cached || generation !== sourceGeneration || !isActive()) return cached

  if (cardOriginal) {
    // Use an existing offline pack even if this preview wasn't present in that version.
    const full = await resolveSessionVisualSource(cardOriginal, false)
    if (full || generation !== sourceGeneration || !isActive()) return full
  }
  const key = visualSourceKey(asset)
  const existing = sessionVisualSources.get(key)
  if (existing) return existing
  const lane = cardOriginal ? cards : originals
  const waitingForImage = lane.waiting
  const pending = pendingVisibleSources.get(key)
  if (pending) {
    pending.consumers.push(isActive)
    if (foreground) {
      const i = waitingForImage.findIndex((job) => job.key === key)
      if (i > 0) waitingForImage.unshift(...waitingForImage.splice(i, 1))
    }
    return pending.resolution
  }

  const consumers = [isActive]
  const resolution = (async () => {
    let source: string | null = null
    const queued = lane.available === 0
    if (queued)
      await new Promise<void>((resume) => {
        if (foreground) waitingForImage.unshift({ key, resume })
        else waitingForImage.push({ key, resume })
      })
    else lane.available--
    try {
      if (generation !== sourceGeneration || !consumers.some((active) => active())) return null
      if (queued) {
        // The background pack may have verified this entry while we waited.
        const installed = await resolveSessionVisualSource(asset, false)
        if (installed || generation !== sourceGeneration || !consumers.some((active) => active()))
          return installed
      }
      if (asset.remoteUrl && !cardOriginal) prioritizeVisualAsset(asset.remoteUrl)
      const blob = await loadVisibleCatalogImage(asset, Boolean(cardOriginal))
      if (!blob || generation !== sourceGeneration) return null
      source = URL.createObjectURL(blob)
      await decodeVisualSource(source)
      const shared = sessionVisualSources.get(key)
      if (generation !== sourceGeneration || shared) {
        URL.revokeObjectURL(source)
        return generation === sourceGeneration ? (shared ?? null) : null
      }
      sessionVisualSources.set(key, source)
      return source
    } catch (error) {
      if (source) URL.revokeObjectURL(source)
      if (cardOriginal && error === previewGroupBusy) throw error
      return null
    } finally {
      const next = waitingForImage.shift()
      if (next) next.resume()
      else lane.available++
    }
  })()
  pendingVisibleSources.set(key, { consumers, resolution })
  try {
    return await resolution
  } finally {
    if (pendingVisibleSources.get(key)?.resolution === resolution) pendingVisibleSources.delete(key)
  }
}

export function resolveVisualEntityImageAsset({
  entityType,
  entityId,
  variant,
  fallbackVariants = [],
  slotId,
  consumer,
}: VisualEntityImageRequest): {
  asset: VisualAsset | null
  slot: VisualAssetSlotSpec | null
  bundledSource: string | null
} {
  if ((slotId && !consumer) || (!slotId && consumer)) {
    throw new Error('visual_asset_slot_requires_slot_and_consumer')
  }
  const slot = slotId && consumer ? resolveVisualAssetSlot(slotId, consumer) : null
  if (slot && slot.entityType !== entityType) {
    throw new Error(`visual_asset_slot_entity_mismatch:${slot.slotId}:${entityType}`)
  }
  const requestedVariant = slot?.variant ?? variant
  const requestedFallbackVariants = slot?.fallbackVariants ?? fallbackVariants
  const asset =
    getVisualAsset(entityType, entityId, requestedVariant) ??
    requestedFallbackVariants
      .map((fallbackVariant) => getVisualAsset(entityType, entityId, fallbackVariant))
      .find(Boolean) ??
    null
  // Every consumer shares the verified catalog cache; historical audit images
  // must not silently replace a catalog asset or enter the public bundle.
  return {
    asset,
    slot,
    bundledSource: null,
  }
}

/**
 * Resolve an image before its consumer is shown. This deliberately uses the
 * same session/pending maps as VisualEntityImage, so a detail panel mounting
 * after a click reuses the already verified object URL instead of opening a
 * second cache/blob/decode chain.
 */
export function preloadVisualEntityImage(request: VisualEntityImageRequest) {
  const { asset, bundledSource } = resolveVisualEntityImageAsset(request)
  if (!asset) return Promise.resolve(null)
  if (bundledSource) return Promise.resolve(bundledSource)
  return resolveSessionVisualSource(asset)
}

export function preloadVisualEntityImages(requests: readonly VisualEntityImageRequest[]) {
  return Promise.all(requests.map((request) => preloadVisualEntityImage(request)))
}

/** Latest-intent-wins selection shared with the public build. */
export function createLatestVisualSelection(
  preload: (request: VisualEntityImageRequest) => Promise<string | null> = preloadVisualEntityImage,
) {
  return createLatestSelection(preload)
}
