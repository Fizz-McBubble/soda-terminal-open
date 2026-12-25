import './visual-entity-image.css'
import { agentCardPreview } from '../assets/agentCardPreview'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useVisualMessage } from '../i18n/visualMessages'
import { type VisualAssetEntityType } from '../assets/visualAssets'
import {
  resolveVisibleSessionVisualSource,
  forgetFailedSessionVisualSource,
  resolveVisualEntityImageAsset,
  sessionVisualSources,
  visualSourceKey,
} from '../assets/visualEntityImageSource'
import type { VisualAssetConsumer, VisualAssetSlotId } from '../assets/visualAssetSlots'

let sharedObserverCtor: typeof IntersectionObserver | null = null
let sharedObserver: IntersectionObserver | null = null
const sharedObserverCallbacks = new Map<Element, () => void>()

function observeNearViewport(element: Element, onVisible: () => void): () => void {
  const Observer = typeof IntersectionObserver === 'undefined' ? null : IntersectionObserver
  if (!Observer) {
    onVisible()
    return () => undefined
  }
  if (!sharedObserver || sharedObserverCtor !== Observer) {
    sharedObserver?.disconnect?.()
    sharedObserverCtor = Observer
    sharedObserverCallbacks.clear()
    sharedObserver = new Observer(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          if (entry.target) {
            const callback = sharedObserverCallbacks.get(entry.target)
            if (!callback) continue
            sharedObserverCallbacks.delete(entry.target)
            sharedObserver?.unobserve?.(entry.target)
            if (sharedObserverCallbacks.size === 0) {
              sharedObserver?.disconnect?.()
              sharedObserver = null
            }
            callback()
          } else {
            const pending = [...sharedObserverCallbacks.values()]
            sharedObserverCallbacks.clear()
            sharedObserver?.disconnect?.()
            sharedObserver = null
            for (const callback of pending) callback()
          }
        }
      },
      { rootMargin: '380px 0px' },
    )
  }
  sharedObserverCallbacks.set(element, onVisible)
  sharedObserver.observe(element)
  return () => {
    if (!sharedObserverCallbacks.delete(element)) return
    sharedObserver?.unobserve?.(element)
    if (sharedObserverCallbacks.size === 0) {
      sharedObserver?.disconnect?.()
      sharedObserver = null
    }
  }
}

export function VisualEntityImage({
  entityType,
  entityId,
  name,
  variant,
  fallbackVariants = [],
  className,
  cacheVersion,
  slotId,
  consumer,
  eager: requestedEager = false,
  compactFallback = false,
}: {
  entityType: VisualAssetEntityType
  entityId: string
  name: string
  variant?: string
  fallbackVariants?: string[]
  className?: string
  cacheVersion?: string | null
  slotId?: VisualAssetSlotId
  consumer?: VisualAssetConsumer
  eager?: boolean
  compactFallback?: boolean
}) {
  const t = useVisualMessage()
  const [runtimeRevision, setRuntimeRevision] = useState(0)
  const { asset, slot, bundledSource } = resolveVisualEntityImageAsset({
    entityType,
    entityId,
    variant,
    fallbackVariants,
    cacheVersion,
    slotId,
    consumer,
  })
  const slotPresentation =
    slot && asset ? (slot.variantPresentation?.[asset.variant] ?? slot) : slot
  const minimumSize = slot
    ? ((consumer ? slot.minimumSizeByConsumer?.[consumer] : undefined) ?? slot.minimumSize)
    : null
  const isCompactFallback =
    compactFallback || Boolean(minimumSize && minimumSize.width <= 64 && minimumSize.height <= 64)
  const [imageElement, setImageElement] = useState<HTMLElement | null>(null)
  const [nearViewport, setNearViewport] = useState(
    () => typeof IntersectionObserver === 'undefined',
  )
  const eager = requestedEager || slotId === 'agent.hero' || (!slotId && variant === 'full_body')
  useEffect(() => {
    if (eager || nearViewport || !imageElement) return
    return observeNearViewport(imageElement, () => setNearViewport(true))
  }, [eager, nearViewport, imageElement])
  const shouldResolve = eager || nearViewport
  const preview = slotId === 'agent.factual-card' && asset ? agentCardPreview(asset) : null
  const assetKey = asset ? visualSourceKey(preview ?? asset) : null
  const retryKey = `${assetKey ?? ''}:${cacheVersion ?? ''}`
  const retries = useRef({ key: retryKey, count: 0 })
  const currentImage = useRef('')
  const retryOnProgress = useRef(false)
  const imageIdentity = `${retryKey}:${runtimeRevision}`
  useLayoutEffect(() => {
    if (retries.current.key !== retryKey) retries.current = { key: retryKey, count: 0 }
    currentImage.current = imageIdentity
  }, [retryKey, imageIdentity])
  const sessionSource = assetKey ? sessionVisualSources.get(assetKey) : null
  const [cachedSource, setCachedSource] = useState<{
    assetKey: string
    retryKey: string
    objectUrl: string | null
    revision: number
  } | null>(null)
  const [failedSource, setFailedSource] = useState<{
    assetKey: string | null
    source: string
    revision: number
    cacheVersion?: string | null
  } | null>(null)
  const source =
    bundledSource ??
    sessionSource ??
    (cachedSource?.retryKey === retryKey && cachedSource?.revision === runtimeRevision
      ? cachedSource.objectUrl
      : null)
  const failed =
    !source ||
    (failedSource?.assetKey === assetKey &&
      failedSource.source === source &&
      failedSource.revision === runtimeRevision &&
      failedSource.cacheVersion === cacheVersion)
  const resolving =
    Boolean(asset) &&
    !source &&
    (cachedSource?.retryKey !== retryKey || cachedSource?.revision !== runtimeRevision)
  const failedCurrentSource =
    Boolean(source) &&
    failedSource?.assetKey === assetKey &&
    failedSource.source === source &&
    failedSource.revision === runtimeRevision &&
    failedSource.cacheVersion === cacheVersion
  const fallbackState = failedCurrentSource
    ? 'error'
    : resolving
      ? 'loading'
      : !asset
        ? 'source-missing'
        : 'cache-missing'

  useLayoutEffect(() => {
    retryOnProgress.current = shouldResolve && failed && !resolving
  }, [shouldResolve, failed, resolving])

  useEffect(() => {
    const refreshAlways = () => setRuntimeRevision((value) => value + 1)
    const refreshIfUnloaded = () => {
      if (retryOnProgress.current) setRuntimeRevision((value) => value + 1)
    }
    window.addEventListener('soda-visual-assets-ready', refreshAlways)
    // Leave queued consumers attached. Progress can rescue a miss without restarting work in flight.
    window.addEventListener('soda-visual-assets-progress', refreshIfUnloaded)
    window.addEventListener('online', refreshIfUnloaded)
    return () => {
      window.removeEventListener('soda-visual-assets-ready', refreshAlways)
      window.removeEventListener('soda-visual-assets-progress', refreshIfUnloaded)
      window.removeEventListener('online', refreshIfUnloaded)
    }
  }, [])

  useEffect(() => {
    let active = true
    if (asset && !bundledSource && shouldResolve) {
      const primary = preview
        ? resolveVisibleSessionVisualSource(preview, () => active, false, asset)
        : resolveVisibleSessionVisualSource(asset, () => active, eager)
      void primary.then(async (cachedUrl) => {
        if (!cachedUrl && preview && active) {
          cachedUrl = await resolveVisibleSessionVisualSource(asset, () => active)
        }
        if (!active) return
        if (assetKey)
          setCachedSource({ assetKey, retryKey, objectUrl: cachedUrl, revision: runtimeRevision })
      })
    }
    return () => {
      active = false
    }
  }, [asset, assetKey, preview, bundledSource, eager, retryKey, runtimeRevision, shouldResolve])

  useEffect(() => {
    // Retry this mounted slot after a transient read, request, or decode failure.
    if (!asset?.remoteUrl || !shouldResolve || resolving || !failed || retries.current.count >= 2)
      return
    const identity = imageIdentity
    const delay = retries.current.count === 0 ? 300 : 1200
    const timer = setTimeout(() => {
      if (currentImage.current !== identity) return
      retries.current.count += 1
      setRuntimeRevision((value) => value + 1)
    }, delay)
    return () => clearTimeout(timer)
  }, [asset?.remoteUrl, shouldResolve, resolving, failed, imageIdentity])

  if (!source || failed) {
    const fallbackLabel =
      fallbackState === 'loading'
        ? t('ui.visual.loading')
        : fallbackState === 'error'
          ? t('ui.visual.error')
          : fallbackState === 'cache-missing'
            ? t('ui.visual.cacheMissing')
            : t('ui.visual.sourceMissing')
    return (
      <span
        ref={setImageElement}
        className={`visual-asset-fallback${isCompactFallback ? ' is-compact' : ''} ${className ?? ''}`}
        data-visual-slot={slot?.slotId}
        data-visual-slot-minimum={
          minimumSize ? `${minimumSize.width}x${minimumSize.height}` : undefined
        }
        data-visual-state={fallbackState}
        role="img"
        aria-busy={fallbackState === 'loading' || undefined}
        aria-label={t('ui.visual.ariaLabel', { name, status: fallbackLabel })}
        title={`${name} · ${fallbackLabel}`}
        style={
          slot
            ? {
                aspectRatio: slot.aspectRatio,
                objectFit: slot.objectFit,
                objectPosition: slot.objectPosition,
              }
            : undefined
        }
      >
        {!isCompactFallback && (
          <span className="visual-asset-fallback__copy">
            <span className="visual-asset-fallback__name">{name}</span>
            <span className="visual-asset-fallback__status">{fallbackLabel}</span>
          </span>
        )}
      </span>
    )
  }

  return (
    <img
      ref={setImageElement}
      decoding="async"
      key={`${assetKey ?? `missing:${entityType}:${entityId}`}:${runtimeRevision}:${cacheVersion ?? ''}`}
      alt={t('ui.visual.alt', { name })}
      className={`visual-entity-image ${className ?? ''}`}
      data-visual-variant={asset?.variant}
      data-visual-slot={slot?.slotId}
      data-visual-state="available"
      data-visual-slot-minimum={
        minimumSize ? `${minimumSize.width}x${minimumSize.height}` : undefined
      }
      loading={eager ? 'eager' : 'lazy'}
      fetchPriority={eager ? 'high' : undefined}
      referrerPolicy="no-referrer"
      src={source}
      style={
        slot
          ? {
              aspectRatio: slot.aspectRatio,
              objectFit: slotPresentation?.objectFit,
              objectPosition: slotPresentation?.objectPosition,
              clipPath: 'inset(0)',
              transform:
                slotPresentation?.contentScale === 1
                  ? undefined
                  : `scale(${slotPresentation?.contentScale})`,
              transformOrigin:
                slotPresentation?.contentScale === 1 ? undefined : slotPresentation?.objectPosition,
            }
          : undefined
      }
      onError={() => {
        if (currentImage.current === imageIdentity) {
          if (assetKey) forgetFailedSessionVisualSource(assetKey, source)
          if (preview && asset) forgetFailedSessionVisualSource(visualSourceKey(asset), source)
          setFailedSource({ assetKey, source, revision: runtimeRevision, cacheVersion })
        }
      }}
    />
  )
}
