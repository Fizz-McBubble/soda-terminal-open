import { useEffect, useState } from 'react'
import { FileText, CheckCircle2, AlertCircle } from 'lucide-react'
import {
  consumeInstallerFeedbackFragment,
  readInstallerReceipt,
  readLastInstallerReceipt,
  submitInstallerFeedback,
  type InstallerFeedbackReceipt,
  type InstallerFeedbackReport,
} from '../assetQuickRead/installerFeedback'
import { ToolBlockGuidance } from '../components/ToolBlockGuidance'
import { formatLocaleNumber, useAppLocale } from '../i18n'
import { syncDocumentLocale } from '../i18n/locale'
import { installerFeedbackLabels, type installerFeedbackCopy } from './installerFeedbackCopy'
import './installer-feedback.css'

export { ToolBlockGuidance }

type StatusMessage = keyof typeof installerFeedbackCopy

export function InstallerFeedbackPage({
  initialReport = null,
  restoreLastReceipt = true,
}: {
  initialReport?: InstallerFeedbackReport | null
  restoreLastReceipt?: boolean
}) {
  const [current, setCurrent] = useState({ report: initialReport, restoreLastReceipt, revision: 0 })
  useEffect(() => {
    function consumeNextReport() {
      if (!window.location.hash) return
      // A second installer can open the same document with a different fragment.
      // Consume it outside React's state updater so StrictMode cannot consume it twice.
      const report = consumeInstallerFeedbackFragment()
      setCurrent((previous) => {
        if (
          !previous.restoreLastReceipt &&
          JSON.stringify(previous.report) === JSON.stringify(report)
        )
          return previous
        return { report, restoreLastReceipt: false, revision: previous.revision + 1 }
      })
    }
    window.addEventListener('hashchange', consumeNextReport)
    // The URL may have changed while the standalone page was loading.
    consumeNextReport()
    return () => window.removeEventListener('hashchange', consumeNextReport)
  }, [])

  // A late response from the previous report cannot set status on the new one.
  return (
    <InstallerReport
      key={current.revision}
      initialReport={current.report}
      restoreLastReceipt={current.restoreLastReceipt}
    />
  )
}

function InstallerReport({
  initialReport,
  restoreLastReceipt,
}: {
  initialReport: InstallerFeedbackReport | null
  restoreLastReceipt: boolean
}) {
  const locale = useAppLocale()
  const copy = installerFeedbackLabels(locale)
  const { label, field } = copy

  const [restoredReceipt] = useState(() =>
    initialReport || !restoreLastReceipt ? null : readLastInstallerReceipt(),
  )
  const report = initialReport ?? restoredReceipt?.report ?? null
  const title = copy.title(report)
  useEffect(() => {
    syncDocumentLocale(locale)
    document.title = title + ' | Soda Terminal'
  }, [locale, title])

  const [receipt, setReceipt] = useState<InstallerFeedbackReceipt | null>(() => {
    if (!report) return null
    return readInstallerReceipt(report)
  })

  const [isSending, setIsSending] = useState(false)
  const [statusMessage, setStatusMessage] = useState<StatusMessage | null>(null)

  if (!report) {
    return (
      <main className="installer-feedback-page" aria-label={label('pageLabel')}>
        <section className="installer-feedback-card">
          <div className="installer-feedback-header">
            <div className="installer-feedback-icon" aria-hidden="true">
              <AlertCircle size={24} />
            </div>
            <div className="installer-feedback-title-group">
              <h1 className="installer-feedback-title">{title}</h1>
              <span className="installer-feedback-version">Soda Terminal</span>
            </div>
          </div>
          <div className="installer-feedback-guidance">
            <p>
              <strong>{label('emptyState')}</strong>
              <span>{label('emptyInstructions')}</span>
            </p>
          </div>
          <ToolBlockGuidance
            className="installer-feedback-attempts"
            summaryClassName="installer-feedback-attempts-title"
          />
          <div className="installer-feedback-footer">
            <p className="installer-feedback-privacy">{label('blankPrivacy')}</p>
          </div>
        </section>
      </main>
    )
  }

  const { problem, nextAction } = copy.guidance(report)
  const download = report.download
  // Only setups 1.2.9+ accept the pinned ZIP next to the original installer.
  const canUseArchive =
    report.tool === 'asset_quick_read_installer' &&
    ['1.2.9', '1.3.0', '1.3.1', '1.3.2', '1.3.3'].includes(report.installerVersion) &&
    (report.code === 'protocol_download_connection_failed' ||
      report.code === 'protocol_download_timeout')

  async function handleSend() {
    if (!report || isSending || receipt) return
    setIsSending(true)
    setStatusMessage('sendingStatus')
    try {
      const ack = await submitInstallerFeedback(report)
      setReceipt(ack)
      setStatusMessage('sentStatus')
    } catch {
      setStatusMessage('sendFailed')
    } finally {
      setIsSending(false)
    }
  }

  async function handleCopy() {
    if (!report) return
    try {
      await navigator.clipboard.writeText(JSON.stringify(report, null, 2))
      setStatusMessage('copied')
    } catch {
      setStatusMessage('copyFailed')
    }
  }

  function handleDownload() {
    if (!report) return
    let url: string | undefined
    try {
      const blob = new Blob([JSON.stringify(report, null, 2)], {
        type: 'application/json; charset=utf-8',
      })
      url = URL.createObjectURL(blob)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = 'soda-installer-diagnostic-' + report.reportId + '.json'
      anchor.click()
    } catch {
      setStatusMessage('downloadFailed')
    } finally {
      if (url) {
        const objectUrl = url
        setTimeout(() => URL.revokeObjectURL(objectUrl), 0)
      }
    }
  }

  return (
    <main className="installer-feedback-page" aria-label={title}>
      <section className="installer-feedback-card">
        <header className="installer-feedback-header">
          <div className="installer-feedback-icon" aria-hidden="true">
            {receipt ? <CheckCircle2 size={24} /> : <FileText size={24} />}
          </div>
          <div className="installer-feedback-title-group">
            <h1 className="installer-feedback-title">{title}</h1>
            <span className="installer-feedback-version">
              {label('version')} {report.installerVersion}
            </span>
          </div>
        </header>

        <div className="installer-feedback-guidance">
          <p>
            <strong>{label('issue')}</strong>
            <span>{problem}</span>
          </p>
          <p>
            <strong>{label('next')}</strong>
            <span>
              {canUseArchive
                ? locale === 'en'
                  ? 'Save the ZIP next to the installer without renaming or extracting it. Return to setup and select Retry.'
                  : '下载 ZIP，保留原名放在安装包旁，无需解压。回到安装器点「重试」。'
                : nextAction}
            </span>
            {canUseArchive && (
              <a
                className="button"
                href="https://codeload.github.com/AleXu224/zzz_packet_capture/zip/f86c1876ae03b2ffe6ccd4b043a944d11c8dfb8d"
                target="_blank"
                rel="noopener noreferrer"
              >
                {locale === 'en' ? 'Download data ZIP from GitHub' : '从 GitHub 下载资料包'}
              </a>
            )}
          </p>
        </div>

        <ToolBlockGuidance
          className="installer-feedback-attempts"
          summaryClassName="installer-feedback-attempts-title"
          tool={report.tool === 'screen_scanner_installer' ? 'scanner' : 'asset_quick_read'}
        />

        <ul className="installer-feedback-metadata" aria-label={label('summary')}>
          <li className="installer-feedback-tag">
            {field(report.failure ? 'reportedStage' : 'stage', copy.stage(report.stage))}
          </li>
          {report.failure ? (
            <li className="installer-feedback-tag">
              {field('failedOperation', copy.operation(report.failure.operation))}
            </li>
          ) : null}
          {report.failure?.nativeErrorCode !== undefined ? (
            <li className="installer-feedback-tag">
              {field('nativeErrorCode', report.failure.nativeErrorCode)}
            </li>
          ) : null}
          <li className="installer-feedback-tag">
            {field('duration', copy.duration(report.durationMs))}
          </li>
          {report.attempts.length > 0 ? (
            <li className="installer-feedback-tag">
              {field('attempts', copy.count(report.attempts.length))}
            </li>
          ) : null}
        </ul>

        {download ? (
          <details className="installer-feedback-attempts">
            <summary className="installer-feedback-attempts-title">
              {label('downloadDetails')}
            </summary>
            <ul className="installer-feedback-metadata">
              <li className="installer-feedback-tag">{field('code', report.code)}</li>
              <li className="installer-feedback-tag">
                {field('downloadPhase', copy.downloadPhase(download.phase))}
              </li>
              <li className="installer-feedback-tag">
                {field(
                  'downloaded',
                  formatLocaleNumber(download.bytesReceived, {}, locale) +
                    ' / ' +
                    formatLocaleNumber(download.expectedRelease.size, {}, locale) +
                    ' B',
                )}
              </li>
              <li className="installer-feedback-tag">
                {field('downloadAttempts', download.attemptCount)}
              </li>
              <li className="installer-feedback-tag">
                {field('waitReason', copy.waitReason(download.waitReason))}
              </li>
              {download.httpStatus !== undefined ? (
                <li className="installer-feedback-tag">HTTP {download.httpStatus}</li>
              ) : null}
            </ul>
          </details>
        ) : null}

        {report.attempts.length > 0 || !download ? (
          <details className="installer-feedback-attempts">
            <summary className="installer-feedback-attempts-title">
              {label(report.attempts.length > 0 ? 'attemptDetails' : 'errorDetails')}
            </summary>
            {!download && <p>{field('code', report.code)}</p>}
            {report.attempts.length > 0 && (
              <ul className="installer-feedback-attempts-list">
                {report.attempts.map((att, idx) => (
                  <li
                    key={att.item + '-' + att.source + '-' + idx}
                    className="installer-feedback-attempt-item"
                  >
                    <span>
                      {label('item')} #{att.item + 1} ({copy.source(att.source)}): {att.code}
                    </span>
                    <span>{copy.duration(att.elapsedMs)}</span>
                  </li>
                ))}
              </ul>
            )}
          </details>
        ) : null}

        {receipt ? (
          <div className="installer-feedback-receipt" role="status">
            <strong>{label('receipt')}</strong>
            <span>{field('receiptId', receipt.report.reportId)}</span>
            <span>{field('receivedAt', receipt.receivedAt)}</span>
          </div>
        ) : null}

        <div className="installer-feedback-actions">
          <button
            type="button"
            className="button button--primary"
            disabled={isSending || Boolean(receipt)}
            onClick={() => void handleSend()}
          >
            {label(receipt ? 'sent' : isSending ? 'sending' : 'send')}
          </button>
          <button
            type="button"
            className="button"
            disabled={isSending}
            onClick={() => void handleCopy()}
          >
            {label('copy')}
          </button>
          <button type="button" className="button" disabled={isSending} onClick={handleDownload}>
            {label('download')}
          </button>
        </div>

        {statusMessage ? (
          <p className="installer-feedback-status-message" role="status">
            {label(statusMessage)}
          </p>
        ) : null}

        <footer className="installer-feedback-footer">
          <p className="installer-feedback-privacy">{label('privacy')}</p>
        </footer>
      </section>
    </main>
  )
}
