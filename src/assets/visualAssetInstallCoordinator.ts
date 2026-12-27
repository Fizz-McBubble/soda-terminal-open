import { withCatalogLock } from './catalogTraffic'
import {
  waitForStartupTraffic,
  waitForInstallerTransfers,
  installerTransferPending,
  catalogConcurrency,
} from './catalogStartup'
import {
  synchronizeVisualAssetPack,
  removePersonalVisualAssetCaches,
  isVisualAssetPackCached,
  getVisualAssetPackState,
  officialCatalogEntityTypes,
  visualAssetManifest,
  invalidateVisualAssetPackVerification,
} from './visualAssets'
import { getCacheableVisualAssets } from './visualAssetCacheLookup'
import { throwIfAborted, waitForAbortable } from './visualAssetCacheRuntimeSupport'
import {
  enableVisibleCatalogDownloads,
  stopVisibleCatalogDownloads,
} from './visibleCatalogDownload'

let sharedInstall: Promise<void> | null = null
let sharedRemoval: Promise<void> | null = null
let promoteStartup: (() => void) | undefined
let activeInstallAbortController: AbortController | null = null
let readyStateKey: string | null = null
let sharedProgress = 0
let automaticLoadingSuppressed = false
const offlinePause = new DOMException('网络已断开，联网后继续补齐图片。', 'AbortError')

function waitForCatalogWarmup(signal: AbortSignal): Promise<void> | undefined {
  const needsLoad = typeof document !== 'undefined' && document.readyState !== 'complete'
  const hasIdle = typeof window.requestIdleCallback === 'function'
  if (!needsLoad && !hasIdle) return undefined

  return (async () => {
    if (needsLoad) {
      const loaded = new Promise<void>((resolve) => {
        window.addEventListener('load', () => resolve(), { once: true })
      })
      await waitForAbortable(loaded, signal)
    }
    if (typeof window.requestIdleCallback !== 'function') return
    let handle = 0
    const idle = new Promise<void>((resolve) => {
      handle = window.requestIdleCallback(() => resolve(), { timeout: 2500 })
    })
    await waitForAbortable(idle, signal).finally(() => window.cancelIdleCallback?.(handle))
  })()
}

export type OfficialCatalogInstallStatus = {
  kind: 'idle' | 'loading' | 'ready' | 'partial' | 'error'
  completed: number
  total: number
  failed: number
}
let sharedStatus: OfficialCatalogInstallStatus = {
  kind: 'idle',
  completed: 0,
  total: getCacheableVisualAssets(visualAssetManifest, 'all').length,
  failed: 0,
}
const progressListeners = new Set<(completed: number) => void>()
const statusListeners = new Set<(status: OfficialCatalogInstallStatus) => void>()

export function getOfficialCatalogInstallStatus() {
  return sharedStatus
}
export function subscribeOfficialCatalogInstallStatus(
  listener: (status: OfficialCatalogInstallStatus) => void,
) {
  statusListeners.add(listener)
  return () => {
    statusListeners.delete(listener)
  }
}
function publishStatus(status: OfficialCatalogInstallStatus) {
  sharedStatus = status
  sharedProgress = status.completed
  statusListeners.forEach((listener) => listener(status))
  progressListeners.forEach((listener) => listener(status.completed))
}

function currentCatalogStateKey() {
  const state = getVisualAssetPackState()
  return [
    state.packVersion ?? '',
    state.catalogProfile ?? '',
    state.activeCache ?? '',
    state.automaticCache ?? '',
    state.previousAutomaticCache ?? '',
    ...officialCatalogEntityTypes.map((entityType) => state.activeCaches?.[entityType] ?? ''),
  ].join('|')
}

export function getOfficialCatalogInstallProgress() {
  return sharedProgress
}

export function subscribeOfficialCatalogInstallProgress(listener: (completed: number) => void) {
  progressListeners.add(listener)
  return () => progressListeners.delete(listener)
}

export function cancelOfficialCatalogInstall(): boolean {
  if (activeInstallAbortController) {
    automaticLoadingSuppressed = true
    stopVisibleCatalogDownloads()
    activeInstallAbortController.abort(new DOMException('已取消素材下载', 'AbortError'))
    return true
  }
  return false
}

export async function ensureOfficialCatalogInstalled(
  options: {
    verifyCache?: boolean
    startup?: boolean
    signal?: AbortSignal
    timeoutMs?: number
  } = {},
) {
  if (sharedRemoval) await sharedRemoval
  // An online event can arrive while the previous cache writer is settling.
  if (sharedInstall && activeInstallAbortController?.signal.reason === offlinePause)
    await sharedInstall.catch(() => undefined)
  if (automaticLoadingSuppressed && !options.verifyCache) return
  if (options.verifyCache) automaticLoadingSuppressed = false
  enableVisibleCatalogDownloads()
  if (!options.verifyCache && readyStateKey && readyStateKey === currentCatalogStateKey()) return
  if (sharedInstall) {
    if (options.verifyCache) promoteStartup?.()
    return sharedInstall
  }

  const isBackgroundWarmup = !options.verifyCache
  const priority =
    options.startup && isBackgroundWarmup && options.timeoutMs === undefined
      ? new AbortController()
      : undefined
  if (priority) promoteStartup = () => priority.abort()
  let remainingMs = options.timeoutMs ?? (isBackgroundWarmup ? 120_000 : 60_000)
  const controller = new AbortController()
  activeInstallAbortController = controller
  let deadline: ReturnType<typeof setTimeout> | undefined
  const beginDeadline = () =>
    setTimeout(() => {
      controller.abort(
        new DOMException(
          '素材加载超时，已保留成功图片；请稍后点击“补齐图片”重试。',
          'TimeoutError',
        ),
      )
    }, remainingMs)

  const pauseOffline = () => {
    stopVisibleCatalogDownloads()
    controller.abort(offlinePause)
  }
  window.addEventListener('offline', pauseOffline)
  const onExternalAbort = () => {
    stopVisibleCatalogDownloads()
    controller.abort(options.signal?.reason ?? new DOMException('用户取消素材下载', 'AbortError'))
  }
  if (options.signal) {
    if (options.signal.aborted) {
      onExternalAbort()
    } else {
      options.signal.addEventListener('abort', onExternalAbort, { once: true })
    }
  }

  let deferred = false
  let lastCompleted = 0
  const fill = async () => {
    if (options.verifyCache) invalidateVisualAssetPackVerification()
    if (
      await waitForAbortable(
        isVisualAssetPackCached(visualAssetManifest, undefined, 'all'),
        controller.signal,
      )
    ) {
      throwIfAborted(controller.signal)
      readyStateKey = currentCatalogStateKey()
      publishStatus({
        kind: 'ready',
        completed: sharedStatus.total,
        total: sharedStatus.total,
        failed: 0,
      })
      // A verified retry can repair a mounted image even when the cache pointer is unchanged.
      if (options.verifyCache) window.dispatchEvent(new Event('soda-visual-assets-ready'))
      return
    }
    // Reading a complete local cache is valid even without a connection.
    if (navigator.onLine === false) pauseOffline()
    throwIfAborted(controller.signal)
    let installed = new Set<string>()
    const notifyInstalled = () => {
      if (!installed.size) return
      window.dispatchEvent(new CustomEvent('soda-visual-assets-progress', { detail: installed }))
      installed = new Set()
    }
    const result = await synchronizeVisualAssetPack(
      visualAssetManifest,
      undefined,
      ({ completed, total, failed = 0, asset }) => {
        if (completed >= lastCompleted) publishStatus({ kind: 'loading', completed, total, failed })
        // Failed items report the previous count. Notify only slots whose
        // verified image reached the cache, including the last partial batch.
        if (completed <= lastCompleted) return
        lastCompleted = completed
        installed.add(asset.contentHash)
        if (completed === 1 || completed % 10 === 0) notifyInstalled()
      },
      {
        signal: controller.signal,
        packTimeoutMs: remainingMs,
        ...(priority ? { shouldYield: () => installerTransferPending(priority.signal) } : {}),
        ...(options.startup && isBackgroundWarmup
          ? { backgroundConcurrency: catalogConcurrency() }
          : {}),
      },
    )
    if (options.verifyCache) window.dispatchEvent(new Event('soda-visual-assets-ready'))
    else notifyInstalled()

    if (result.quotaExceeded) {
      readyStateKey = null
      automaticLoadingSuppressed = true
      publishStatus({
        kind: result.installed ? 'partial' : 'error',
        completed: result.installed,
        total: result.total,
        failed: result.failed,
      })
      throw new DOMException(
        `${result.failed} 张图片未能缓存（存储空间不足），已保留成功图片；请清理空间后点击“补齐图片”重试。`,
        'QuotaExceededError',
      )
    }

    if (result.timedOut) {
      readyStateKey = null
      automaticLoadingSuppressed = true
      publishStatus({
        kind: result.installed ? 'partial' : 'error',
        completed: result.installed,
        total: result.total,
        failed: result.failed,
      })
      throw new DOMException(
        `素材加载超时，已保留 ${result.installed} 张成功图片；请稍后点击“补齐图片”重试。`,
        'TimeoutError',
      )
    }

    if (result.cancelled) {
      readyStateKey = null
      if (controller.signal.reason !== offlinePause) automaticLoadingSuppressed = true
      publishStatus({
        kind: result.installed ? 'partial' : 'idle',
        completed: result.installed,
        total: result.total,
        failed: result.failed,
      })
      if (controller.signal.reason === offlinePause) throw offlinePause
      throw new DOMException(
        `已取消素材下载，已保留 ${result.installed} 张成功图片；可随时继续下载。`,
        'AbortError',
      )
    }

    if (result.deferred) {
      deferred = true
      return
    }
    if (result.failed) {
      readyStateKey = null
      publishStatus({
        kind: result.installed ? 'partial' : 'error',
        completed: result.installed,
        total: result.total,
        failed: result.failed,
      })
      throw new Error(`${result.failed} 张图片未加载，已保留成功缓存；可以继续使用并稍后补齐。`)
    }
    readyStateKey = currentCatalogStateKey()
    publishStatus({ kind: 'ready', completed: result.total, total: result.total, failed: 0 })
  }

  sharedInstall = (async () => {
    throwIfAborted(controller.signal)
    if (priority && navigator.onLine !== false) {
      // Keep visible images live. Do not hold the cross-tab writer lock or spend
      // the pack's network deadline while the app and offline shell are starting.
      await waitForStartupTraffic(controller.signal, priority.signal)
      await waitForInstallerTransfers(controller.signal, priority.signal)
      throwIfAborted(controller.signal)
    }
    let started = performance.now()
    deadline = beginDeadline()
    publishStatus({ kind: 'loading', completed: 0, total: sharedStatus.total, failed: 0 })
    if (isBackgroundWarmup && options.timeoutMs === undefined) {
      const idle = waitForCatalogWarmup(controller.signal)
      if (idle) await idle
    }
    while (true) {
      deferred = false
      await withCatalogLock(controller.signal, fill)
      if (!deferred || !priority) return
      // Finish in-flight writes and release the cross-tab lock before waiting.
      // Recheck the cache after resuming: a visible image or another tab may
      // have filled it. Waiting for an installer consumes no download budget.
      clearTimeout(deadline)
      remainingMs = Math.max(0, remainingMs - (performance.now() - started))
      await waitForInstallerTransfers(controller.signal, priority.signal)
      throwIfAborted(controller.signal)
      started = performance.now()
      deadline = beginDeadline()
    }
  })()
    .catch((error: unknown) => {
      if (controller.signal.aborted) {
        if (controller.signal.reason !== offlinePause) automaticLoadingSuppressed = true
        readyStateKey = null
        invalidateVisualAssetPackVerification()
      }
      if (sharedStatus.kind === 'loading') {
        if (error instanceof DOMException && error.name === 'AbortError') {
          publishStatus({
            ...sharedStatus,
            kind: sharedStatus.completed > 0 ? 'partial' : 'idle',
          })
        } else {
          publishStatus({ ...sharedStatus, kind: 'error' })
        }
      }
      if (controller.signal.reason === offlinePause && !options.verifyCache) return
      throw error
    })
    .finally(() => {
      window.removeEventListener('offline', pauseOffline)
      promoteStartup = undefined
      clearTimeout(deadline)
      if (options.signal) options.signal.removeEventListener('abort', onExternalAbort)
      activeInstallAbortController = null
      sharedInstall = null
    })
  return sharedInstall
}

export async function removeOfficialCatalogImages() {
  if (sharedInstall) throw new Error('图片正在下载，请完成后再删除。')
  if (sharedRemoval) return sharedRemoval
  // A failed removal can still have deleted part of the cache. Its previous
  // verification must not survive, and deletion must not trigger auto-download.
  readyStateKey = null
  automaticLoadingSuppressed = true
  stopVisibleCatalogDownloads()
  invalidateVisualAssetPackVerification()
  sharedRemoval = removePersonalVisualAssetCaches()
    .then(() => undefined)
    .finally(() => {
      publishStatus({ kind: 'idle', completed: 0, total: sharedStatus.total, failed: 0 })
      sharedRemoval = null
      window.dispatchEvent(new Event('soda-visual-assets-ready'))
    })
  return sharedRemoval
}
