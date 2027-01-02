// The visible-image path remains immediate and shares responses with the pack.
const startupWindow = 30_000
const shellGrace = 15_000

// Both installers share this tab's network. Only count a transfer once it
// actually needs bytes, never a selection, local resume check or file save.
let transfers = 0
let congested = false

// An observed failure takes precedence over a nominal 4G classification.
export function reportInstallerContention() {
  if (transfers) congested = true
}
let drained: AbortController | undefined

export function beginInstallerTransfer() {
  drained ??= new AbortController()
  transfers++
  return () => {
    if (--transfers) return
    congested = false
    const done = drained
    drained = undefined
    done?.abort()
  }
}

export function installerTransferPending(priority: AbortSignal) {
  return !!drained && !priority.aborted && (congested || catalogConcurrency() !== 3)
}

export async function waitForInstallerTransfers(signal: AbortSignal, priority: AbortSignal) {
  while (drained && !signal.aborted && installerTransferPending(priority)) {
    const wake = AbortSignal.any([drained.signal, signal, priority])
    await new Promise<void>((resolve) => {
      wake.addEventListener('abort', () => resolve(), { once: true })
    })
  }
}

export function catalogConcurrency() {
  const connection = (
    navigator as Navigator & {
      connection?: { saveData?: boolean; effectiveType?: string }
    }
  ).connection
  if (connection?.saveData || ['slow-2g', '2g'].includes(connection?.effectiveType ?? '')) return 1
  return connection?.effectiveType === '3g' ? 2 : 3
}

export function waitForStartupTraffic(signal: AbortSignal, priority: AbortSignal) {
  const remaining = Math.max(0, startupWindow - performance.now())
  if (!remaining || signal.aborted || priority.aborted) return
  return new Promise<void>((resolve) => {
    let timer: ReturnType<typeof setTimeout>
    const done = () => {
      clearTimeout(timer)
      signal.removeEventListener('abort', done)
      priority.removeEventListener('abort', done)
      navigator.serviceWorker?.removeEventListener('controllerchange', onControl)
      resolve()
    }
    let elapsed = false
    const onControl = () => {
      if (elapsed) done()
    }
    signal.addEventListener('abort', done, { once: true })
    priority.addEventListener('abort', done, { once: true })
    // Only allow extra time for a cold shell. A failed registration must never
    // block automatic completion, and an explicit repair promotes this same job.
    timer = setTimeout(() => {
      if (!navigator.serviceWorker || navigator.serviceWorker.controller) return done()
      elapsed = true
      navigator.serviceWorker.addEventListener('controllerchange', onControl)
      timer = setTimeout(done, shellGrace)
    }, remaining)
  })
}
