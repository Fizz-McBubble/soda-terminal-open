import { playerErrorMessage } from '../application/playerErrorMessage'
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import {
  readLatestScannerImportRecovery,
  restoreScannerImport,
} from '../db/accountScanImportRecovery'
import { useI18n } from '../i18n'
import {
  ScannerImportRecoveryError,
  scannerImportRecoveryIssueMessage,
} from '../db/scannerImportRecoveryIssue'
import { scannerImportHistoryCopy } from './scannerImportHistoryCopy'
import './scanner-import-history.css'

export function ScannerUndoImportAction({
  accountId,
  onOpen,
}: {
  accountId: string
  onOpen: () => void
}) {
  const { locale } = useI18n()
  const copy = scannerImportHistoryCopy(locale)
  const recovery = useLiveQuery(
    () => readLatestScannerImportRecovery(accountId).catch(() => null),
    [accountId],
  )
  return recovery ? (
    <button className="button button--quiet" type="button" onClick={onOpen}>
      {copy.undoCurrent}
    </button>
  ) : null
}

export function ScannerImportHistory({
  accountId,
  accountName,
  open,
  confirmScanner,
  disabled,
  quickHistory,
  onClose,
  onScannerRestored,
}: {
  accountId: string
  accountName: string
  open: boolean
  confirmScanner: boolean
  disabled: boolean
  quickHistory?: ReactNode
  onClose: () => void
  onScannerRestored: () => void
}) {
  const { locale } = useI18n()
  const copy = scannerImportHistoryCopy(locale)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const cancelRef = useRef<HTMLButtonElement>(null)
  const titleId = useId()
  const [confirming, setConfirming] = useState(confirmScanner)
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<
    { kind: 'success' } | { kind: 'failure'; error: unknown } | null
  >(null)
  const [retry, setRetry] = useState(0)
  const request = useRef({ generation: 0 })
  const loaded = useLiveQuery(async () => {
    if (!open || !accountId) return { recovery: null }
    try {
      return { recovery: await readLatestScannerImportRecovery(accountId) }
    } catch {
      return { recovery: null, error: true }
    }
  }, [accountId, open, retry])
  const recovery = loaded?.recovery
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog || !open) return
    const previousFocus = document.activeElement
    const lifecycle = request.current
    try {
      dialog.showModal?.()
    } catch {
      /* Unsupported host uses the open fallback. */
    }
    if (!dialog.open) dialog.setAttribute('open', '')
    cancelRef.current?.focus({ preventScroll: true })
    return () => {
      lifecycle.generation++
      if (dialog.open) dialog.close?.()
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected)
        previousFocus.focus({ preventScroll: true })
    }
  }, [open])

  async function undoScanner() {
    if (busy || disabled || !recovery?.canRestore) return
    const identity = ++request.current.generation
    setBusy(true)
    setResult(null)
    try {
      await restoreScannerImport(accountId, recovery.recoveryKey, 'undo_scanner_import')
      if (identity !== request.current.generation) return
      setResult({ kind: 'success' })
      setConfirming(false)
      onScannerRestored()
    } catch (error) {
      if (identity !== request.current.generation) return
      setResult({ kind: 'failure', error })
    } finally {
      if (identity === request.current.generation) setBusy(false)
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="scanner-import-history"
      aria-labelledby={titleId}
      onCancel={(event) => {
        // React also forwards cancel from the Quick Read confirmation inside this dialog.
        if (event.target !== event.currentTarget) return
        event.preventDefault()
        if (!busy) onClose()
      }}
    >
      <header>
        <h3 id={titleId}>{confirming ? copy.undoTitle : copy.historyTitle}</h3>
        <button
          ref={cancelRef}
          className="button button--quiet"
          disabled={busy}
          onClick={onClose}
          type="button"
        >
          {copy.close}
        </button>
      </header>
      <p className="scanner-import-history__target">
        {copy.target}
        <strong>{accountName}</strong>
      </p>
      {!confirming && <p>{copy.intro}</p>}
      {result && (
        <p role={result.kind === 'failure' ? 'alert' : 'status'}>
          {result.kind === 'success'
            ? copy.success
            : result.error instanceof ScannerImportRecoveryError
              ? scannerImportRecoveryIssueMessage(result.error.issue, locale)
              : locale === 'en'
                ? copy.failure
                : playerErrorMessage(result.error, copy.failure)}
        </p>
      )}
      <section aria-label={copy.scanHistory}>
        <h4>{copy.screenScan}</h4>
        {loaded?.error ? (
          <>
            <p role="alert">{copy.readFailed}</p>
            <button
              className="button button--quiet"
              type="button"
              onClick={() => setRetry(retry + 1)}
            >
              {copy.retry}
            </button>
          </>
        ) : recovery === undefined ? (
          <p role="status">{copy.loading}</p>
        ) : recovery ? (
          <>
            <p>{new Date(recovery.createdAt).toLocaleString(locale)}</p>
            {!recovery.canRestore && (
              <p>
                {recovery.issue
                  ? scannerImportRecoveryIssueMessage(recovery.issue, locale)
                  : locale === 'en'
                    ? copy.unclearReason
                    : (recovery.unavailableReason ?? copy.unclearReason)}
              </p>
            )}
            {confirming ? (
              <>
                <p>{copy.confirm}</p>
                <div className="scanner-import-history__actions">
                  <button
                    autoFocus
                    className="button button--quiet"
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      setConfirming(false)
                      cancelRef.current?.focus({ preventScroll: true })
                    }}
                  >
                    {copy.cancel}
                  </button>
                  <button
                    className="button button--primary"
                    type="button"
                    disabled={busy || disabled || !recovery.canRestore}
                    onClick={() => void undoScanner()}
                  >
                    {busy ? copy.undoing : copy.confirmUndo}
                  </button>
                </div>
              </>
            ) : (
              <button
                className="button button--quiet"
                type="button"
                disabled={disabled || !recovery.canRestore}
                onClick={() => setConfirming(true)}
              >
                {copy.undoLast}
              </button>
            )}
          </>
        ) : (
          <p>{copy.emptyScan}</p>
        )}
      </section>
      {!confirming && (
        <section aria-label={copy.quickHistory}>
          <h4>{copy.quickRead}</h4>
          {quickHistory || <p>{copy.emptyQuick}</p>}
        </section>
      )}
    </dialog>
  )
}
