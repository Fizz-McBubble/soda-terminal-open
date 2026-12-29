import { Link } from 'react-router-dom'
import { useI18n } from '../i18n'
import { playerResultMessage } from './scannerAssistantStatePresentation'
import type { Dispatch, KeyboardEvent, ReactNode, RefObject, SetStateAction } from 'react'
import type { LoadedFormalImportCurrent } from './formalDiscImportCurrent'

export function FormalImportUnavailable({
  embedded,
  current,
  secondaryAction,
}: {
  embedded: boolean
  current: { bindingError?: string } | null | undefined
  secondaryAction?: ReactNode
}) {
  const { locale } = useI18n()
  const isEn = locale === 'en'
  if (current === undefined)
    return (
      <div className={embedded ? 'scanner-inline-import' : 'page-stack'}>
        <p role="status">{isEn ? 'Loading the local Soda account…' : '正在读取本机 Soda 账户…'}</p>
      </div>
    )
  return (
    <div className={embedded ? 'scanner-inline-import' : 'page-stack data-center-page'}>
      {!embedded ? (
        <header className="workflow-header">
          <h1 id="formal-import-heading">{isEn ? 'Import Drive Discs' : '导入驱动盘'}</h1>
        </header>
      ) : null}
      <p role="alert" className="danger-note">
        {current
          ? playerResultMessage(current.bindingError ?? '', locale)
          : isEn
            ? 'Create or select a local Soda account before reading or changing Drive Discs.'
            : '请先创建或选择本机 Soda 账户；尚未读取或改动驱动盘资料。'}
      </p>
      {current &&
        (embedded && secondaryAction ? (
          secondaryAction
        ) : (
          <Link className="button button--primary" to="/system/scanner">
            {isEn ? 'Return to Scan & Import' : '返回扫描页重新确认'}
          </Link>
        ))}
    </div>
  )
}

export function FormalImportStatus({
  current,
  embedded,
  message,
  error,
}: {
  current: LoadedFormalImportCurrent
  embedded: boolean
  message: string
  error: boolean
}) {
  const { locale } = useI18n()
  const isEn = locale === 'en'
  return (
    <>
      {!embedded ? (
        <header className="workflow-header">
          <h1 id="formal-import-heading">
            {current.batch
              ? isEn
                ? 'Review scan results'
                : '检查扫描结果'
              : isEn
                ? 'Import Drive Discs'
                : '导入驱动盘'}
          </h1>
          <p>
            {current.batch
              ? isEn
                ? `Check the scan results and what will change in “${current.account.displayName}” before importing.`
                : `请核对扫描结果，以及导入后“${current.account.displayName}”的仓库变化。`
              : isEn
                ? 'Only Drive Discs in the selected local Soda account will change. Check the results, then confirm the import to update your inventory.'
                : '仅更新所选本机 Soda 账户的驱动盘。检查通过并确认导入后才会更新仓库。'}
          </p>
        </header>
      ) : null}
      {message && (
        <p
          className={error ? 'danger-note' : 'safe-note'}
          role={error ? 'alert' : 'status'}
          aria-live="polite"
        >
          {isEn ? playerResultMessage(message, locale) : message}
        </p>
      )}
    </>
  )
}

export function FormalImportFileDropzone({
  current,
  dropActive,
  setDropActive,
  fileInputRef,
  busy,
  chooseFile,
}: {
  current: LoadedFormalImportCurrent
  dropActive: boolean
  setDropActive: Dispatch<SetStateAction<boolean>>
  fileInputRef: RefObject<HTMLInputElement | null>
  busy: boolean
  chooseFile: (file: File | undefined) => void
}) {
  const { locale } = useI18n()
  const isEn = locale === 'en'
  return (
    <section className="panel" aria-labelledby="formal-source-heading">
      <h2 id="formal-source-heading">{isEn ? 'Choose a scan result' : '选择识别结果'}</h2>
      <p>
        {isEn ? (
          `Target account: ${current.account.displayName}. Current Drive Discs: ${current.binding.baselineDiscCount}.`
        ) : (
          <>
            目标账户：{current.account.displayName}。替换前仓库：{current.binding.baselineDiscCount}{' '}
            张。
          </>
        )}
      </p>
      <div
        className={`file-dropzone${dropActive ? ' file-dropzone--active' : ''}`}
        role="button"
        tabIndex={0}
        aria-describedby="formal-dropzone-note"
        onClick={() => fileInputRef.current?.click()}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault()
            fileInputRef.current?.click()
          }
        }}
        onDragEnter={(event) => {
          event.preventDefault()
          setDropActive(true)
        }}
        onDragOver={(event) => event.preventDefault()}
        onDragLeave={() => setDropActive(false)}
        onDrop={(event) => {
          event.preventDefault()
          setDropActive(false)
          chooseFile(event.dataTransfer.files?.[0])
        }}
      >
        <strong>
          {dropActive
            ? isEn
              ? 'Release to load the JSON file'
              : '松开以载入 JSON'
            : isEn
              ? 'Drop a JSON file or choose a file'
              : '拖拽 JSON 到这里，或点击选择文件'}
        </strong>
        <span id="formal-dropzone-note" aria-live="polite">
          {isEn
            ? 'Choose the JSON file exported by Screen Scan. Review the result before confirming the import.'
            : '选择画面扫描导出的结果文件（.json）；载入后仍需检查并确认更新。'}
        </span>
        <input
          ref={fileInputRef}
          className="visually-hidden"
          type="file"
          accept=".json,application/json"
          disabled={busy}
          onClick={(event) => event.stopPropagation()}
          onChange={(event) => chooseFile(event.target.files?.[0])}
        />
      </div>
    </section>
  )
}
export function FormalImportHandoff({
  current,
  readyForPreflight,
  readyForConfirmation,
  busy,
  embedded,
  secondaryAction,
  confirmationTriggerRef,
  onRunPreflight,
  onOpenConfirmation,
}: {
  current: LoadedFormalImportCurrent
  readyForPreflight: boolean
  readyForConfirmation: boolean
  busy: boolean
  embedded: boolean
  secondaryAction?: ReactNode
  confirmationTriggerRef: RefObject<HTMLButtonElement | null>
  onRunPreflight: () => void
  onOpenConfirmation: () => void
}) {
  const { locale } = useI18n()
  const isEn = locale === 'en'
  const runPreflight = onRunPreflight,
    openConfirmation = onOpenConfirmation
  if (!current.batch) return null
  return (
    <section className="formal-import-handoff" aria-labelledby="formal-source-heading">
      <header className="formal-import-handoff__summary">
        <div className="formal-import-handoff__title">
          <h2 id="formal-source-heading">
            {readyForPreflight
              ? isEn
                ? 'Scan results passed the checks'
                : '识别结果已通过'
              : isEn
                ? 'Scan results need review'
                : '识别结果仍需处理'}
          </h2>
          <p>
            {readyForPreflight
              ? isEn
                ? `Verified Drive Discs: ${current.summary.ready}. No pending or invalid records.`
                : `${current.summary.ready} 张驱动盘均已可靠识别，没有待处理或无效记录。`
              : isEn
                ? 'Resolve the flagged records before updating the inventory. The import requires all records to pass.'
                : '当前结果还不能更新仓库；未通过的记录不会被跳过。'}
          </p>
        </div>
        <dl
          className="formal-import-handoff__metrics"
          aria-label={isEn ? 'Scan result overview' : '识别结果总览'}
        >
          <div>
            <dt>{isEn ? 'Scanned' : '本次识别'}</dt>
            <dd>{current.items.length}</dd>
          </div>
          <div>
            <dt>{isEn ? 'Verified' : '已可靠识别'}</dt>
            <dd>{current.summary.ready}</dd>
          </div>
          <div>
            <dt>{isEn ? 'Needs review' : '待处理'}</dt>
            <dd>{current.summary.needsReview}</dd>
          </div>
          <div>
            <dt>{isEn ? 'Invalid' : '无效'}</dt>
            <dd>{current.summary.invalid}</dd>
          </div>
        </dl>
        <div
          className="formal-import-handoff__impact"
          aria-label={isEn ? 'Account impact' : '账户影响'}
        >
          <span>{isEn ? 'Scope of confirmed import' : '检查通过后的导入范围'}</span>
          <strong>{current.account.displayName}</strong>
          <b>
            {isEn
              ? `S-Rank Drive Discs ready for review: ${current.items.length}`
              : `${current.items.length} 张 S 级驱动盘待导入`}
          </b>
          <small>
            {isEn
              ? 'Confirmed S-Rank records will be replaced. Other ranks and unknown ranks will be kept.'
              : '只替换已确认的 S 级记录；A/B 级和品质未确认记录保留'}
          </small>
        </div>
      </header>
      <div className="formal-import-handoff__action">
        <div>
          <strong>{isEn ? 'Account has not been updated' : '尚未更新账户'}</strong>
          <p>
            {readyForConfirmation
              ? isEn
                ? 'The checks passed. Review the final confirmation to choose whether to import.'
                : '检查已通过。下一步会先打开最终确认，不会自动导入。'
              : readyForPreflight
                ? isEn
                  ? `The next step checks these ${current.items.length} records again. Confirm the import once they pass.`
                  : `下一步只重新检查这 ${current.items.length} 张记录；通过后仍需你最终确认。`
                : isEn
                  ? 'Return to the scanner to correct the result. Your account inventory is still unchanged.'
                  : '请先返回扫描页修正结果；当前账户仍保持原样。'}
          </p>
        </div>
        {readyForPreflight && current.batch.reviewState.preflight !== 'complete' && (
          <button
            className="button button--primary"
            type="button"
            disabled={busy}
            onClick={() => void runPreflight()}
          >
            {isEn ? 'Check again and continue' : '重新检查并继续'}
          </button>
        )}
        {readyForConfirmation && (
          <button
            ref={confirmationTriggerRef}
            className="button button--primary"
            type="button"
            disabled={busy}
            onClick={() => void openConfirmation()}
          >
            {embedded
              ? isEn
                ? 'Confirm Drive Disc import'
                : '确认导入驱动盘'
              : isEn
                ? 'Review import confirmation'
                : '查看更新确认'}
          </button>
        )}
        {!readyForPreflight &&
          (embedded && secondaryAction ? (
            secondaryAction
          ) : (
            <Link className="button button--primary" to="/system/scanner">
              {isEn ? 'Return to Scan & Import' : '返回扫描页处理'}
            </Link>
          ))}
      </div>
    </section>
  )
}
export function FormalImportConfirmationDialog({
  current,
  dialogRef,
  cancelRef,
  busy,
  error,
  onClose,
  onConfirm,
  onKeyDown,
}: {
  current: LoadedFormalImportCurrent
  dialogRef: RefObject<HTMLElement | null>
  cancelRef: RefObject<HTMLButtonElement | null>
  busy: boolean
  error?: string | null
  onClose: () => void
  onConfirm: () => void
  onKeyDown: (event: KeyboardEvent<HTMLElement>) => void
}) {
  const { locale } = useI18n()
  const isEn = locale === 'en'
  const closeConfirmation = onClose,
    confirmImport = onConfirm,
    containDialogFocus = onKeyDown
  return (
    <div className="modal-backdrop" role="presentation">
      <section
        ref={dialogRef}
        className="panel modal-panel"
        role="dialog"
        aria-modal="true"
        aria-busy={busy}
        aria-labelledby="replace-discs-heading"
        onKeyDown={containDialogFocus}
      >
        <h2 id="replace-discs-heading">
          {isEn
            ? `Update S-Rank Drive Discs in “${current.account.displayName}”?`
            : `更新“${current.account.displayName}”的 S 级驱动盘？`}
        </h2>
        <p>
          {isEn
            ? `Current Drive Discs across all ranks: ${current.binding.baselineDiscCount}. Scanned: ${current.items.length}. Unique results: ${new Set(current.items.map((item) => item.sourceIdentity)).size}. Ready to import: ${current.summary.ready}.`
            : `当前已记录驱动盘：${current.binding.baselineDiscCount} 张（含其他品质）；本次扫描：${current.items.length} 条；去重后：${new Set(current.items.map((item) => item.sourceIdentity)).size}；可导入：${current.summary.ready}。`}
        </p>
        <p className={'danger-note'}>
          {isEn
            ? 'Only confirmed S-Rank discs will be replaced. Matching discs keep their local marks and stay in saved plans. A/B-Rank discs and discs with an unknown rank are kept. Check Import History in Scan & Import to see if you can undo this import.'
            : '确认后只替换该账户已确认的 S 级驱动盘。匹配到的旧盘会保留本地标记，已保存的方案仍可使用这些盘。A/B 级和品质未确认记录保留。导入后可在「扫描与导入」的「导入记录」查看是否能撤销。'}
        </p>
        {error ? (
          <p className="danger-note" role="alert">
            {isEn ? playerResultMessage(error, locale) : error}
          </p>
        ) : null}
        <div className="management-actions">
          <button
            ref={cancelRef}
            className="button button--quiet"
            type="button"
            disabled={busy}
            onClick={closeConfirmation}
          >
            {isEn ? 'Cancel' : '取消'}
          </button>
          <button
            className={'button button--danger'}
            type="button"
            disabled={busy}
            onClick={() => void confirmImport()}
          >
            {busy
              ? isEn
                ? 'Updating the inventory…'
                : '正在更新仓库…'
              : error
                ? isEn
                  ? 'Check again'
                  : '重新检查'
                : isEn
                  ? 'Confirm inventory update'
                  : '确认更新仓库'}
          </button>
        </div>
      </section>
    </div>
  )
}
