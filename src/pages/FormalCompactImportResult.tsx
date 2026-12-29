import type { ReactNode } from 'react'
import { useI18n } from '../i18n'
import { playerResultMessage } from './scannerAssistantStatePresentation'

export function FormalCompactImportResult({
  forMarking = false,
  accountName,
  baselineCount,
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
  return (
    <>
      {returnToMarks && (
        <strong className="scanner-workbench__mark-result" role="status">
          {isEn
            ? 'Scan saved. Go back to the open marking window to check positions. No need to import again.'
            : '结果已暂存，回到原补标窗口复核盘位即可，无需再次导入。'}
        </strong>
      )}
      <p>
        {isEn
          ? 'Import replaces confirmed S-Rank Drive Discs in this account. Other ranks and discs with an unknown rank are kept. Export a backup if you want to keep the previous inventory.'
          : '导入会替换此账户已确认的 S 级驱动盘；A/B 级及品质未确认的记录会保留。需要保留原资料时，请先导出备份。'}
      </p>
      <section
        className="scanner-inline-import scanner-dialog-import"
        aria-label={isEn ? 'Scan result and import' : '扫描结果与导入'}
        aria-busy={busy}
      >
        <div className="scanner-dialog-import__impact">
          <div>
            <span>{isEn ? 'Target account' : '目标账户'}</span>
            <strong>{accountName}</strong>
          </div>
          <b>{isEn ? `S-Rank Drive Discs: ${count}` : `${count} 张 S 级驱动盘`}</b>
        </div>
        <p>
          {isEn
            ? `Existing Drive Discs: ${baselineCount}. This result contains ${count} S-Rank discs. Confirming import replaces the account's confirmed S-Rank records and keeps A, B, and unknown ranks. Matching discs keep their local marks and stay in saved plans. Other accounts and Agent progression are unchanged.`
            : `当前账户已记录 ${baselineCount} 张驱动盘。本次结果包含 ${count} 张 S 级驱动盘；检查通过并确认后，只替换该账户已确认的 S 级记录，A/B 级和品质未确认记录保留。匹配到的旧盘会保留本地标记，已保存的方案仍可使用这些盘。其他账户与代理人资料不变。`}
        </p>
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
            {isEn ? 'Checking the result. No data has been imported.' : '正在检查结果；尚未导入。'}
          </p>
        ) : null}
        <div className="scanner-dialog-import__actions">
          <button
            className={returnToMarks ? 'button button--quiet' : 'button button--primary'}
            type="button"
            disabled={!ready || busy}
            onClick={onImport}
          >
            {busy && ready ? (isEn ? 'Importing…' : '正在导入') : isEn ? 'Import' : '导入'}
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
