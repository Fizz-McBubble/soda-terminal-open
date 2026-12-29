import { onlineRelease, reserveReload, type ReadyRelease } from './releaseUpdate'

const quietMs = 5000

// The home page opts in. Absence of a visible form alone never proves that a
// scanner, import, calculation, or in-memory plan on another route is idle.
export function isIdleHome() {
  if (location.pathname !== '/' || document.visibilityState !== 'visible' || !navigator.onLine)
    return false
  if (!document.querySelector('#main-content [data-release-idle="true"]')) return false
  if (
    document.querySelector(
      'dialog[open]:not([data-release-update]), [role="alertdialog"]:not(dialog), [role="dialog"]:not(dialog, [popover]), [aria-busy="true"]:not(.visual-asset-fallback), [contenteditable="true"], textarea, input:not([type="hidden"], [type="range"]), select',
    )
  )
    return false
  if (
    globalThis.CSS?.supports?.('selector(:popover-open)') &&
    document.querySelector(':popover-open')
  )
    return false
  if (document.activeElement?.closest('[data-release-update]')) return true
  return !document.activeElement?.closest('button, input, textarea, select, [contenteditable]')
}

export async function canReload(target: ReadyRelease) {
  const current = await onlineRelease().catch(() => undefined)
  return (
    current === target.releaseId &&
    navigator.serviceWorker?.controller === target.worker &&
    target.worker.state === 'activated'
  )
}

export function waitForIdleHome(
  target: ReadyRelease,
  onUnavailable: () => void,
  reload = () => window.location.reload(),
) {
  let timer: ReturnType<typeof setTimeout>
  let generation = 0
  const events = ['pointerdown', 'keydown', 'input', 'wheel', 'visibilitychange', 'focusin']
  function defer() {
    generation++
    clearTimeout(timer)
    timer = setTimeout(tryUpdate, quietMs)
  }
  function stop() {
    generation++
    clearTimeout(timer)
    for (const event of events) document.removeEventListener(event, defer, true)
  }
  async function tryUpdate() {
    if (document.visibilityState !== 'visible') return
    if (!isIdleHome()) return defer()
    const attempt = generation
    const verified = await canReload(target)
    if (attempt !== generation) return
    if (!verified) {
      stop()
      return onUnavailable()
    }
    if (!isIdleHome()) return defer()
    stop()
    if (reserveReload(target.releaseId)) reload()
    else onUnavailable()
  }
  for (const event of events)
    document.addEventListener(event, defer, { capture: true, passive: true })
  defer()
  return stop
}
