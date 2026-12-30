import { useI18n, type AppLocale } from '../i18n'
import { scannerImportFailureCopy } from './scannerImportFailureCopy'
import { FormalImportSuccess } from './FormalImportSuccess'
import {
  FormalImportUnavailable,
  FormalImportStatus,
  FormalImportFileDropzone,
  FormalImportHandoff,
  FormalImportConfirmationDialog,
} from './formalDiscImportSections'
import { loadFormalImportCurrent } from './formalDiscImportCurrent'
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { flushSync } from 'react-dom'
import { Navigate } from 'react-router-dom'
import { FormalDiscImportPageSuccess } from './FormalDiscImportPageSuccess'
import './formal-disc-import.css'
import {
  publicScannerDriveDiscData,
  publicScannerSetIdentities,
} from '../application/publicScannerCatalog'
import {
  armAccountScanReviewImport,
  preflightAccountScanReviewBatch,
  replaceReadyAccountScanStaging,
  stageAccountPaddleScanImport,
} from '../db/accountScanImport'
import { database } from '../db/databaseCore'
import { isLegacyScanImportBatch } from '../domain/scanImportStaging'
import { clearScannerTargetAccountBinding } from '../scanner/targetAccountBinding'
import { beginUsageOperation } from '../usageStatistics/client'
import type { ScannerAssistantSnapshot } from '../scanner/runtime'
import { ScannerImportReviewFeedback } from './ScannerImportReviewFeedback'
import { FormalCompactImportResult } from './FormalCompactImportResult'
import { useCompactImportPreflight } from './useCompactImportPreflight'
import { containImportDialogFocus } from './formalImportDialogFocus'
import {
  computeImportIncrementalRecap,
  type ImportIncrementalRecap,
} from '../application/importIncrementalRecap'

type ImportState = {
  mode: 'idle' | 'success' | 'error'
  message: string | Record<AppLocale, string>
  committed?: boolean
}

export function FormalDiscImportPage({
  embedded = false,
  compact = false,
  onImportSuccess,
  onError,
  secondaryAction: providedSecondaryAction,
  diagnosticFeedback,
  scannerSnapshot,
}: {
  embedded?: boolean
  compact?: boolean
  onImportSuccess?: (imported: number, recap?: ImportIncrementalRecap) => void
  onError?: (issueCode: 'scan_import_failed' | 'scan_file_invalid', message: string) => void
  secondaryAction?: ReactNode
  diagnosticFeedback?: ReactNode
  scannerSnapshot?: ScannerAssistantSnapshot
} = {}) {
  const secondaryAction = diagnosticFeedback ? (
    <>
      {providedSecondaryAction}
      {diagnosticFeedback}
    </>
  ) : (
    providedSecondaryAction
  )
  const searchParams = new URLSearchParams(window.location.search)
  const successSampleMode = import.meta.env.DEV && searchParams.get('successSample') === '400'
  const [revision, setRevision] = useState(0)
  const [state, setState] = useState<ImportState>({ mode: 'idle', message: '' })
  const { locale } = useI18n()
  const statusMessage = typeof state.message === 'string' ? state.message : state.message[locale]
  const [stateKey, setStateKey] = useState('')
  const [busy, setBusy] = useState(false)
  const importPendingRef = useRef(false)
  const preflightPendingRef = useRef(false)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [dropActive, setDropActive] = useState(false)
  const cancelRef = useRef<HTMLButtonElement>(null)
  const confirmationTriggerRef = useRef<HTMLButtonElement>(null)
  const successHeadingRef = useRef<HTMLHeadingElement>(null)
  const dialogRef = useRef<HTMLElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const onImportSuccessRef = useRef(onImportSuccess)
  const reportedImportTotalRef = useRef<number | null>(null)
  useEffect(() => {
    onImportSuccessRef.current = onImportSuccess
  }, [onImportSuccess])
  const current = useLiveQuery(
    () => loadFormalImportCurrent(successSampleMode),
    [revision, successSampleMode],
  )
  const preflightKey =
    current && !('bindingError' in current)
      ? JSON.stringify([
          current.account.id,
          current.batch?.id,
          current.batch?.reviewState.revision,
          current.batch?.manifest?.payloadHash,
          current.resultFileHandle,
        ])
      : ''
  const currentImportError = state.mode === 'error' && stateKey === preflightKey

  const expectedTotal =
    current && !('bindingError' in current)
      ? (current.batch?.manifest?.expectedTotal ??
        (current.batch && isLegacyScanImportBatch(current.batch) ? current.batch.total : null))
      : null
  const readyForPreflight =
    current !== undefined &&
    current !== null &&
    !('bindingError' in current) &&
    expectedTotal !== null &&
    current.items.length === expectedTotal &&
    new Set(current.items.map((item) => item.sourceIdentity)).size === expectedTotal &&
    current.summary.needsReview === 0 &&
    !current.summary.invalid &&
    !current.summary.duplicate
  const readyForConfirmation =
    readyForPreflight &&
    !currentImportError &&
    current?.summary.ready === expectedTotal &&
    current.summary.needsReview === 0 &&
    current.batch?.reviewState.preflight === 'complete' &&
    current.batch.reviewState.preflightRevision === current.batch.reviewState.revision
  const completedImportedTotal = (() => {
    if (
      current === undefined ||
      current === null ||
      'bindingError' in current ||
      expectedTotal === null ||
      !current.batch
    )
      return null
    const importedAudit = (current.batch.importHistory ?? [])
      .filter((event) => event.action === 'imported')
      .at(-1)
    const formalSDiscCount =
      typeof (current as { sDiscs?: number }).sDiscs === 'number'
        ? (current as { sDiscs: number }).sDiscs
        : current.discs
    return current.items.length === expectedTotal &&
      current.summary.imported === expectedTotal &&
      formalSDiscCount === expectedTotal &&
      importedAudit?.importedCount === expectedTotal &&
      importedAudit?.skippedCount === 0
      ? expectedTotal
      : null
  })()
  const latestPreflightKey = useRef(preflightKey)
  useLayoutEffect(() => {
    latestPreflightKey.current = preflightKey
  }, [preflightKey])
  useCompactImportPreflight(
    preflightKey,
    embedded &&
      compact &&
      readyForPreflight &&
      !currentImportError &&
      !readyForConfirmation &&
      completedImportedTotal === null,
    busy,
    runPreflight,
  )

  useEffect(() => {
    if (dialogOpen) cancelRef.current?.focus()
  }, [dialogOpen])

  useEffect(() => {
    if (
      successSampleMode ||
      completedImportedTotal !== null ||
      (state.mode === 'success' && state.committed)
    )
      successHeadingRef.current?.focus()
  }, [completedImportedTotal, state.committed, state.message, state.mode, successSampleMode])

  useEffect(() => {
    if (
      embedded &&
      completedImportedTotal !== null &&
      reportedImportTotalRef.current !== completedImportedTotal
    ) {
      reportedImportTotalRef.current = completedImportedTotal
      try {
        onImportSuccessRef.current?.(completedImportedTotal)
      } catch {
        // The persisted proof already establishes a successful import.
      }
    }
  }, [completedImportedTotal, embedded])

  function closeConfirmation(force = false) {
    if (importPendingRef.current && !force) return
    flushSync(() => setDialogOpen(false))
    confirmationTriggerRef.current?.focus()
  }

  async function loadStaging(file: File | undefined) {
    if (!file || !current || 'bindingError' in current) return
    if (!file.name.toLowerCase().endsWith('.json')) {
      setState({ mode: 'error', message: '请选择 .json 格式的扫描结果。' })
      onError?.('scan_file_invalid', '请选择 .json 格式的扫描结果。')
      return
    }
    setBusy(true)
    setState({ mode: 'idle', message: '' })
    try {
      const result = await stageAccountPaddleScanImport(
        current.account.id,
        JSON.parse(await file.text()),
      )
      setState({
        mode: 'success',
        message: result.staged
          ? `已载入 ${result.summary.total} 条扫描结果；尚未检查或导入。`
          : `本机账户已保存这次扫描的 ${result.summary.total} 条结果，原记录未覆盖。`,
      })
      setRevision((value) => value + 1)
    } catch (error) {
      onError?.('scan_file_invalid', '无法载入这份扫描结果，请重新选择有效的 JSON 文件。')
      setState({
        mode: 'error',
        message: scannerImportFailureCopy(error, 'file'),
      })
    } finally {
      setBusy(false)
    }
  }

  async function runPreflight() {
    if (
      preflightPendingRef.current ||
      importPendingRef.current ||
      !current ||
      'bindingError' in current ||
      !current.batch ||
      !publicScannerDriveDiscData
    )
      return
    preflightPendingRef.current = true
    const checkedKey = preflightKey
    setStateKey(checkedKey)
    setBusy(true)
    setState({ mode: 'idle', message: '' })
    try {
      const result = await preflightAccountScanReviewBatch(
        current.account.id,
        current.batch.id,
        {
          driveDiscSets: publicScannerDriveDiscData.driveDiscSets,
          driveDiscSetIdentities: publicScannerSetIdentities,
          rules: publicScannerDriveDiscData.rules,
          dataVersion: publicScannerDriveDiscData.dataVersion,
        },
        database,
        current.batch.reviewState.revision,
      )
      if (latestPreflightKey.current !== checkedKey) return
      if (!result.complete)
        onError?.('scan_import_failed', '检查未通过，请返回准备步骤重新扫描；账户仓库尚未更新。')
      setState({
        mode: result.complete ? 'success' : 'error',
        message: result.complete
          ? `重新检查通过：${expectedTotal} 条可导入；尚未导入。`
          : `检查未通过：${result.needsReview} 条待处理，暂不能更新仓库。`,
      })
      setRevision((value) => value + 1)
    } catch (error) {
      if (latestPreflightKey.current !== checkedKey) return
      onError?.('scan_import_failed', '重新检查失败，请重试；账户仓库尚未更新。')
      setState({
        mode: 'error',
        message: scannerImportFailureCopy(error, 'check'),
      })
    } finally {
      preflightPendingRef.current = false
      setBusy(false)
    }
  }

  async function openConfirmation() {
    if (!readyForConfirmation) return
    setDialogOpen(true)
  }

  async function confirmImport() {
    if (
      importPendingRef.current ||
      !readyForConfirmation ||
      !current ||
      'bindingError' in current ||
      !current.batch ||
      !publicScannerDriveDiscData
    )
      return
    importPendingRef.current = true
    setStateKey(preflightKey)
    setBusy(true)
    const finishUsage = beginUsageOperation('disc_import')
    try {
      let beforeDiscs = null
      try {
        beforeDiscs =
          (await database.accountDriveDiscs
            ?.where?.('accountId')
            ?.equals?.(current.account.id)
            ?.toArray?.()) ?? null
      } catch {
        beforeDiscs = null
      }
      await armAccountScanReviewImport(current.account.id, current.batch.id, database)
      const result = await replaceReadyAccountScanStaging(
        current.account.id,
        current.batch.id,
        {
          driveDiscSets: publicScannerDriveDiscData.driveDiscSets,
          driveDiscSetIdentities: publicScannerSetIdentities,
          rules: publicScannerDriveDiscData.rules,
          dataVersion: publicScannerDriveDiscData.dataVersion,
          gameDataVersion: publicScannerDriveDiscData.dataVersion,
        },
        'replace_current_account_discs',
        database,
      )
      let recap: ImportIncrementalRecap | undefined
      if (beforeDiscs) {
        try {
          const afterDiscs =
            (await database.accountDriveDiscs
              ?.where?.('accountId')
              ?.equals?.(current.account.id)
              ?.toArray?.()) ?? null
          if (afterDiscs) {
            recap = computeImportIncrementalRecap(
              { discs: beforeDiscs, roster: null },
              { discs: afterDiscs, roster: null },
            )
          }
        } catch {
          recap = undefined
        }
      }
      finishUsage('success')
      try {
        clearScannerTargetAccountBinding()
      } catch {
        // A browser storage failure cannot undo the committed transaction.
      }
      closeConfirmation(true)
      setState({
        mode: 'success',
        message: `已更新“${current.account.displayName}”的 ${result.imported} 张驱动盘`,
        committed: true,
      })
      reportedImportTotalRef.current = result.imported
      try {
        if (recap) onImportSuccess?.(result.imported, recap)
        else onImportSuccess?.(result.imported)
      } catch {
        // Preserve the successful result if a parent presentation fails.
      }
      setRevision((value) => value + 1)
    } catch (error) {
      finishUsage('failure')
      onError?.('scan_import_failed', '更新失败，请重试或返回准备步骤；账户仓库未改动。')
      setState({
        mode: 'error',
        message: scannerImportFailureCopy(error, 'import'),
      })
    } finally {
      importPendingRef.current = false
      setBusy(false)
    }
  }

  function chooseFile(file: File | undefined) {
    void loadStaging(file)
  }

  if (successSampleMode)
    return (
      <FormalImportSuccess
        headingRef={successHeadingRef}
        message="已更新 400 张驱动盘；其他账户、代理人、邦布、音擎和备份未改动。"
      />
    )

  if (state.mode === 'success' && state.committed)
    return embedded ? (
      <FormalDiscImportPageSuccess headingRef={successHeadingRef} heading={statusMessage} />
    ) : (
      <Navigate replace to="/assets/discs" />
    )

  if (current == null || 'bindingError' in current)
    return (
      <FormalImportUnavailable
        embedded={embedded}
        current={current}
        secondaryAction={secondaryAction}
      />
    )

  if (completedImportedTotal !== null)
    return embedded ? (
      <FormalDiscImportPageSuccess
        headingRef={successHeadingRef}
        heading={`已更新“${current.account.displayName}”的 ${completedImportedTotal} 张驱动盘`}
      />
    ) : (
      <Navigate replace to="/assets/discs" />
    )

  if (current.summary.needsReview || current.summary.invalid || current.summary.duplicate)
    return embedded ? (
      <ScannerImportReviewFeedback
        key={current.batch?.id}
        current={current}
        snapshot={scannerSnapshot}
        secondaryAction={providedSecondaryAction}
      />
    ) : (
      <Navigate
        replace
        to="/system/scanner"
        state={{
          scanImportBlocked: true,
          reason: '部分驱动盘未通过检查；尚未导入。请查看扫描结果并反馈问题。',
        }}
      />
    )

  if (embedded && compact)
    return (
      <>
        <FormalCompactImportResult
          forMarking={searchParams.get('guide') === 'mark-order'}
          accountName={current.account.displayName}
          baselineCount={current.binding.baselineDiscCount}
          currentSCount={current.sDiscs}
          count={current.items.length}
          ready={readyForConfirmation}
          complete={readyForPreflight}
          busy={busy}
          error={currentImportError}
          message={statusMessage}
          secondaryAction={secondaryAction}
          onImport={() => void confirmImport()}
          onRetry={() => void runPreflight()}
        />
      </>
    )

  return (
    <div
      className={embedded ? 'scanner-inline-import' : 'page-stack data-center-page'}
      aria-labelledby={embedded ? 'formal-source-heading' : 'formal-import-heading'}
    >
      <FormalImportStatus
        current={current}
        embedded={embedded}
        message={dialogOpen && currentImportError ? '' : statusMessage}
        error={state.mode === 'error'}
      />
      {!current.batch ? (
        <FormalImportFileDropzone
          current={current}
          dropActive={dropActive}
          setDropActive={setDropActive}
          fileInputRef={fileInputRef}
          busy={busy}
          chooseFile={chooseFile}
        />
      ) : (
        <FormalImportHandoff
          current={current}
          readyForPreflight={readyForPreflight}
          readyForConfirmation={readyForConfirmation}
          busy={busy}
          embedded={embedded}
          secondaryAction={secondaryAction}
          confirmationTriggerRef={confirmationTriggerRef}
          onRunPreflight={() => void runPreflight()}
          onOpenConfirmation={() => void openConfirmation()}
        />
      )}
      {dialogOpen && (
        <FormalImportConfirmationDialog
          current={current}
          dialogRef={dialogRef}
          cancelRef={cancelRef}
          busy={busy}
          error={currentImportError ? statusMessage : null}
          onClose={() => closeConfirmation()}
          onConfirm={() => {
            if (currentImportError) {
              closeConfirmation()
              void runPreflight()
            } else {
              void confirmImport()
            }
          }}
          onKeyDown={(event) =>
            containImportDialogFocus(event, dialogRef.current, closeConfirmation)
          }
        />
      )}
    </div>
  )
}
