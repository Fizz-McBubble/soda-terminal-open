import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  diagnosticJson,
  sanitizeScanDiagnostic,
  diagnosticFromSnapshot,
  type ScanDiagnosticReport,
} from '../scanner/diagnostics'
import {
  readScanFeedbackReceipt,
  readLastScanDiagnostic,
  ScanFeedbackSubmissionError,
  submitScanFeedback,
} from '../scanner/scanFeedback'
import { useFeedbackDelivery } from '../scanner/automaticFeedback'
import { DiagnosticEntry, DiagnosticPopover } from './DiagnosticFeedbackPresentation'
import { useI18n } from '../i18n'
import { scannerDiagnosticGuidance } from './scannerDiagnosticGuidance'
import {
  scannerDiagnosticCopy,
  scannerReviewCount,
  scannerStageLabel,
  scannerWindowSummary,
} from './scannerDiagnosticCopy'
import { playerResultMessage } from './scannerAssistantStatePresentation'
import { importReviewDiagnosticCategories } from '../scanner/importReviewDiagnostic'
import './scanner-diagnostic-feedback.css'
import './scanner-guide.css'
import type { ScannerAssistantSnapshot } from '../scanner/runtime'

type FeedbackState = {
  reportId: string
  reportKey: string
  pending?: boolean
  message: 'received' | 'sending' | 'unavailable' | 'releaseChanged' | 'failed' | 'unconfirmed'
  receivedAt?: string
  receivedReportId?: string
}
export function ScannerDiagnosticFeedback({
  report,
  secondaryAction,
  compact = false,
  inline = false,
  snapshot,
  workspaceMessage,
  workspaceMessageRole,
}: {
  report: ScanDiagnosticReport | null
  secondaryAction?: ReactNode
  compact?: boolean
  inline?: boolean
  snapshot?: ScannerAssistantSnapshot
  workspaceMessage?: string
  workspaceMessageRole?: 'alert' | 'status'
}) {
  const { locale } = useI18n()
  const isEn = locale === 'en'
  const copyText = scannerDiagnosticCopy(locale)
  const workspaceStatus = workspaceMessage && playerResultMessage(workspaceMessage, locale)
  const [statusId] = useState(() => crypto.randomUUID())
  const safe = useMemo(() => {
    const active =
      snapshot &&
      ['checking', 'awaiting_elevation', 'scanning', 'paused', 'completed'].includes(snapshot.state)
    const saved = report ?? (compact && !active ? readLastScanDiagnostic() : null)
    if (saved) return sanitizeScanDiagnostic(saved)
    if (!snapshot) return null
    return sanitizeScanDiagnostic({
      ...diagnosticFromSnapshot(snapshot, statusId),
      outcome: snapshot.state === 'completed' ? 'completed' : 'unknown',
      code: 'none',
      evidence: { uiState: snapshot.state, diagnosticSource: 'browser_connection' },
      stage:
        snapshot.state === 'scanning'
          ? 'capture'
          : snapshot.state === 'completed'
            ? 'result'
            : 'connection',
    })
  }, [report, compact, snapshot, statusId])
  const delivery = useFeedbackDelivery(safe)
  const reportKey = safe ? JSON.stringify(safe) : null
  const [state, setState] = useState<FeedbackState | null>(null)
  const [localMessage, setLocalMessage] = useState<{
    reportKey: string
    text: 'copied' | 'copyError' | 'downloaded' | 'downloadError'
  } | null>(null)
  const currentId = useRef<string | null>(null)
  const pendingId = useRef<string | null>(null)
  useLayoutEffect(() => {
    currentId.current = reportKey
  }, [reportKey])
  if (!safe || !reportKey)
    return compact ? (
      <DiagnosticEntry
        title={copyText.title}
        inline={inline}
        status={workspaceStatus || copyText.empty}
        statusRole={workspaceMessage ? workspaceMessageRole : undefined}
      >
        <DiagnosticPopover
          title={copyText.title}
          problem={copyText.empty}
          nextAction={copyText.emptyAction}
        />
      </DiagnosticEntry>
    ) : null
  const savedReceipt = readScanFeedbackReceipt(safe)
  const currentState: FeedbackState | null =
    state?.reportKey === reportKey
      ? state
      : delivery?.pending || (delivery?.unconfirmed && !savedReceipt)
        ? {
            reportId: safe.reportId,
            reportKey,
            pending: delivery.pending,
            message: delivery.pending ? 'sending' : 'unconfirmed',
          }
        : savedReceipt || delivery?.receivedAt
          ? {
              reportId: safe.reportId,
              reportKey,
              message: 'received',
              receivedAt: savedReceipt?.receivedAt ?? delivery?.receivedAt,
              receivedReportId: savedReceipt?.report.reportId ?? safe.reportId,
            }
          : null
  const receivedReport = currentState?.receivedReportId
    ? { ...safe, reportId: currentState.receivedReportId }
    : safe
  const text = diagnosticJson(receivedReport)
  const isStatus = safe.code === 'none'
  const guidance = isStatus
    ? {
        problem: snapshot?.state === 'scanning' ? copyText.scanning : copyText.empty,
        nextAction: copyText.statusAction,
      }
    : scannerDiagnosticGuidance(
        safe,
        locale,
        Boolean(currentState?.receivedAt || currentState?.pending),
      )

  async function submit() {
    if (
      !safe ||
      !reportKey ||
      pendingId.current === reportKey ||
      currentState?.pending ||
      currentState?.receivedAt
    )
      return
    const reportId = safe.reportId
    pendingId.current = reportKey
    setState({ reportId, reportKey, pending: true, message: 'sending' })
    try {
      const receipt = await submitScanFeedback(safe)
      if (currentId.current === reportKey)
        setState({
          reportId,
          reportKey,
          message: 'received',
          receivedAt: receipt.receivedAt,
          receivedReportId: receipt.reportId,
        })
    } catch (error) {
      if (currentId.current === reportKey)
        setState({
          reportId,
          reportKey,
          message:
            error instanceof ScanFeedbackSubmissionError && error.reason === 'unavailable'
              ? 'unavailable'
              : error instanceof ScanFeedbackSubmissionError && error.reason === 'release_changed'
                ? 'releaseChanged'
                : 'failed',
        })
    } finally {
      if (pendingId.current === reportKey) pendingId.current = null
    }
  }
  async function copy() {
    if (!safe || !reportKey) return
    try {
      await navigator.clipboard.writeText(text)
      if (currentId.current === reportKey) setLocalMessage({ reportKey, text: 'copied' })
    } catch {
      if (currentId.current === reportKey) setLocalMessage({ reportKey, text: 'copyError' })
    }
  }
  function download() {
    if (!safe || !reportKey) return
    try {
      const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = `soda-scan-diagnostic-${receivedReport.reportId}.json`
      anchor.click()
      URL.revokeObjectURL(url)
      setLocalMessage({ reportKey, text: 'downloaded' })
    } catch {
      setLocalMessage({ reportKey, text: 'downloadError' })
    }
  }
  const sendAction = (
    <button
      className={compact ? 'button button--primary' : 'button button--secondary'}
      type="button"
      disabled={Boolean(currentState?.pending || currentState?.receivedAt)}
      onClick={() => void submit()}
    >
      {currentState?.pending
        ? copyText.sendPending
        : currentState?.receivedAt
          ? copyText.sent
          : delivery?.unconfirmed
            ? copyText.resend
            : isStatus
              ? copyText.sendStatus
              : copyText.sendProblem}
    </button>
  )
  const metadata: string[] = []
  const stage = scannerStageLabel(safe.stage, locale)
  if (stage && !isStatus) metadata.push(isEn ? `Stage: ${stage}` : `扫描阶段：${stage}`)
  const gameWindow = !isStatus && scannerWindowSummary(safe, locale)
  if (gameWindow) metadata.push(gameWindow)
  if (typeof safe.counts.reviewRequired === 'number' && safe.counts.reviewRequired > 0)
    metadata.push(
      isEn
        ? `Discs to review: ${safe.counts.reviewRequired}`
        : `需校准 ${safe.counts.reviewRequired} 张`,
    )
  if (safe.code === 'scan_import_review_required') {
    const categories = importReviewDiagnosticCategories(safe.counts)
    for (const category of categories) metadata.push(scannerReviewCount(locale, category))
    if (categories.length > 1) metadata.push(copyText.overlap)
  }
  if (safe.counts.processed !== null) {
    const count = `${safe.counts.processed}${safe.counts.total !== null ? ` / ${safe.counts.total}` : ''}`
    metadata.push(isEn ? `Discs processed: ${count}` : `已处理 ${count} 张`)
  } else if (safe.counts.total !== null)
    metadata.push(isEn ? `Total discs: ${safe.counts.total}` : `共 ${safe.counts.total} 张`)
  const visited = safe.counts.visited
  if (
    safe.evidence.phase === 'row_scroll' &&
    typeof visited === 'number' &&
    visited !== safe.counts.processed
  )
    metadata.push(isEn ? `Discs visited: ${visited}` : `已查看 ${visited} 张`)
  if (safe.durationMs !== null) {
    const seconds = (safe.durationMs / 1000).toFixed(1)
    metadata.push(isEn ? `Elapsed: ${seconds} s` : `耗时 ${seconds} 秒`)
  }
  if (safe.versions.installer)
    metadata.push(`${isEn ? 'Screen Scan' : '画面扫描'} v${safe.versions.installer}`)
  const details = (
    <DiagnosticPopover
      key={reportKey}
      delivery={delivery}
      title={copyText.title}
      label={compact ? copyText.compact : copyText.full}
      problem={guidance.problem}
      nextAction={guidance.nextAction}
      metadata={metadata}
      metadataLabel={copyText.summary}
      receiptId={currentState?.receivedReportId}
      previous={compact && !report && !isStatus}
      message={compact && currentState ? copyText[currentState.message] : undefined}
      localMessage={localMessage?.reportKey === reportKey ? copyText[localMessage.text] : undefined}
      actions={
        <>
          {compact ? sendAction : null}
          <button className="button button--quiet" type="button" onClick={() => void copy()}>
            {copyText.copy}
          </button>
          <button className="button button--quiet" type="button" onClick={download}>
            {copyText.download}
          </button>
          {compact ? secondaryAction : null}
        </>
      }
    />
  )
  return compact ? (
    <DiagnosticEntry
      title={copyText.title}
      inline={inline}
      statusRole={workspaceMessage ? workspaceMessageRole : undefined}
      status={
        workspaceStatus ||
        (currentState?.receivedAt
          ? copyText.sentStatus
          : compact && !report && !isStatus
            ? isEn
              ? `Previous: ${guidance.problem}`
              : `上次：${guidance.problem}`
            : guidance.problem)
      }
    >
      {details}
    </DiagnosticEntry>
  ) : (
    <section className="scanner-diagnostic-feedback" aria-label={copyText.feedback}>
      <div className="scanner-diagnostic-feedback__main">
        {sendAction}
        {secondaryAction}
        <p>{copyText.privacy}</p>
        {details}
      </div>
      {currentState ? <p role="status">{copyText[currentState.message]}</p> : null}
    </section>
  )
}
