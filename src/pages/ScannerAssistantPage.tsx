import { AutomaticFeedbackPreference } from './AutomaticFeedbackPreference'
import { useScannerActions, useScannerFailureDelivery } from './useScannerActions'

import { readLocalInput, localInputIssue } from './scannerLocalDataFile'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { SodaPlatter } from '../components/SodaPlatter'
import { CaptureMark } from './CaptureMark'
import { JsonFilePicker } from '../components/JsonFilePicker'
import { F5ScannerGoldenView } from '../components/F5GoldenViews'
import { JsonFileDropTarget } from '../components/JsonFileDropTarget'
import { assessScannerAssistantInput } from '../scanner/assistant'
import { initialDistributionSnapshot, scannerDistributionManifest } from '../scanner/distribution'
import { useScannerAssistantRuntime } from '../scanner/runtimeHooks'
import { useScannerHelperAction } from '../scanner/runtimeHelperVersion'
import { useScannerFailureDiagnostic } from '../scanner/scanFeedback'
import { ScannerDiagnosticFeedback } from './ScannerDiagnosticFeedback'
import { ScannerInstallerAction } from './ScannerInstallerAction'
import { ScannerAccountGate, type ScannerAccounts } from './ScannerAccountHydrationGate'
import {
  scannerInstallerVersion,
  saveCompletedScannerImport,
  getCompletedScannerImportCount,
  shouldPrepareAnotherScannerRun,
  getScannerPreparationBody,
  playerResultMessage,
  getScannerPresentedStateCopy,
  getScannerStateCopy,
  readCompletedScannerImport,
  completedScannerImportKey,
  type CompletedScannerImport,
} from './scannerAssistantStatePresentation'
import { AssetQuickReadController } from './AssetQuickReadController'
import { assetQuickReadSupportsGameVersion } from '../assetQuickRead/distribution'
import { currentGameDataSelection } from '../gameDataPacks/currentGameDataSelection'
import { AssetCaptureMethodsNotice, AssetCaptureRiskNotice } from './AssetCaptureMethodsNotice'
import { getBangbooName } from '../i18n/localizedRosterNames'
import { ScannerTargetAccountPicker } from './ScannerTargetAccountPicker'
import { ScannerNewAccountForm } from './ScannerNewAccountForm'
import { ScannerTargetAccountSummary } from './ScannerTargetAccountSummary'
import { PrepareChecklist } from './ScannerPrepareChecklist'
import { ScannerResumeAction } from './ScannerPreparationControls'
import { ScannerGuide } from './ScannerGuide'
import { ScannerMethodGuide, ScannerWorkbenchNavigation } from './ScannerWorkbenchGuides'
import { ScannerMethodSteps } from './ScannerMethodSteps'
import { VisualEntityImage } from '../components/VisualEntityImage'
import { ScannerImportHistory, ScannerUndoImportAction } from './ScannerImportHistory'
import { ScannerFileReview } from './ScannerAssistantPage.fileReview'
import { partialScanWarning } from './scannerImportFailureCopy'
import { focusScannerWorkspaceTarget, navigateScannerWorkspace } from './scannerWorkbenchNavigation'
import { ScannerHandoffSection } from './ScannerHandoffSection'
import { ScannerCompletedSummary } from './ScannerCompletedSummary'
import { ScannerZodImport } from './ScannerZodImport'
import { ScannerPrepareSection } from './ScannerPrepareSection'
import { ImportIncrementalRecap } from '../components/ImportIncrementalRecap'
import type { ImportIncrementalRecap as ImportIncrementalRecapData } from '../application/importIncrementalRecap'
import { createPrepareChecks } from './scannerPrepareChecks'
import { ScannerScanningSection } from './ScannerScanningSection'
import { useScannerTargetBinding } from './useScannerTargetBinding'
import { useScannerJsonReadIdentity } from './useScannerJsonReadIdentity'

import { useForwardLocalDataFile } from '../application/useLocalDataFileHandoff'
import { useScannerDataFileHandoff } from '../scanner/useScannerDataFileHandoff'
import { setPublicScannerActiveAccount } from '../accounts/publicScannerAccountCreation'
import { database } from '../db/databaseCore'
import { useI18n } from '../i18n'
import './scanner-workbench.css'
import './scanner-workbench-interaction.css'
import './scanner-workbench-alignment.css'

export function ScannerAssistantPage() {
  return (
    <ScannerAccountGate>
      {(accountState, refreshAccounts) => (
        <HydratedScannerAssistantPage
          accountState={accountState}
          refreshAccounts={refreshAccounts}
        />
      )}
    </ScannerAccountGate>
  )
}

function HydratedScannerAssistantPage({
  accountState,
  refreshAccounts,
}: {
  accountState: ScannerAccounts
  refreshAccounts: () => void
}) {
  const { locale, t } = useI18n()
  const isEn = locale === 'en'
  const navigate = useNavigate()
  const [query] = useSearchParams()
  const markOrder = query.get('guide') === 'mark-order'
  // A narrow desktop window can still run both tools. Leave file import available everywhere.
  const handheld =
    /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  const { snapshot: runtimeSnapshot, commands } = useScannerAssistantRuntime()
  const [assessment, setAssessment] = useState(() => assessScannerAssistantInput({ kind: 'empty' }))
  const [selectedJson, setSelectedJson] = useState<File | null>(null)
  const [zodFile, setZodFile] = useState<{ input: unknown; key: number } | null>(null)
  const [zodSaving, setZodSaving] = useState(false)
  const [taskSource, setTaskSource] = useState<'scanner' | 'scan-file' | 'quick-read'>('scanner')
  const [filePending, setFilePending] = useState(false)
  const filePendingRef = useRef(false)
  const [creatingAccount, setCreatingAccount] = useState(false)
  const [selectingAccount, setSelectingAccount] = useState(false)
  const selectingAccountRef = useRef(false)
  const creatingAccountRef = useRef(false)
  const [selectedAccountId, setSelectedAccountId] = useState('')
  const [newAccountName, setNewAccountName] = useState('')
  const [accountMessage, setAccountMessage] = useState('')
  const [historyMode, setHistoryMode] = useState<'list' | 'scanner-confirm' | null>(null)
  const {
    actionFeedback,
    activeScanRef,
    failedCommand,
    actionIssueCode,
    actionPending,
    runScannerAction,
    connectScanner,
    stageFocusRequestedRef,
  } = useScannerActions(locale)
  const snapshot = useScannerHelperAction(runtimeSnapshot, actionIssueCode)

  const [inlineImportOpen, setInlineImportOpen] = useState(false)
  const [importedThisVisit, setImportedThisVisit] = useState(false)
  const [scannerImportRecap, setScannerImportRecap] = useState<ImportIncrementalRecapData | null>(
    null,
  )
  const [preparingAnotherScan, setPreparingAnotherScan] = useState(() =>
    shouldPrepareAnotherScannerRun(runtimeSnapshot),
  )
  const [completedImport, setCompletedImport] = useState<CompletedScannerImport | null>(
    readCompletedScannerImport,
  )
  const stageHeadingRef = useRef<HTMLHeadingElement>(null)

  const automaticResultChecksRef = useRef(new Set<string>())
  const distribution = snapshot.distribution ?? initialDistributionSnapshot
  const canOpenInstalledHelper =
    !snapshot.readiness.helperConnected &&
    snapshot.error?.diagnosticCode !== 'helper_incompatible' &&
    scannerDistributionManifest.runtime.releaseState !== 'not_published'
  const prepareGateReady = useMemo(
    () => createPrepareChecks(snapshot).every((check) => check.status === 'ready'),
    [snapshot],
  )
  const effectiveSelectedAccountId =
    selectedAccountId || accountState?.activeAccount?.id || accountState?.accounts[0]?.id || ''
  const selectedAccount = accountState?.accounts.find(
    (account) => account.id === effectiveSelectedAccountId,
  )
  const targetReady = Boolean(selectedAccount)
  const completedImportCount = getCompletedScannerImportCount(
    completedImport,
    importedThisVisit,
    snapshot,
    selectedAccount?.id,
  )

  useEffect(() => {
    if (
      !stageFocusRequestedRef.current ||
      snapshot.state === 'connecting' ||
      snapshot.state === 'checking' ||
      snapshot.state === 'awaiting_elevation'
    )
      return
    focusScannerWorkspaceTarget(stageHeadingRef.current, true)
    stageFocusRequestedRef.current = false
  }, [snapshot.state, stageFocusRequestedRef])

  const {
    binding: {
      targetBinding,
      setTargetBinding,
      frozenTargetValidation,
      frozenTargetIssue,
      completedBindingIssue,
      scanIdentityEvidence,
    },
    handoff: {
      handoffState,
      setHandoffState,
      discardDraftConfirmationOpen,
      setDiscardDraftConfirmationOpen,
      discardedCompletedResultHandle,
    },
    actions: {
      startPending,
      startBoundScan,
      createTargetAccount,
      returnToTargetSelection,
      handOffResult,
      discardIncompleteDraftAndRetry,
      repairCompletedBatchAndRetry,
      bindCompletedResultToSelectedAccount,
      handOffFallbackJson,
      canExportResult,
      exportResult,
      cancelResultRead: cancelScannerResultRead,
    },
  } = useScannerTargetBinding(
    {
      account: { accountState, refreshAccounts, selectedAccount, newAccountName, selectedJson },
      runtime: { snapshot, commands, runScannerAction, stageFocusRequestedRef },
      update: {
        setSelectedAccountId,
        setNewAccountName,
        setAccountMessage,
        setCompletedImport,
        setPreparingAnotherScan,
        setInlineImportOpen,
      },
    },
    locale,
  )

  const failureDiagnostic = useScannerFailureDiagnostic(
    snapshot,
    handoffState.status === 'error'
      ? (handoffState.issueCode ?? 'scan_import_handoff_failed')
      : accountMessage
        ? 'scanner_workspace_failed'
        : actionFeedback
          ? actionIssueCode
          : null,
  )
  useScannerFailureDelivery(
    activeScanRef,
    failedCommand,
    snapshot,
    failureDiagnostic,
    effectiveSelectedAccountId,
    handoffState.status === 'error' || Boolean(accountMessage) || taskSource !== 'scanner',
  )
  const { beginRead, cancelRead } = useScannerJsonReadIdentity({
    snapshot,
    effectiveSelectedAccountId,
    filePendingRef,
    setFilePending,
    setSelectedJson,
    setTaskSource,
    setHandoffState,
  })

  const forwardDataFile = useForwardLocalDataFile()

  async function inspectJson(
    file: File | undefined,
    inspectQuickFile: (file: File) => Promise<void>,
  ) {
    if (!file || scannerBusy) return
    cancelScannerResultRead()
    setAccountMessage('')
    const { requestId, signal, finish } = beginRead()
    setPreparingAnotherScan(true)
    setSelectedJson(null)
    setZodFile(null)
    try {
      const { kind, text, input } = await readLocalInput(file, signal)
      if (signal.aborted) return
      if (kind === 'zod') {
        setTaskSource('scanner')
        setAssessment(assessScannerAssistantInput({ kind: 'empty' }))
        setHandoffState({ status: 'idle' })
        setZodFile({ input, key: requestId })
        return
      }
      if (kind === 'account-backup') {
        forwardDataFile(file, 'account-backup')
        return
      }
      if (kind === 'asset-snapshot') {
        setTaskSource('quick-read')
        await inspectQuickFile(file)
        return
      }
      setTaskSource('scan-file')
      const next = assessScannerAssistantInput({ kind: 'json', name: file.name, text }, isEn)
      setAssessment(next)
      setPreparingAnotherScan(true)
      if (next.canHandOff) {
        setSelectedJson(file)
        setHandoffState({ status: 'idle' })
        if (targetReady) await handOffFallbackJson(file)
      } else
        setHandoffState({
          status: 'error',
          message:
            next.diagnostic.reason === 'partial_scan' ? partialScanWarning['zh-CN'] : next.message,
          issueCode: 'scan_file_invalid',
        })
    } catch (error) {
      if (signal.aborted) return
      setTaskSource('scan-file')
      setHandoffState({
        status: 'error',
        message: localInputIssue(error, isEn),
        issueCode: 'scan_file_invalid',
      })
    } finally {
      finish()
    }
  }

  const stateCopy = useMemo(
    () => getScannerStateCopy(snapshot, targetReady, prepareGateReady, locale),
    [prepareGateReady, snapshot, targetReady, locale],
  )

  const resultEligibleForFormalReview =
    snapshot.summary?.resultStatus === 'ready_for_review' ||
    snapshot.summary?.resultStatus === 'needs_review'
  const restartingAfterCompletedResult =
    snapshot.state === 'completed' &&
    Boolean(snapshot.summary?.resultFileHandle) &&
    discardedCompletedResultHandle === snapshot.summary?.resultFileHandle
  // Reconnecting can replay the old completion before its result handle is known.
  // Only an explicit new start leaves preparation, not a late helper snapshot.
  const preparingNewScan = preparingAnotherScan
  const showImportComplete =
    completedImportCount !== null &&
    !inlineImportOpen &&
    !restartingAfterCompletedResult &&
    !preparingNewScan
  useEffect(() => {
    const handle = snapshot.summary?.resultFileHandle
    if (
      snapshot.state !== 'completed' ||
      snapshot.summary?.resultStatus !== 'ready_for_review' ||
      snapshot.summary.needsReview !== 0 ||
      !handle ||
      !frozenTargetValidation.valid ||
      inlineImportOpen ||
      showImportComplete ||
      restartingAfterCompletedResult ||
      preparingNewScan ||
      handoffState.status !== 'idle' ||
      taskSource === 'quick-read'
    )
      return
    const key = JSON.stringify([
      snapshot.diagnostics?.reportId,
      handle,
      frozenTargetValidation.binding.accountId,
    ])
    if (automaticResultChecksRef.current.has(key)) return
    automaticResultChecksRef.current.add(key)
    void handOffResult()
  }, [
    snapshot,
    frozenTargetValidation,
    inlineImportOpen,
    showImportComplete,
    restartingAfterCompletedResult,
    preparingNewScan,
    handoffState.status,
    taskSource,
    handOffResult,
  ])
  const showPreparation =
    !showImportComplete &&
    !inlineImportOpen &&
    ([
      'unchecked',
      'connecting',
      'checking',
      'awaiting_elevation',
      'connection_failed',
      'ready',
    ].includes(snapshot.state) ||
      restartingAfterCompletedResult ||
      preparingNewScan)
  const visualState =
    snapshot.state === 'connection_failed'
      ? 'connection_failed'
      : restartingAfterCompletedResult || preparingNewScan
        ? 'ready'
        : snapshot.state === 'completed'
          ? completedBindingIssue
            ? 'review_required'
            : frozenTargetValidation.valid && resultEligibleForFormalReview
              ? 'import_ready'
              : 'completed'
          : snapshot.state
  const currentReceivingAccountName =
    selectedAccount?.displayName ?? (isEn ? 'No target account selected' : '尚未选择接收账户')
  const accountDisclosure = selectedAccount ? (
    <ScannerTargetAccountSummary
      account={selectedAccount}
      discCount={accountState?.discCounts.get(selectedAccount.id) ?? 0}
    />
  ) : null

  const renderInstaller = (connectionBlocked = false) => (
    <ScannerInstallerAction
      distribution={distribution}
      detectedInstallerVersion={scannerInstallerVersion(snapshot)}
      issueCode={snapshot.error?.diagnosticCode}
      onConnect={() => connectScanner(commands.retryConnection)}
      connectionBlocked={connectionBlocked}
    />
  )
  const installer = renderInstaller()

  const presentedStateCopy = getScannerPresentedStateCopy({
    locale,
    restartingAfterCompletedResult,
    preparingNewScan,
    selectedAccount: Boolean(selectedAccount),
    completedImportCount,
    snapshotState: snapshot.state,
    visualState,
    scanIdentityEvidenceValue: scanIdentityEvidence.value,
    currentReceivingAccountName,
    stateCopy,
  })

  const resultSummary = (
    <ScannerCompletedSummary snapshot={snapshot} completedImportCount={completedImportCount} />
  )

  const scannerBusy =
    zodSaving ||
    actionPending ||
    startPending ||
    handoffState.status === 'working' ||
    ['connecting', 'checking', 'awaiting_elevation', 'scanning', 'paused'].includes(snapshot.state)
  const scannerReviewPending =
    inlineImportOpen ||
    (snapshot.state === 'completed' &&
      !showImportComplete &&
      !preparingNewScan &&
      !restartingAfterCompletedResult)
  const hasScannerTask =
    startPending ||
    ['scanning', 'paused'].includes(snapshot.state) ||
    (scannerBusy && !actionPending) ||
    scannerReviewPending ||
    showImportComplete ||
    taskSource === 'scan-file' ||
    Boolean(
      !preparingNewScan &&
      snapshot.error &&
      (snapshot.diagnostics?.reportId ||
        (snapshot.state === 'connection_failed' && snapshot.readiness.helperConnected) ||
        snapshot.progress?.processed),
    )
  const renderScannerTask = (diagnosticFeedback?: ReactNode) => (
    <>
      <ScannerPrepareSection
        showPreparation={showPreparation}
        fallbackJson={null}
        taskOnly
        showImportComplete={showImportComplete}
        importedThisVisit={importedThisVisit}
        completedImportCount={completedImportCount}
        selectedAccount={selectedAccount}
        stageHeadingRef={stageHeadingRef}
        onReturnToTargetSelection={() => void returnToTargetSelection()}
        actionFeedback={null}
        snapshot={snapshot}
        diagnosticFeedback={diagnosticFeedback}
        undoAction={
          selectedAccount ? (
            <ScannerUndoImportAction
              accountId={selectedAccount.id}
              onOpen={() => setHistoryMode('scanner-confirm')}
            />
          ) : undefined
        }
        completionRecap={
          importedThisVisit && scannerImportRecap ? (
            <ImportIncrementalRecap recap={scannerImportRecap} />
          ) : undefined
        }
        restartingAfterCompletedResult={restartingAfterCompletedResult}
        preparingNewScan={preparingNewScan}
        inlineImportOpen={inlineImportOpen}
        presentedStateCopy={presentedStateCopy}
        actionPending={actionPending || startPending}
        targetReady={targetReady}
        installer={installer}
        accountDisclosure={accountDisclosure}
        accountMessage={accountMessage}
        accountState={accountState}
        effectiveSelectedAccountId={effectiveSelectedAccountId}
        newAccountName={newAccountName}
        onSetSelectedAccountId={(id) => {
          setSelectedAccountId(id)
          setAccountMessage('')
        }}
        onSetNewAccountName={setNewAccountName}
        onCreateTargetAccount={() => void createTargetAccount()}
        canOpenInstalledHelper={canOpenInstalledHelper}
        onConnectOpenHelper={() => void connectScanner(() => commands.openHelper(true))}
        onConnectRetry={() => void connectScanner(() => commands.retryConnection())}
        onRevokePairing={() => void runScannerAction(() => commands.revokePairing())}
        onStartBoundScan={() => void startBoundScan()}
      />

      {['scanning', 'paused'].includes(snapshot.state) ? (
        <ScannerScanningSection
          targetBinding={targetBinding}
          frozenTargetIssue={frozenTargetIssue}
          snapshot={snapshot}
          diagnosticFeedback={diagnosticFeedback}
          onReturnToTargetSelection={() => {
            activeScanRef.current = null
            void returnToTargetSelection()
          }}
          onSafeStop={() => runScannerAction(() => commands.safeStop())}
        />
      ) : null}

      {!showImportComplete &&
      (snapshot.state === 'completed' || inlineImportOpen) &&
      !['scanning', 'paused', 'checking', 'awaiting_elevation'].includes(snapshot.state) &&
      !restartingAfterCompletedResult &&
      !preparingNewScan ? (
        <ScannerHandoffSection
          sharedTargetSelection
          inlineImportOpen={inlineImportOpen}
          snapshot={snapshot}
          diagnosticFeedback={diagnosticFeedback}
          accountState={accountState}
          selectedAccount={selectedAccount}
          effectiveSelectedAccountId={effectiveSelectedAccountId}
          frozenTargetValidation={frozenTargetValidation}
          resultEligibleForFormalReview={resultEligibleForFormalReview}
          completedBindingIssue={completedBindingIssue}
          scanIdentityEvidence={scanIdentityEvidence}
          currentReceivingAccountName={currentReceivingAccountName}
          resultSummary={resultSummary}
          newAccountName={newAccountName}
          onSetNewAccountName={setNewAccountName}
          onCreateTargetAccount={() => void createTargetAccount()}
          handoffState={handoffState}
          onImportError={(issueCode, message) =>
            setHandoffState({ status: 'error', message, issueCode })
          }
          discardDraftConfirmationOpen={discardDraftConfirmationOpen}
          onSelectAccountId={(accountId) => {
            setSelectedAccountId(accountId)
            setAccountMessage('')
            setHandoffState({ status: 'idle' })
          }}
          onReturnToTargetSelection={() => {
            if (taskSource === 'scan-file') {
              cancelRead()
              setSelectedJson(null)
              setAssessment(assessScannerAssistantInput({ kind: 'empty' }))
              setTaskSource('scanner')
              filePendingRef.current = false
              setFilePending(false)
            }
            void returnToTargetSelection()
          }}
          onImportSuccess={(imported, recap) => {
            const next = {
              count: imported,
              accountId: selectedAccount?.id ?? '',
              attemptReportId: snapshot.diagnostics?.reportId,
              resultFileHandle: snapshot.summary?.resultFileHandle,
            }
            saveCompletedScannerImport(next)
            setImportedThisVisit(true)
            setScannerImportRecap(recap ?? null)
            setCompletedImport(next)
            setInlineImportOpen(false)
            setPreparingAnotherScan(false)
            setTargetBinding(null)
            refreshAccounts()
          }}
          onHandOffResult={() => void handOffResult()}
          onExportResult={canExportResult ? exportResult : undefined}
          onBindCompletedResult={() => void bindCompletedResultToSelectedAccount()}
          onSetDiscardDraftConfirmationOpen={setDiscardDraftConfirmationOpen}
          onDiscardIncompleteDraftAndRetry={() => void discardIncompleteDraftAndRetry()}
          onRepairCompletedBatchAndRetry={() => void repairCompletedBatchAndRetry()}
        />
      ) : null}

      {taskSource === 'scan-file' && !inlineImportOpen && !showImportComplete && (
        <ScannerFileReview
          isEn={isEn}
          filePending={filePending}
          canHandOff={assessment.canHandOff}
          fileName={selectedJson?.name}
          messageRole={handoffState.status === 'error' ? 'alert' : 'status'}
          message={
            handoffState.status === 'error'
              ? playerResultMessage(handoffState.message, locale)
              : assessment.message
          }
          targetReady={targetReady}
          scannerBusy={scannerBusy}
          onReview={() => void handOffFallbackJson()}
          onClose={() => {
            setSelectedJson(null)
            setHandoffState({ status: 'idle' })
            setTaskSource('scanner')
          }}
        />
      )}
    </>
  )

  const quickAvailable = assetQuickReadSupportsGameVersion(currentGameDataSelection.gameVersion)
  return (
    <AssetQuickReadController
      liveReadAvailable={quickAvailable}
      targetAccountId={selectedAccount?.id}
      targetAccountName={selectedAccount?.displayName}
      activeAccountId={accountState.activeAccount?.id}
      targetRegion={
        selectedAccount?.id === accountState.activeAccount?.id
          ? accountState.quickReadRegion
          : undefined
      }
      onImported={refreshAccounts}
      onTaskStart={() => {
        setZodFile(null)
        setTaskSource('quick-read')
      }}
      onViewAssets={(tab) => navigate(`/assets/${tab}`)}
      riskNoticeHref="#scanner-risk-notice"
      blocked={scannerBusy || scannerReviewPending || filePending || selectingAccount}
      workbench={(quick) => {
        const quickPending = quick.busy || quick.state === 'received'
        const otherTaskPending = quickPending || filePending
        const accountLocked = scannerBusy || quick.busy || filePending || selectingAccount
        const activeTask =
          (quick.stageActive && quick.state === 'idle') ||
          (taskSource === 'quick-read' && quick.hasTask)
            ? 'quick-read'
            : hasScannerTask
              ? taskSource === 'scan-file'
                ? 'scan-file'
                : 'scanner'
              : null
        const scannerActive = activeTask === 'scanner' || activeTask === 'scan-file'
        const methodActive = scannerActive || activeTask === 'quick-read'
        const filesOnly = handheld && !methodActive
        const guidingScan =
          markOrder && !filesOnly && !showImportComplete && (!methodActive || scannerActive)
        const workspaceMessage =
          (handoffState.status === 'error' ? '' : accountMessage) ||
          (actionFeedback && !failureDiagnostic ? actionFeedback : '') ||
          (startPending && preparingNewScan
            ? isEn
              ? 'Starting Screen Scan…'
              : '正在启动画面扫描…'
            : '') ||
          (filePending && !activeTask ? (isEn ? 'Checking local file…' : '正在识别本机文件…') : '')
        const workspaceMessageRole = accountMessage || actionFeedback ? 'alert' : 'status'
        const scannerFeedback = (
          <ScannerDiagnosticFeedback
            report={failureDiagnostic}
            snapshot={snapshot}
            compact
            inline
            workspaceMessage={workspaceMessage}
            workspaceMessageRole={workspaceMessageRole}
          />
        )
        const scannerResumeAction =
          preparingNewScan &&
          snapshot.state === 'completed' &&
          snapshot.summary?.resultFileHandle &&
          !startPending ? (
            <ScannerResumeAction
              imported={completedImportCount !== null}
              onResume={() => setPreparingAnotherScan(false)}
            />
          ) : undefined
        const newAccountForm = (
          <ScannerNewAccountForm
            accountLocked={accountLocked}
            creatingAccount={creatingAccount}
            creatingAccountRef={creatingAccountRef}
            newAccountName={newAccountName}
            setCreatingAccount={setCreatingAccount}
            setNewAccountName={setNewAccountName}
            createTargetAccount={createTargetAccount}
          />
        )
        const fileLocked =
          scannerBusy ||
          selectingAccount ||
          (scannerReviewPending && handoffState.status !== 'error') ||
          quickPending ||
          filePending
        return (
          <F5ScannerGoldenView
            runtimeState={snapshot.state}
            visualState={visualState}
            task={
              <JsonFileDropTarget
                className="scanner-task scanner-workbench"
                aria-labelledby="scanner-page-heading"
                onClick={navigateScannerWorkspace}
                disabled={fileLocked}
                onFile={(file) => inspectJson(file, quick.inspectFile)}
                onRejected={setAccountMessage}
              >
                <IncomingScannerFile
                  busy={scannerBusy}
                  receive={(file) => inspectJson(file, quick.inspectFile)}
                />
                <ScannerWorkbenchNavigation />
                <section
                  id="scanner-target"
                  tabIndex={-1}
                  className="scanner-workbench__target"
                  aria-label={t('scanner.workbench.targetAria')}
                >
                  <div className="scanner-workbench__account">
                    <ScannerTargetAccountPicker
                      label={t('scanner.workbench.targetLabel')}
                      showCount={false}
                      disabled={accountLocked}
                      accounts={accountState.accounts.map((account) => ({
                        ...account,
                        discCount: accountState.discCounts.get(account.id) ?? 0,
                      }))}
                      selectedAccountId={effectiveSelectedAccountId}
                      onSelect={(id) => {
                        if (selectingAccountRef.current) return
                        selectingAccountRef.current = true
                        setZodFile(null)
                        setSelectingAccount(true)
                        setAccountMessage('')
                        void setPublicScannerActiveAccount(id, database)
                          .then(() => {
                            setSelectedAccountId('')
                            setHandoffState({ status: 'idle' })
                            refreshAccounts()
                          })
                          .catch(() => {
                            setAccountMessage(
                              isEn
                                ? 'The account switch did not complete. Please retry.'
                                : '账户切换未完成，请重试。',
                            )
                          })
                          .finally(() => {
                            selectingAccountRef.current = false
                            setSelectingAccount(false)
                          })
                      }}
                    />
                  </div>
                  <div className="scanner-workbench__new-account">{newAccountForm}</div>
                  <div className="scanner-workbench__file-tools">
                    {!filesOnly && !methodActive && !fileLocked && !accountLocked && !zodFile && (
                      <ScannerMethodGuide
                        hasAccount={!!selectedAccount}
                        quickAvailable={quickAvailable}
                      />
                    )}
                    <JsonFilePicker
                      disabled={fileLocked}
                      onFile={(file) => inspectJson(file, quick.inspectFile)}
                    />
                    <button
                      type="button"
                      className="button button--quiet"
                      disabled={
                        !selectedAccount ||
                        accountLocked ||
                        scannerReviewPending ||
                        quick.state === 'received'
                      }
                      onClick={() => setHistoryMode('list')}
                    >
                      {t('scanner.workbench.importHistory')}
                    </button>
                  </div>
                </section>
                {zodFile && !selectedAccount && (
                  <p role="status">
                    {isEn
                      ? 'ZOD file detected. Create an account to preview the import.'
                      : '已识别 ZOD 文件，创建账户后即可预览。'}
                  </p>
                )}
                {zodFile && selectedAccount && (
                  <ScannerZodImport
                    key={selectedAccount.id + ':' + zodFile.key}
                    input={zodFile.input}
                    onDismiss={() => setZodFile(null)}
                    onSaving={setZodSaving}
                    account={selectedAccount}
                    disabled={fileLocked || accountLocked}
                    onImported={refreshAccounts}
                  />
                )}
                {selectedAccount && historyMode && (
                  <ScannerImportHistory
                    key={selectedAccount.id + historyMode}
                    accountId={selectedAccount.id}
                    accountName={selectedAccount.displayName}
                    open
                    confirmScanner={historyMode === 'scanner-confirm'}
                    disabled={accountLocked || scannerReviewPending || quick.state === 'received'}
                    quickHistory={quick.importHistory}
                    onClose={() => setHistoryMode(null)}
                    onScannerRestored={() => {
                      try {
                        window.localStorage.removeItem(completedScannerImportKey)
                      } catch {
                        /* IndexedDB remains authoritative. */
                      }
                      setCompletedImport(null)
                      setImportedThisVisit(false)
                      setInlineImportOpen(false)
                      setPreparingAnotherScan(true)
                      setTargetBinding(null)
                      refreshAccounts()
                    }}
                  />
                )}
                {filesOnly && workspaceMessage && (
                  <p role={workspaceMessageRole}>{playerResultMessage(workspaceMessage, locale)}</p>
                )}
                {!filesOnly && <AssetCaptureRiskNotice />}
                <section
                  id="scanner-acquisition"
                  className="scanner-workbench__acquisition"
                  aria-label={t('scanner.workbench.acquisitionAria')}
                >
                  {filesOnly ? (
                    <p className="scanner-workbench__compatibility">
                      {isEn
                        ? 'Select a JSON backup or tool export above to preview it. Scanning, Quick Read and marking require a Windows PC with the game installed.'
                        : '有 JSON 文件可在上方选择，先预览备份或工具导出的结果。画面扫描、资产快读和游戏内补标请在装有游戏的 Windows 电脑上操作。'}
                    </p>
                  ) : (
                    !methodActive && (
                      <p className="scanner-workbench__compatibility">
                        <strong>
                          {t(
                            quickAvailable
                              ? 'scanner.workbench.bothRegions'
                              : 'scanner.workbench.scanRegions',
                          )}
                        </strong>
                        <span>{t('scanner.workbench.scanLanguage')}</span>
                        {markOrder && quickAvailable && (
                          <span>
                            {isEn
                              ? 'A complete live Quick Read lets you mark without scanning again. Import it, then reopen Drive Disc Analysis.'
                              : '完整实时快读可直接补标，无需重扫。导入后回到驱动盘分析，按最新库存选择。'}
                          </span>
                        )}
                        {!markOrder && quickAvailable && (
                          <span>
                            {isEn
                              ? 'For Agents and gear, use Quick Read. For a backup, select JSON above.'
                              : '角色和装备一起导入选资产快读，已有备份直接在上方选 JSON。'}
                          </span>
                        )}
                      </p>
                    )
                  )}
                  {!filesOnly && activeTask !== 'scan-file' && (
                    <AutomaticFeedbackPreference placement={methodActive ? 'task' : 'prepare'} />
                  )}
                  {!filesOnly && (
                    <div
                      className={`scanner-workbench__methods${methodActive ? ' scanner-workbench__methods--active' : ''}`}
                    >
                      <section
                        id="scanner-ocr"
                        className="scanner-workbench__method scanner-workbench__ocr"
                        data-mark-order={guidingScan || undefined}
                        aria-labelledby="scanner-method-heading"
                      >
                        <header className="scanner-workbench__method-heading">
                          <h3 id="scanner-method-heading">
                            <CaptureMark mode="scan">
                              {!methodActive &&
                              import.meta.env.VITE_SODA_PUBLIC_BUILD !== 'true' &&
                              import.meta.env.VITE_SODA_COMMUNITY_BUILD !== 'true' ? (
                                <VisualEntityImage
                                  entityType="bangboo"
                                  entityId="bangboo-exploreboo"
                                  name={getBangbooName('bangboo-exploreboo')}
                                  slotId="bangboo.scanner-guide"
                                  consumer="scanner.preparation"
                                />
                              ) : null}
                            </CaptureMark>
                            {t('scanner.methods.scanTitle')}
                          </h3>
                          {!methodActive && <SodaPlatter scene="scan" />}
                          <ScannerGuide />
                        </header>
                        {guidingScan && !inlineImportOpen ? (
                          <p className="scanner-workbench__scope" role="status">
                            {isEn
                              ? 'To locate your selected discs, keep the marking window open and run a full scan on the same account. Keep the default Rarity order.'
                              : '只补盘序时，保留原补标窗口，用同一账户完整扫描。保持「稀有度」默认排序即可。'}
                          </p>
                        ) : (
                          <p className="scanner-workbench__scope">
                            {t('scanner.workbench.ocrScope')}
                          </p>
                        )}
                        <ScannerMethodSteps
                          method="扫描"
                          currentStep={
                            showImportComplete
                              ? 3
                              : scannerReviewPending || taskSource === 'scan-file'
                                ? 2
                                : scannerActive
                                  ? 1
                                  : 0
                          }
                        />
                        <div className="scanner-workbench__body scanner-workbench__body--diagnostic">
                          {scannerActive ? (
                            <section
                              id="scanner-current-task"
                              className="scanner-workbench__method-task"
                              aria-label={
                                isEn ? 'Screen Scan actions and results' : '画面扫描操作与结果'
                              }
                            >
                              {renderScannerTask(scannerFeedback)}
                            </section>
                          ) : (
                            <div className="scanner-workbench__controls scanner-workbench__preparation">
                              <PrepareChecklist
                                compact
                                blocked={otherTaskPending}
                                snapshot={snapshot}
                                actionPending={actionPending || startPending}
                                eyebrow={presentedStateCopy.eyebrow}
                                title={
                                  snapshot.state === 'connection_failed'
                                    ? stateCopy.title
                                    : snapshot.readiness.helperConnected
                                      ? t('scanner.workbench.ocrConnected')
                                      : t('scanner.workbench.ocrDisconnected')
                                }
                                body={getScannerPreparationBody(
                                  snapshot,
                                  hasScannerTask,
                                  presentedStateCopy.body,
                                  locale,
                                )}
                                headingRef={stageHeadingRef}
                                targetReady={targetReady}
                                targetPanel={null}
                                installer={renderInstaller(otherTaskPending)}
                                diagnosticFeedback={scannerFeedback}
                                resumeAction={scannerResumeAction}
                                accountDisclosure={accountDisclosure}
                                onRecover={
                                  canOpenInstalledHelper
                                    ? () => void connectScanner(() => commands.openHelper(true))
                                    : undefined
                                }
                                onReconnect={() =>
                                  void connectScanner(() => commands.retryConnection())
                                }
                                onRevoke={() =>
                                  void runScannerAction(() => commands.revokePairing())
                                }
                                onStart={() => {
                                  if (otherTaskPending || filePendingRef.current) return
                                  setZodFile(null)
                                  setTaskSource('scanner')
                                  setSelectedJson(null)
                                  void startBoundScan()
                                }}
                              />
                            </div>
                          )}
                        </div>
                      </section>
                      <div
                        id="scanner-quick-read"
                        className="scanner-workbench__method scanner-workbench__quick scanner-workbench__controls"
                        aria-disabled={filePending || undefined}
                      >
                        {quick.preparation}
                        {activeTask === 'quick-read' && (
                          <section
                            id="scanner-current-task"
                            className="scanner-workbench__method-task"
                            aria-label={
                              isEn ? 'Quick Read actions and results' : '资产快读操作与结果'
                            }
                          >
                            {quick.task}
                          </section>
                        )}
                      </div>
                    </div>
                  )}
                </section>
                {!methodActive && !filesOnly ? <AssetCaptureMethodsNotice /> : null}
              </JsonFileDropTarget>
            }
          />
        )
      }}
    />
  )
}

// Receive only when the workbench has mounted the real Quick Read file handler.
function IncomingScannerFile({ busy, receive }: { busy: boolean; receive: (file: File) => void }) {
  useScannerDataFileHandoff(busy, receive)
  return null
}
