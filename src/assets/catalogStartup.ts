// The visible-image path remains immediate and shares responses with the pack.
const startupWindow = 30_000
const shellGrace = 15_000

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
