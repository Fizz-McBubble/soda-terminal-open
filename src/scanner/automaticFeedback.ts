import { useSyncExternalStore } from 'react'
import { browserRelease } from '../offline/browserRelease'
import { sanitizeAssetDiagnostic, type AssetDiagnosticReport } from '../assetQuickRead/diagnostics'
import { readAssetReceipt, submitAssetFeedback } from '../assetQuickRead/feedback'
import {
  isReportId,
  isMarkDiagnosticReport,
  sanitizeMarkDiagnostic,
  sanitizeScanDiagnostic,
  type MarkDiagnosticReport,
  type ScanDiagnosticReport,
} from './diagnostics'
import { readScanFeedbackReceipt, submitScanFeedback } from './scanFeedback'
import contract from './scanFeedback.contract.json'

// The grant never leaves this browser. A new opt-in must not revive earlier attempts.
// v1 covered failures only. A successful marking result requires a fresh opt-in.
const grantKey = 'soda.import.summary-with-mark-results.v2'
let blocked = false
const listeners = new Set<() => void>()
type Report = AssetDiagnosticReport | ScanDiagnosticReport
type Delivery = { pending?: boolean; receivedAt?: string; unconfirmed?: boolean }
const deliveries = new Map<string, Delivery>()
const active = new Map<AbortController, string>()

export function feedbackAvailable() {
  const release = browserRelease()
  return (
    contract.origins.includes(location.origin) &&
    !!release &&
    release !== 'local-development' &&
    new RegExp(contract.releasePattern).test(release)
  )
}
function grant() {
  try {
    if (blocked || !feedbackAvailable()) return null
    const stored = localStorage.getItem(grantKey)
    return isReportId(stored) ? stored : null
  } catch {
    return null
  }
}
function notify() {
  for (const listener of listeners) listener()
}
function refresh() {
  const current = grant()
  for (const [controller, generation] of active) {
    if (current !== generation) controller.abort()
  }
  notify()
}
function changed(event: StorageEvent) {
  if (event.key === grantKey || event.key === null) refresh()
}
function subscribe(listener: () => void) {
  listeners.add(listener)
  window.addEventListener('storage', changed)
  window.addEventListener('pageshow', refresh)
  return () => {
    listeners.delete(listener)
    if (!listeners.size && !active.size) detach()
  }
}
function detach() {
  window.removeEventListener('storage', changed)
  window.removeEventListener('pageshow', refresh)
}
export function setAutomaticFeedback(enabled: boolean) {
  if (enabled && !feedbackAvailable()) return false
  try {
    if (enabled) localStorage.setItem(grantKey, crypto.randomUUID())
    else localStorage.removeItem(grantKey)
    blocked = false
    const saved = enabled ? !!grant() : !localStorage.getItem(grantKey)
    if (!saved) blocked = true
    refresh()
    return saved
  } catch {
    blocked = true
    refresh()
    return false
  }
}
export function useAutomaticFeedback() {
  return useSyncExternalStore(subscribe, () => !!grant())
}
export function useFeedbackDelivery(report: Report | null) {
  const key = report && JSON.stringify(report)
  return useSyncExternalStore(subscribe, () => (key ? deliveries.get(key) : undefined))
}
export type FeedbackAttempt = { readonly generation: string; sent: boolean }
export function beginFeedbackAttempt(): FeedbackAttempt | null {
  const generation = grant()
  return generation ? { generation, sent: false } : null
}

// A provisional native error can be followed by the same attempt's detailed
// terminal frame. Keep the manual and automatic actions mutually exclusive.
export function holdScanDelivery(attempt: FeedbackAttempt, report: ScanDiagnosticReport) {
  const key = JSON.stringify(report)
  if (
    attempt.sent ||
    report.outcome !== 'failed' ||
    excluded.has(report.code) ||
    attempt.generation !== grant() ||
    deliveries.has(key) ||
    readScanFeedbackReceipt(report)
  )
    return
  const hold = { pending: true }
  deliveries.set(key, hold)
  notify()
  return () => {
    if (deliveries.get(key) !== hold) return
    deliveries.delete(key)
    notify()
  }
}

const excluded = new Set([
  'none',
  'permission_denied',
  'helper_pairing_denied',
  'elevation_cancelled',
  'elevation_denied',
  'uac_declined',
])
function isQuickRead(report: Report): report is AssetDiagnosticReport {
  return 'tool' in report && report.tool === 'asset_quick_read'
}

export function queueFailureFeedback(attempt: FeedbackAttempt | null, report: Report) {
  sendOnce(attempt, report, false)
}

export function queueMarkFeedback(attempt: FeedbackAttempt | null, report: ScanDiagnosticReport) {
  if (isMarkDiagnosticReport(report)) sendOnce(attempt, report, true)
}

function sendOnce(attempt: FeedbackAttempt | null, report: Report, marking: boolean) {
  if (!attempt || attempt.sent || attempt.generation !== grant()) return
  const safe = isQuickRead(report)
    ? sanitizeAssetDiagnostic(report)
    : sanitizeScanDiagnostic(report)
  if (
    !safe ||
    safe.release !== browserRelease() ||
    marking !== (!isQuickRead(safe) && isMarkDiagnosticReport(safe)) ||
    (!marking && safe.outcome !== 'failed') ||
    excluded.has(safe.code)
  )
    return
  const key = JSON.stringify(safe)
  if (
    new TextEncoder().encode(key).length > contract.maxBytes ||
    deliveries.has(key) ||
    (isQuickRead(safe) ? readAssetReceipt(safe) : readScanFeedbackReceipt(safe))
  )
    return
  attempt.sent = true
  deliver(safe, key, attempt.generation)
}

// Only a button click can retry the exact, unconfirmed marking summary. It
// never restarts marking, retries automatically or creates a new report ID.
export function retryMarkFeedback(report: MarkDiagnosticReport) {
  const safe = sanitizeMarkDiagnostic(report)
  if (!safe || !feedbackAvailable() || safe.release !== browserRelease()) return
  const key = JSON.stringify(safe)
  if (!deliveries.get(key)?.unconfirmed || readScanFeedbackReceipt(safe)) return
  deliver(safe, key, null)
}

function deliver(safe: Report, key: string, generation: string | null) {
  const controller = new AbortController()
  if (generation !== null) {
    active.set(controller, generation)
    window.addEventListener('storage', changed)
  }
  deliveries.set(key, { pending: true })
  notify()
  const send: typeof fetch = (url, init) => {
    if (
      controller.signal.aborted ||
      (generation !== null && grant() !== generation) ||
      url !== contract.endpoint ||
      init?.body !== key ||
      init.method !== 'POST'
    )
      return Promise.reject(new Error('feedback-not-authorized'))
    return fetch(url, {
      ...init,
      credentials: 'omit',
      mode: 'same-origin',
      redirect: 'error',
      referrerPolicy: 'origin',
      signal: init.signal ? AbortSignal.any([init.signal, controller.signal]) : controller.signal,
    })
  }
  // Never block recovery, schedule a retry, or replay the local history on the next visit.
  const pending = isQuickRead(safe)
    ? submitAssetFeedback(safe, send)
    : submitScanFeedback(safe, send, 12000, false)
  void pending
    .then(
      ({ receivedAt }) => {
        deliveries.set(key, { receivedAt })
      },
      () => {
        deliveries.set(key, { unconfirmed: true })
      },
    )
    .finally(() => {
      active.delete(controller)
      if (!listeners.size && !active.size) detach()
      for (const [id, status] of deliveries) {
        if (deliveries.size <= 4) break
        if (!status.pending) deliveries.delete(id)
      }
      notify()
    })
}
