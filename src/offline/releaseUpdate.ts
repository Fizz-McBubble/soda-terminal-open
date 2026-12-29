import { registerReleaseWorker } from './browserRelease'

const checkInterval = 10 * 60_000
const foregroundCooldown = 60_000
const reloadKey = 'soda-release-reload-v1'
const releasePattern = /^[a-zA-Z0-9._-]{8,80}$/

export type ReadyRelease = { releaseId: string; worker: ServiceWorker }

export async function onlineRelease(): Promise<string | undefined> {
  const response = await fetch('/_soda/health', {
    credentials: 'omit',
    cache: 'no-store',
    redirect: 'error',
    signal: AbortSignal.timeout(6000),
  })
  if (
    response.status !== 200 ||
    response.redirected ||
    response.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase() !== 'application/json'
  )
    return
  const value = await response.json()
  if (
    value?.status === 'edge_ready' &&
    typeof value.releaseId === 'string' &&
    releasePattern.test(value.releaseId)
  )
    return value.releaseId
}

function checkController(worker: ServiceWorker, releaseId: string) {
  return new Promise<{ releaseId: string; ready: boolean } | undefined>((resolve) => {
    const { port1, port2 } = new MessageChannel()
    function finish(result?: { releaseId: string; ready: boolean }) {
      clearTimeout(timer)
      port1.close()
      resolve(result)
    }
    const timer = setTimeout(finish, 8000)
    port1.onmessage = ({ data }) => finish(data)
    try {
      worker.postMessage({ type: 'soda-offline-release-check', releaseId }, [port2])
    } catch {
      finish()
    }
  })
}

export function reserveReload(releaseId: string) {
  try {
    if (sessionStorage.getItem(reloadKey) === releaseId) return false
    sessionStorage.setItem(reloadKey, releaseId)
    return sessionStorage.getItem(reloadKey) === releaseId
  } catch {
    // Refuse an automatic navigation without a per-tab loop guard.
    return false
  }
}

// registration.update() may have installed B at A's original script URL.
// The marker only identifies an attempted navigation. Require the new entry
// and the running worker to independently confirm B before skipping registration.
export async function confirmReload(worker: ServiceWorker, pageRelease: string) {
  try {
    if (sessionStorage.getItem(reloadKey) !== pageRelease) return false
    const reply = await checkController(worker, pageRelease)
    if (reply?.releaseId !== pageRelease || reply.ready !== true || worker.state !== 'activated')
      return false
    sessionStorage.removeItem(reloadKey)
    return true
  } catch {
    return false
  }
}

export type ReleaseUpdate = ReadyRelease | { releaseId: string; phase: 'installing' | 'failed' }
export const retryReleaseEvent = 'soda-retry-release'

export function watchReleaseUpdates(
  pageRelease: string,
  onChange: (candidate: ReleaseUpdate) => void,
  service = navigator.serviceWorker,
) {
  if (!service || !releasePattern.test(pageRelease)) return
  let stopped = false
  let running = false
  let pending = false
  let lastCheck = 0
  let required: string | undefined
  let activating: ServiceWorker | null = null
  let installing: ServiceWorker | null = null
  let deadline: ReturnType<typeof setTimeout> | undefined
  const visible = () => !stopped && document.visibilityState === 'visible' && navigator.onLine

  function detachInstall() {
    clearTimeout(deadline)
    installing?.removeEventListener('statechange', installationChanged)
    installing = null
  }
  function failed() {
    detachInstall()
    if (!stopped && required) onChange({ releaseId: required, phase: 'failed' })
  }
  function requireUpdate(id: string) {
    required = id
    onChange({ releaseId: id, phase: 'installing' })
    clearTimeout(deadline)
    deadline = setTimeout(failed, 90_000)
  }
  function installationChanged() {
    if (installing?.state === 'redundant') failed()
    // Only a verified reply from the new controller can enable the update.
  }

  async function check() {
    if (!visible()) return
    if (running) {
      pending = true
      return
    }
    const worker = service.controller
    if (worker && worker.state !== 'activated') return
    running = true
    lastCheck = Date.now()
    try {
      const target = await onlineRelease()
      if (stopped || worker !== service.controller) return
      // A network failure cannot revoke a mandatory update.
      if (!target || target === pageRelease) return failed()
      requireUpdate(target)
      const result = worker && (await checkController(worker, target))
      if (stopped || worker !== service.controller) return
      if (worker && result?.releaseId === target && result.ready === true) {
        detachInstall()
        onChange({ releaseId: target, worker })
        return
      }
      // A slow or failed first install can leave an open page without a
      // controller. Retire that page too, then require the normal audited install.
      const registration = worker
        ? await service.getRegistration()
        : await registerReleaseWorker(service, target)
      if (stopped || worker !== service.controller) return
      if (!registration || (worker && registration.active !== worker)) return failed()
      if (worker && !registration.installing && !registration.waiting) await registration.update()
      if (stopped || worker !== service.controller) return
      if (registration.waiting) return
      if (!registration.installing) return failed()
      installing?.removeEventListener('statechange', installationChanged)
      installing = registration.installing
      installing.addEventListener('statechange', installationChanged)
      installationChanged()
    } catch {
      failed()
    } finally {
      running = false
      if (pending) {
        pending = false
        void check()
      }
    }
  }

  function requiredByController(event: MessageEvent) {
    const id = event.data?.releaseId
    if (
      !service.controller ||
      event.source !== service.controller ||
      event.data?.type !== 'soda-offline-release-required' ||
      typeof id !== 'string' ||
      !releasePattern.test(id) ||
      id === pageRelease ||
      id === required
    )
      return
    requireUpdate(id)
    lastCheck = 0
    if (!navigator.onLine) failed()
    else if (!running) void check()
  }
  function controllerChanged() {
    lastCheck = 0
    detachInstall()
    activating?.removeEventListener('statechange', controllerChanged)
    activating = service.controller
    if (required) requireUpdate(required)
    if (activating?.state === 'activating')
      activating.addEventListener('statechange', controllerChanged, { once: true })
    else void check()
  }
  function foreground() {
    if (Date.now() - lastCheck >= foregroundCooldown) void check()
  }
  function restore(event: PageTransitionEvent) {
    if (event.persisted) void check()
  }
  function offline() {
    lastCheck = 0
    failed()
  }
  service.addEventListener('controllerchange', controllerChanged)
  service.addEventListener('message', requiredByController)
  document.addEventListener('visibilitychange', foreground)
  window.addEventListener('online', check)
  window.addEventListener('offline', offline)
  window.addEventListener('pageshow', restore)
  window.addEventListener(retryReleaseEvent, check)
  const first = setTimeout(foreground, foregroundCooldown)
  const periodic = setInterval(foreground, checkInterval)
  return () => {
    stopped = true
    detachInstall()
    clearTimeout(first)
    clearInterval(periodic)
    activating?.removeEventListener('statechange', controllerChanged)
    service.removeEventListener('controllerchange', controllerChanged)
    service.removeEventListener('message', requiredByController)
    document.removeEventListener('visibilitychange', foreground)
    window.removeEventListener('online', check)
    window.removeEventListener('offline', offline)
    window.removeEventListener('pageshow', restore)
    window.removeEventListener(retryReleaseEvent, check)
  }
}
