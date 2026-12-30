import { ImportResultSummary } from './ImportResultSummary'
import type { ReactNode } from 'react'
import { useI18n } from '../i18n'
import { playerResultMessage } from './scannerAssistantStatePresentation'

export function FormalCompactImportResult({
  forMarking = false,
  accountName,
  baselineCount,
  currentSCount,
  count,
  ready,
  complete,
  busy,
  error,
  message,
  secondaryAction,
  onImport,
  onRetry,
}: {
  forMarking?: boolean
  accountName: string
  baselineCount: number
  currentSCount?: number
  count: number
  ready: boolean
  complete: boolean
  busy: boolean
  error: boolean
  message: string
  secondaryAction?: ReactNode
  onImport: () => void
  onRetry: () => void
}) {
  const { locale } = useI18n()
  const isEn = locale === 'en'
  const returnToMarks = forMarking && ready && !busy && !error
  const checked = complete && ready && !error
  const previousS = currentSCount ?? (baselineCount === 0 ? 0 : undefined)
  return (
    <>
      {returnToMarks && (
        <strong className="scanner-workbench__mark-result" role="status">
          {isEn
            ? 'Scan saved. Go back to the open marking window to check positions. No need to import again.'
            : '结果已暂存，回到原补标窗口复核盘位即可，无需再次导入。'}
        </strong>
      )}
      <section
        className="scanner-inline-import scanner-dialog-import"
        aria-label={isEn ? 'Scan result and import' : '扫描结果与导入'}
        aria-busy={busy}
      >
        <h3 className="import-result-heading">
          {isEn ? 'Scan result' : '本次扫描结果'}
        </h3>
        <ImportResultSummary
          isEn={isEn}
          accountName={accountName}
          metrics={[
            {
              kind: 'discs',
              label: isEn ? 'S-Rank Discs' : 'S 级驱动盘',
              count,
              previous: checked ? previousS : undefined,
            },
          ]}
        />
        {error ? (
          <p className="danger-note" role="alert">
            {isEn ? playerResultMessage(message, locale) : message}
          </p>
        ) : !complete ? (
          <p className="danger-note" role="alert">
            {isEn
              ? 'This result is incomplete. Run a new scan before importing.'
              : '扫描结果不完整，无法导入，请重新扫描。'}
          </p>
        ) : !ready ? (
          <p role="status">
            {isEn ? 'Checking the result. No data has been imported.' : '正在检查结果，尚未导入。'}
          </p>
        ) : null}
        <div className="scanner-dialog-import__actions import-result-actions">
          <button
            className={returnToMarks ? 'button button--quiet' : 'button button--primary'}
            type="button"
            disabled={!ready || busy}
            onClick={onImport}
          >
            {busy && ready
              ? isEn ? 'Importing…' : '正在导入'
                : previousS && checked
                  ? isEn
                    ? 'Replace S-Rank discs'
                    : '导入并替换 S 级盘'
                  : isEn
                    ? 'Import'
                    : '导入'}
          </button>
          {error && !ready ? (
            <button
              className="button button--quiet"
              type="button"
              disabled={busy}
              onClick={onRetry}
            >
              {isEn ? 'Check again' : '重新检查'}
            </button>
          ) : null}
          <fieldset
            disabled={busy}
            style={{ border: 0, margin: 0, padding: 0, display: 'contents' }}
          >
            {secondaryAction}
          </fieldset>
        </div>
      </section>
    </>
  )
}
