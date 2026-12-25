import { normalizeLocale } from '../i18n/locale'
import contract from '../scanner/scanFeedback.contract.json'
import { withFeedbackTimeout } from '../scanner/feedbackRequest'
import {
  sanitizeInstallerFeedbackPayload,
  type InstallerFeedbackReport,
} from '../scanner/installerFeedbackPayload.mjs'

export type {
  InstallerAttempt,
  InstallerFeedbackReport,
} from '../scanner/installerFeedbackPayload.mjs'

export interface InstallerFeedbackReceipt {
  report: InstallerFeedbackReport
  receivedAt: string
}

export const installerReceiptStorageKey = 'soda.asset-quick-read.installer.last-feedback-receipt.v1'

export function sanitizeInstallerFeedback(raw: unknown): InstallerFeedbackReport | null {
  const result = sanitizeInstallerFeedbackPayload(raw)
  return 'record' in result ? result.record : null
}

/**
 * Synchronously consumes and strips the URI fragment hash before any network or async task.
 * Extraneous, invalid, or sensitive keys cause strict rejection and return null.
 * Never outputs or retains the raw fragment.
 */
export function consumeInstallerFeedbackFragment(
  location: { hash: string; pathname: string; search?: string } = window.location,
  history: {
    replaceState: (data: unknown, unused: string, url?: string | URL | null) => void
  } = window.history,
): InstallerFeedbackReport | null {
  const hash = location.hash
  if (!hash || hash === '#') return null

  // Immediately strip the hash from browser history / URL bar before any async work
  try {
    const params = new URLSearchParams(location.search)
    const locale = normalizeLocale(params.get('lang') ?? params.get('locale'))
    history.replaceState(null, '', location.pathname + (locale ? '?lang=' + locale : ''))
  } catch {
    return null
  }

  const rawString = hash.startsWith('#') ? hash.slice(1) : hash
  if (rawString.length > contract.maxBytes * 3) return null
  let parsed: unknown
  try {
    const decoded = decodeURIComponent(rawString)
    parsed = JSON.parse(decoded)
  } catch {
    // If decoding failed, do not retain or log raw fragment
    return null
  }

  return sanitizeInstallerFeedback(parsed)
}

/** Restore only the last validated, acknowledged report; never submit on read. */
export function readLastInstallerReceipt(
  storage: Storage = localStorage,
): InstallerFeedbackReceipt | null {
  try {
    const raw = storage.getItem(installerReceiptStorageKey)
    if (!raw || new TextEncoder().encode(raw).length > contract.maxBytes + 128) return null
    const parsed = JSON.parse(raw) as Record<string, unknown>
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null
    if (Object.keys(parsed).length !== 2) return null
    const safeReport = sanitizeInstallerFeedback(parsed.report)
    if (!safeReport) return null
    if (
      typeof parsed.receivedAt !== 'string' ||
      parsed.receivedAt.length > 32 ||
      !Number.isFinite(Date.parse(parsed.receivedAt))
    ) {
      return null
    }
    return { report: safeReport, receivedAt: parsed.receivedAt }
  } catch {
    return null
  }
}

export function readInstallerReceipt(
  report: InstallerFeedbackReport,
  storage: Storage = localStorage,
): InstallerFeedbackReceipt | null {
  const receipt = readLastInstallerReceipt(storage)
  return receipt && JSON.stringify(receipt.report) === JSON.stringify(report) ? receipt : null
}

export function saveInstallerReceipt(
  receipt: InstallerFeedbackReceipt,
  storage: Storage = localStorage,
): void {
  try {
    storage.setItem(installerReceiptStorageKey, JSON.stringify(receipt))
  } catch {
    /* Retain in component memory */
  }
}

/**
 * Explicit user-click submission of installer failure feedback.
 * Strictly uses credentials: 'omit' and the existing timeout utility.
 */
export async function submitInstallerFeedback(
  report: InstallerFeedbackReport,
  fetcher: typeof fetch = fetch,
  timeoutMs = 12000,
): Promise<InstallerFeedbackReceipt> {
  const safe = sanitizeInstallerFeedback(report)
  if (!safe) throw new Error('invalid-installer-report')

  return withFeedbackTimeout(timeoutMs, async (signal) => {
    const response = await fetcher(contract.endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(safe),
      credentials: 'omit',
      signal,
    })

    if (!response.ok) {
      throw new Error(response.status === 404 ? 'unavailable' : 'retry')
    }

    const ack = (await response.json()) as Record<string, unknown>
    if (
      signal.aborted ||
      ack.status !== 'received' ||
      ack.reportId !== safe.reportId ||
      typeof ack.receivedAt !== 'string' ||
      ack.receivedAt.length > 32 ||
      !Number.isFinite(Date.parse(ack.receivedAt))
    ) {
      throw new Error('invalid-receipt')
    }

    const receipt: InstallerFeedbackReceipt = {
      report: safe,
      receivedAt: ack.receivedAt,
    }
    saveInstallerReceipt(receipt)
    return receipt
  })
}
