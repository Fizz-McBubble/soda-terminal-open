import { QuickReadResultSummary } from './QuickReadResultSummary'
import { QuickReadAction } from './quickReadActions'
import { actionErrorCopy, type PendingAction } from './quickReadActionErrors'
import { installerConnectionHint } from '../scanner/installerTransferStatus'
import { quickReadClientUnavailable, snapshotRegionLabel } from '../assetQuickRead/gameRegion'
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { CheckCircle2, ChevronDown, Folder, Plug, ShieldCheck } from 'lucide-react'
import { ExplanationPopover } from '../components/ExplanationPopover'
import './AssetQuickReadEntry.css'
import { focusScannerWorkspaceTarget } from './scannerWorkbenchNavigation'
import { AssetQuickReadDirectoryGuide } from './AssetQuickReadGuide'
import {
  AssetQuickReadHeading,
  AssetQuickReadProgress,
  AssetQuickReadScope,
} from './AssetQuickReadIntroduction'
import { AssetQuickReadDisclosure, QuickReadDetail } from './AssetQuickReadEntry.disclosure'
import { useI18n } from '../i18n'
import { ScannerMethodSteps } from './ScannerMethodSteps'
import { ScannerPreparationStatus, type PreparationStatus } from './ScannerPreparationStatus'

import { suppliedSeconds, type AssetQuickReadEntryProps } from './assetQuickReadEntryContract'
import { quickReadWaitMessage } from './assetQuickReadWait'
export type {
  AssetQuickReadEntryProps,
  AssetQuickReadPreview,
  AssetQuickReadState,
} from './assetQuickReadEntryContract'

export function AssetQuickReadEntry({
  capability = 'unavailable',
  liveReadAvailable = true,
  clientInfo,
  targetRegion,
  state = 'idle',
  onConnect,
  onCancelConnect,
  installationDirectory = '',
  onDirectoryChange,
  targetAccountId,
  targetAccountName = '',
  targetRequired = false,
  onStart,
  onStop,
  onImport,
  onDiscard,
  onPrepareAgain,
  onExport,
  onInspectFile,
  onVerifyOriginalFile,
  canImport = false,
  preview,
  syncMode = 'merge_only',
  onPreviewKeepingDiscs,
  recoveryManagement,
  elapsedSeconds,
  remainingSeconds,
  gameRunning,
  transactionNotice,
  resultSaveNotice,
  onReviewSaved,
  errorMessage,
  completionMessage,
  onClose,
  onContinueScanning,
  blocked = false,
  onViewAssets,
  completionActions,
  completionRecap,
  preparationRecovery,
  resumeAvailable = false,
  pendingResultStatus = resumeAvailable ? 'available' : 'none',
  riskNoticeHref,
  installer,
  downloadAvailable = false,
  diagnosticAction,
  renderParts,
  workbenchExtras,
  pendingInspection = false,
}: AssetQuickReadEntryProps) {
  const { locale, t } = useI18n()
  const isEn = locale === 'en'
  const headingId = useId()
  const disclosureId = useId()
  const directoryId = useId()
  const resultHeading = useRef<HTMLHeadingElement>(null)
  const startTriggerRef = useRef<HTMLButtonElement>(null)
  const [disclosureOpen, setDisclosureOpen] = useState(false)
  const [acknowledgedAccount, setAcknowledgedAccount] = useState<string | null>(null)
  const riskAccountKey = JSON.stringify([targetAccountId, targetAccountName])
  const showSavedResult = pendingResultStatus === 'available'
  const pendingBlocksReplacement = pendingResultStatus !== 'none'
  const acknowledged = acknowledgedAccount === riskAccountKey
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null)
  const [stopPending, setStopPending] = useState(false)
  const [actionError, setActionError] = useState<PendingAction | 'stop' | null>(null)
  const [installerStatus, setInstallerStatus] = useState<PreparationStatus>({
    text: '',
    pending: false,
  })
  const [reportedFailure, setReportedFailure] = useState({ message: errorMessage, state })
  if (reportedFailure.message !== errorMessage || reportedFailure.state !== state) {
    setReportedFailure({ message: errorMessage, state })
    if (errorMessage || ['error', 'timed_out', 'stopped'].includes(state))
      setInstallerStatus({ text: '', pending: false })
  }
  const pendingActionRef = useRef(false)
  const stopPendingRef = useRef(false)
  const actionGeneration = useRef(0)
  useLayoutEffect(() => {
    actionGeneration.current++
    pendingActionRef.current = false
    stopPendingRef.current = false
    // Account changes retire the old control operation without remounting the card.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPendingAction(null)
    setStopPending(false)
    setActionError(null)
    setDisclosureOpen(false)
    setAcknowledgedAccount(null)
  }, [targetAccountId])
  const captureBusy = state === 'starting' || state === 'capturing' || pendingAction === 'start'
  const busy = captureBusy || pendingAction !== null || stopPending
  const actionBlocked = busy || blocked
  const hasTask = state !== 'idle' || pendingAction === 'start'
  const consentOpen = Boolean(
    !renderParts && disclosureOpen && !captureBusy && state !== 'received' && state !== 'completed',
  )
  const stageActive = hasTask || consentOpen || pendingInspection
  const preparationBlocked = actionBlocked || state === 'received'
  const targetMissing = targetRequired && !targetAccountId
  const unsupportedClient = quickReadClientUnavailable(clientInfo)
  const available =
    liveReadAvailable &&
    !unsupportedClient &&
    !clientInfo?.pending &&
    capability === 'ready' &&
    Boolean(onStart) &&
    !targetMissing &&
    !pendingBlocksReplacement
  const currentStep =
    state === 'completed'
      ? 3
      : state === 'received'
        ? 2
        : state === 'starting' || state === 'capturing'
          ? 1
          : 0
  const importAvailable =
    state === 'received' &&
    Boolean(preview?.snapshotId) &&
    Boolean(targetAccountId) &&
    Boolean(targetAccountName.trim()) &&
    canImport &&
    Boolean(onImport)
  const removalCount = syncMode === 'full_sync' ? (preview?.removedDiscs ?? 0) : 0
  const importLabel =
    pendingAction === 'import'
      ? isEn
        ? 'Importing…'
        : '导入中…'
      : removalCount > 0
        ? isEn
          ? `Import & remove ${removalCount}`
          : `导入并移除 ${removalCount} 张旧盘`
        : isEn
          ? 'Import'
          : '导入'
  const elapsed = suppliedSeconds(elapsedSeconds)
  const remaining = suppliedSeconds(remainingSeconds)
  const launcherPreparation = isEn
    ? 'Open the launcher and leave the game closed. The 180-second countdown starts when Quick Read is ready.'
    : '先打开启动器，暂不启动游戏。资产快读就绪后开始 180 秒倒计时。'
  const stateMessage =
    quickReadWaitMessage(isEn, { state, gameRunning, remainingSeconds: remaining, capability }) ??
    t(`quickRead.state.${state}`)
  const reviewIssueCount = preview?.issues.length ?? 0
  const reviewTitle = isEn
    ? `Import blocked · Items to review: ${reviewIssueCount}`
    : `暂时不能导入 · ${reviewIssueCount} 项需核对`

  useEffect(() => {
    if (state === 'received' && preview?.snapshotId && !pendingInspection)
      focusScannerWorkspaceTarget(resultHeading.current, true)
    if (state === 'completed' && document.activeElement === document.body)
      focusScannerWorkspaceTarget(resultHeading.current, true)
  }, [state, preview?.snapshotId, pendingInspection])

  function closeDisclosure() {
    setDisclosureOpen(false)
    setAcknowledgedAccount(null)
    onClose?.()
  }

  async function runAction(action: PendingAction, callback: () => void | Promise<void>) {
    if (
      (blocked && action !== 'export') ||
      pendingActionRef.current ||
      stopPendingRef.current ||
      (pendingBlocksReplacement && (action === 'start' || action === 'inspect'))
    )
      return
    const generation = actionGeneration.current
    pendingActionRef.current = true
    setPendingAction(action)
    setActionError(null)
    if (action === 'connect' || action === 'start') setInstallerStatus({ text: '', pending: false })
    try {
      await callback()
    } catch {
      if (generation === actionGeneration.current) {
        setInstallerStatus({ text: '', pending: false })
        setActionError(action)
      }
    } finally {
      if (generation === actionGeneration.current) {
        pendingActionRef.current = false
        setPendingAction(null)
      }
    }
  }

  function start() {
    if (
      !available ||
      targetMissing ||
      preparationBlocked ||
      (!renderParts && !acknowledged) ||
      pendingActionRef.current ||
      stopPendingRef.current
    )
      return
    setAcknowledgedAccount(null)
    if (renderParts) setDisclosureOpen(false)
    void runAction('start', onStart!)
  }

  function importResult() {
    if (!importAvailable || actionBlocked || pendingActionRef.current || stopPendingRef.current)
      return
    void runAction('import', onImport!)
  }

  async function stop() {
    if (!onStop || !captureBusy || stopPendingRef.current) return
    const generation = actionGeneration.current
    stopPendingRef.current = true
    setStopPending(true)
    setActionError(null)
    try {
      await onStop()
    } catch {
      if (generation === actionGeneration.current) setActionError('stop')
    } finally {
      if (generation === actionGeneration.current) {
        stopPendingRef.current = false
        setStopPending(false)
      }
    }
  }

  const showReadSteps = stageActive || showSavedResult || !unsupportedClient
  const heading = (
    <AssetQuickReadHeading
      headingId={headingId}
      renderParts={Boolean(renderParts)}
      showGuide={showReadSteps}
    />
  )
  const checkingClient = state === 'idle' && clientInfo?.pending
  const checkingLabel = isEn ? 'Checking the selected client…' : '正在核对游戏目录…'
  const globalAdvice = isEn
    ? 'Update Quick Read to the latest version for Global live reading, or import a ZOD JSON file above / use Screen Scan.'
    : '当前连接的旧版资产快读仅支持国服；请更新至新版资产快读以启用国际服一键读取，也可在上方导入 ZOD JSON 或使用画面扫描。'
  const regionalFile =
    state === 'received' && Boolean(preview?.regionLabel) && !preview?.liveCapture
  const scope = (
    <AssetQuickReadScope
      renderParts={Boolean(renderParts)}
      clientEdition={state === 'idle' ? clientInfo?.edition : undefined}
      unsupportedClient={state === 'idle' && unsupportedClient}
      targetRegionLabel={targetRegion ? snapshotRegionLabel(targetRegion, isEn) : undefined}
      regionalFile={regionalFile}
    />
  )
  // A new failure clears installerStatus above. An older message must not hide a later download.
  const showInstallerStatus =
    currentStep === 0 &&
    Boolean(installerStatus.text) &&
    !pendingAction &&
    !actionError &&
    !(installerStatus.passiveUpdate && errorMessage)
  const compactStatus =
    pendingAction === 'connect'
      ? isEn
        ? 'Checking the Quick Read connection.'
        : '正在检查资产快读连接。'
      : pendingAction === 'start'
        ? isEn
          ? 'Starting Quick Read. Keep the game closed.'
          : '正在启动资产快读，请保持游戏关闭。'
        : pendingAction === 'import'
          ? isEn
            ? 'Import in progress.'
            : '正在导入，请等待结果。'
          : showInstallerStatus
            ? installerStatus.text
            : actionError
              ? errorMessage || actionErrorCopy(isEn)[actionError]
              : errorMessage ||
                (checkingClient && checkingLabel) ||
                (state === 'completed'
                  ? completionMessage?.split(isEn ? '. ' : '。', 1)[0] ||
                    t('quickRead.state.completed')
                  : state === 'idle'
                    ? capability === 'ready'
                      ? isEn
                        ? 'Quick Read Connected'
                        : '资产快读已连接'
                      : isEn
                        ? 'Quick Read Disconnected'
                        : '资产快读未连接'
                    : stateMessage)
  const status = (
    <>
      <div className="asset-quick-read__status" role="status" aria-live="polite" aria-atomic="true">
        {renderParts ? (
          <strong className="asset-quick-read__tool-status">
            {showInstallerStatus
              ? isEn
                ? 'Quick Read Installer'
                : '资产快读安装包'
              : compactStatus}
            {showInstallerStatus && (
              <span className="asset-quick-read__status-hint">{installerStatus.text}</span>
            )}
            {state === 'idle' &&
              capability !== 'ready' &&
              !installerStatus.text &&
              !pendingAction &&
              !errorMessage &&
              !actionError && (
                <span className="asset-quick-read__status-hint">
                  {downloadAvailable
                    ? installerConnectionHint(locale)
                    : isEn
                      ? 'If the tool is installed, connect it here. The installer is currently unavailable.'
                      : '已安装可连接；安装包暂不可下载。'}
                </span>
              )}
          </strong>
        ) : capability !== 'ready' && state === 'idle' ? (
          isEn ? (
            'Connect the tool to use Quick Read.'
          ) : (
            '资产快读尚未接通，当前暂不可用。'
          )
        ) : renderParts && state === 'received' ? (
          isEn ? (
            'Read result received.'
          ) : (
            '已收到读取结果。'
          )
        ) : state === 'completed' ? (
          renderParts ? (
            completionMessage?.split(isEn ? '. ' : '。', 1)[0] || t('quickRead.state.completed')
          ) : (
            (completionMessage ?? t('quickRead.state.completed'))
          )
        ) : checkingClient ? (
          checkingLabel
        ) : state === 'idle' && unsupportedClient ? (
          globalAdvice
        ) : renderParts && state === 'idle' && capability === 'ready' ? (
          isEn ? (
            'Quick Read is connected and ready for setup.'
          ) : (
            '资产快读已连接，可准备本次资产快读。'
          )
        ) : (
          stateMessage
        )}
        {!renderParts && pendingAction === 'start' && state === 'idle' && (
          <p>
            {isEn
              ? 'Starting the read. Wait for the tool to respond.'
              : '正在提交本次启动请求，请等待工具反馈。'}
          </p>
        )}
        {!renderParts && pendingAction === 'connect' && (
          <p>
            {isEn
              ? 'Checking the connection. This step does not request administrator access.'
              : '正在检查资产快读连接；本步骤不请求管理员权限。'}
          </p>
        )}
        {!renderParts && pendingAction === 'import' && (
          <p>{isEn ? 'Importing the confirmed result…' : '正在提交确认后的导入，请等待结果。'}</p>
        )}
        {!renderParts && errorMessage && <p>{errorMessage}</p>}
        {!renderParts && actionError && !errorMessage && (
          <p>{actionErrorCopy(isEn)[actionError]}</p>
        )}
      </div>
    </>
  )
  const extras =
    typeof workbenchExtras === 'function'
      ? workbenchExtras({
          message: compactStatus,
          role: !showInstallerStatus && (errorMessage || actionError) ? 'alert' : 'status',
        })
      : workbenchExtras
  const diagnostic =
    typeof diagnosticAction === 'function'
      ? diagnosticAction({
          message: compactStatus,
          role: !showInstallerStatus && (errorMessage || actionError) ? 'alert' : 'status',
        })
      : diagnosticAction
  const actionProps = {
    onConnect,
    onCancelConnect,
    onDiscard,
    onExport,
    capability,
    renderParts,
    isEn,
    preparationBlocked,
    pendingAction,
    actionBlocked,
    busy,
    runAction,
    closeReview() {
      setAcknowledgedAccount(null)
      setDisclosureOpen(false)
    },
  }
  const connectionButton = <QuickReadAction {...actionProps} kind="connect" />
  const discardButton = <QuickReadAction {...actionProps} kind="discard" />
  const exportButton = <QuickReadAction {...actionProps} kind="export" />
  const preparation = (
    <>
      {(currentStep === 0 || renderParts) && (
        <div className="asset-quick-read__prepare">
          <div className="asset-quick-read__panel">
            {!renderParts && (
              <h3>
                <Plug aria-hidden="true" size={20} />
                {isEn ? 'Connect Asset Quick Read' : '连接资产快读'}
              </h3>
            )}
            <div className="asset-quick-read__directory-row">
              <label className="asset-quick-read__directory" htmlFor={directoryId}>
                <Folder aria-hidden="true" size={17} />
                {isEn ? 'Game Install Directory' : '游戏安装目录'}
              </label>
              <AssetQuickReadDirectoryGuide />
            </div>
            <input
              id={directoryId}
              className="scanner-input asset-quick-read__input"
              value={installationDirectory}
              readOnly={!onDirectoryChange}
              disabled={preparationBlocked}
              maxLength={2048}
              placeholder={
                isEn
                  ? 'Paste your ZenlessZoneZero Game folder path'
                  : '粘贴从启动器找到的游戏目录路径'
              }
              onChange={(event) => onDirectoryChange?.(event.target.value)}
            />
            {!renderParts && (
              <p className="asset-quick-read__muted">
                {isEn
                  ? 'Start Quick Read, then enter the game directory here. Connecting only checks for the tool. Administrator permission is requested when a read starts. No password is required.'
                  : '请先启动资产快读，再填写游戏目录。连接时只检查工具是否运行，开始读取时才会请求管理员权限，不读取账号密码。'}
              </p>
            )}
            {!renderParts && (
              <div className="asset-quick-read__actions">
                {connectionButton}
                {onInspectFile && (
                  <button
                    className="button button--quiet"
                    type="button"
                    disabled={preparationBlocked || pendingBlocksReplacement}
                    onClick={() => {
                      if (!preparationBlocked && !pendingBlocksReplacement)
                        void runAction('inspect', onInspectFile)
                    }}
                  >
                    {isEn ? 'Review a Quick Read JSON file' : '检查资产快读结果（JSON）'}
                  </button>
                )}
              </div>
            )}
            {!renderParts && (
              <p className="asset-quick-read__target">
                {isEn ? 'Import to: ' : '导入目标：'}
                <strong>
                  {targetAccountName ||
                    (isEn ? 'Select an account in scan preparation' : '请先在扫描准备区选择账户')}
                </strong>
              </p>
            )}
          </div>
          {!renderParts && !checkingClient && !unsupportedClient && (
            <div className="asset-quick-read__panel">
              <h3>
                <ShieldCheck aria-hidden="true" size={20} />
                {isEn ? 'Prepare for Quick Read' : '资产快读准备指南'}
              </h3>
              <ol className="asset-quick-read__checklist">
                <li>
                  {isEn
                    ? 'Finish the game update and initial shader compilation.'
                    : '先完成游戏更新及首次着色器编译。'}
                </li>
                <li>
                  {isEn
                    ? 'Exit the game completely before preparing Quick Read.'
                    : '完全退出游戏客户端，再准备资产快读。'}
                </li>
                <li>{launcherPreparation}</li>
                <li>
                  {isEn
                    ? 'Start Quick Read. Once it is ready, launch the game, sign in and enter the game.'
                    : '开始读取，看到“已就绪”后立即启动游戏，登录并进入游戏。'}
                </li>
              </ol>
            </div>
          )}
        </div>
      )}
    </>
  )

  const taskContent = (
    <>
      {currentStep === 1 && (
        <div className="asset-quick-read__panel">
          {!renderParts && <h3>{isEn ? 'Reading login data' : '读取登录数据'}</h3>}
          {state === 'starting' ? (
            <p className="asset-quick-read__muted">{launcherPreparation}</p>
          ) : elapsed === undefined && remaining === undefined ? (
            <p className="asset-quick-read__muted">
              {isEn
                ? 'Quick Read has not reported a wait time yet.'
                : '等待时间由资产快读反馈，当前尚未提供。'}
            </p>
          ) : (
            <div className="asset-quick-read__timing" role="timer">
              {remaining !== undefined && (
                <strong>{isEn ? `Remaining: ${remaining} s` : `剩余 ${remaining} 秒`}</strong>
              )}
              {elapsed !== undefined && (
                <span>{isEn ? `Elapsed: ${elapsed} s` : `已等待 ${elapsed} 秒`}</span>
              )}
            </div>
          )}
        </div>
      )}
      {state === 'received' && (
        <div className="asset-quick-read__panel asset-quick-read__result-panel">
          <h3 className="import-result-heading" ref={resultHeading} tabIndex={-1}>
            {regionalFile
              ? isEn
                ? 'File preview'
                : '文件预览'
              : isEn
                ? 'Read result'
                : '本次读取结果'}
          </h3>
          {resultSaveNotice && <p role="alert">{resultSaveNotice}</p>}
          {onReviewSaved && (
            <button
              className="button button--quiet"
              type="button"
              disabled={actionBlocked}
              onClick={onReviewSaved}
            >
              {isEn ? 'View All Saved Reads' : '查看全部待导入结果'}
            </button>
          )}
          {preview ? (
            <>
              <QuickReadResultSummary
                preview={preview}
                targetAccountName={targetAccountName}
                regionalFile={regionalFile}
                compact={Boolean(renderParts)}
                isEn={isEn}
              />
              {recoveryManagement}
              {!importAvailable &&
                preview.issues.length > 0 &&
                (renderParts ? (
                  <section
                    className="asset-quick-read__issues asset-quick-read__blocking-review"
                    aria-label={isEn ? reviewTitle : `暂时不能导入，${reviewIssueCount} 项需核对`}
                  >
                    <h4>{reviewTitle}</h4>
                    <ul>
                      {(preview.issueSummary ?? preview.issues).map((issue, index) => (
                        <li key={index}>{issue}</li>
                      ))}
                    </ul>
                  </section>
                ) : (
                  <QuickReadDetail
                    compact={false}
                    className="asset-quick-read__issues"
                    label={reviewTitle}
                  >
                    <ul>
                      {preview.issues.map((issue, index) => (
                        <li key={index}>{issue}</li>
                      ))}
                    </ul>
                  </QuickReadDetail>
                ))}
              {transactionNotice && importAvailable && (
                <p className="asset-quick-read__transaction-notice">{transactionNotice}</p>
              )}
              {!onImport && (
                <p className="asset-quick-read__muted">
                  {isEn
                    ? 'Import is currently unavailable. You can review this result.'
                    : '当前导入尚未接通，可先核对结果。'}
                </p>
              )}
              <div className="asset-quick-read__actions import-result-actions">
                <div className="import-result-primary">
                  <button
                    className="button button--primary"
                    type="button"
                    disabled={!importAvailable || actionBlocked}
                    onClick={importResult}
                    aria-label={
                      isEn && removalCount > 0 && pendingAction !== 'import'
                        ? `${importLabel} locally`
                        : undefined
                    }
                  >
                    {importLabel}
                  </button>
                  {importAvailable && removalCount > 0 && onPreviewKeepingDiscs && (
                    <ExplanationPopover
                      className="import-result-options"
                      variant="button"
                      label=""
                      title={isEn ? 'Missing discs' : '本次未读到的旧盘'}
                      triggerAriaLabel={isEn ? 'Other import options' : '其他导入方式'}
                      triggerIcon={<ChevronDown size={16} aria-hidden="true" />}
                      disabled={actionBlocked}
                      closeSignal={preview.snapshotId}
                      align="start"
                    >
                      <button
                        className="button button--quiet"
                        type="button"
                        disabled={actionBlocked}
                        onClick={onPreviewKeepingDiscs}
                      >
                        {isEn ? 'Keep old discs and preview again' : '保留旧盘，重新预览'}
                      </button>
                    </ExplanationPopover>
                  )}
                </div>
                {onVerifyOriginalFile && !importAvailable && (
                  <button
                    className="button button--quiet"
                    type="button"
                    disabled={actionBlocked}
                    onClick={onVerifyOriginalFile}
                  >
                    {isEn ? 'Check original file' : '核对原文件'}
                  </button>
                )}
                {exportButton}
                {discardButton}
                {diagnostic}
              </div>
            </>
          ) : (
            <>
              <p>
                {isEn
                  ? 'Waiting for a result preview before import becomes available.'
                  : '等待资产快读提供可核对的结果预览。当前不能导入。'}
              </p>
              <div className="asset-quick-read__actions">
                {discardButton}
                {diagnostic}
              </div>
            </>
          )}
        </div>
      )}
      {state === 'completed' && (
        <div className="asset-quick-read__complete">
          <div className="asset-quick-read__complete-summary">
            <CheckCircle2 aria-hidden="true" size={25} />
            <div>
              <h3 ref={resultHeading} tabIndex={-1}>
                {isEn ? 'Import complete' : '导入完成'}
              </h3>
              {status}
              <strong>{targetAccountName}</strong>
            </div>
          </div>
          {completionRecap}
          <div className="asset-quick-read__actions">
            {onViewAssets && (
              <button
                className="button button--primary"
                type="button"
                disabled={busy}
                onClick={onViewAssets}
              >
                {isEn ? 'View my assets' : '查看我的资产'}
              </button>
            )}
            {onExport && exportButton}
            {onPrepareAgain && (
              <button
                className="button button--quiet"
                type="button"
                disabled={actionBlocked}
                onClick={() => {
                  if (actionBlocked) return
                  setDisclosureOpen(false)
                  setAcknowledgedAccount(null)
                  void runAction('restart', onPrepareAgain)
                }}
              >
                {isEn ? 'Start a new read' : '重新读取'}
              </button>
            )}
            {completionActions}
            {diagnostic}
          </div>
        </div>
      )}
    </>
  )
  const beginButton = (
    <>
      <button
        className={
          renderParts && capability === 'ready' ? 'button button--primary' : 'button button--quiet'
        }
        type="button"
        aria-expanded={false}
        aria-controls={disclosureId}
        disabled={preparationBlocked || targetMissing || pendingBlocksReplacement}
        onClick={() => {
          if (!preparationBlocked && !targetMissing && !pendingBlocksReplacement)
            setDisclosureOpen(true)
        }}
      >
        {renderParts && capability === 'ready'
          ? isEn
            ? 'Start read'
            : '开始读取'
          : isEn
            ? 'Prepare Quick Read'
            : '准备资产快读'}
      </button>
    </>
  )
  const disclosure = (
    <AssetQuickReadDisclosure
      key="quick-read-actions"
      isEn={isEn}
      renderParts={Boolean(renderParts)}
      disclosureOpen={disclosureOpen}
      disclosureId={disclosureId}
      targetMissing={targetMissing}
      beginButton={beginButton}
      onContinueScanning={onContinueScanning}
      riskNoticeHref={riskNoticeHref}
      acknowledged={acknowledged}
      preparationBlocked={preparationBlocked}
      available={available}
      onAcknowledge={(checked) => setAcknowledgedAccount(checked ? riskAccountKey : null)}
      onStart={() => void start()}
      closeDisclosure={closeDisclosure}
      capability={capability}
      connectionButton={connectionButton}
      startTriggerRef={startTriggerRef}
      startLabel={t('quickRead.actions.start')}
      stageActive={stageActive}
      installer={installer}
      resumeAvailable={Boolean(resumeAvailable)}
      preparationRecovery={preparationRecovery}
      diagnostic={diagnostic}
      onPrepareAgain={
        onPrepareAgain
          ? () => {
              setDisclosureOpen(false)
              setAcknowledgedAccount(null)
              void runAction('restart', onPrepareAgain)
            }
          : undefined
      }
      actionBlocked={actionBlocked}
    />
  )
  const stopLabel = isEn
    ? stopPending
      ? 'Stopping…'
      : 'Stop Quick Read'
    : stopPending
      ? '正在停止…'
      : '停止本次资产快读'
  const stopButton = (
    <>
      {captureBusy &&
        onStop &&
        (renderParts ? (
          <div className="asset-quick-read__actions">
            <button
              className="button button--quiet"
              type="button"
              disabled={stopPending}
              onClick={() => void stop()}
            >
              {stopLabel}
            </button>
            {diagnostic}
          </div>
        ) : (
          <button
            className="button button--quiet"
            type="button"
            disabled={stopPending}
            onClick={() => void stop()}
          >
            {stopLabel}
          </button>
        ))}
    </>
  )
  const preparationTools = (
    <div key="quick-read-preparation" className="asset-quick-read__tools">
      {preparation}
    </div>
  )
  const preparationActions = !captureBusy && state !== 'received' ? disclosure : null
  if (renderParts)
    return (
      <ScannerPreparationStatus.Provider value={setInstallerStatus}>
        {renderParts({
          stageActive,
          preparation: (
            <section
              className="asset-quick-read asset-quick-read--compact"
              aria-labelledby={headingId}
            >
              {heading}
              {scope}
              {showReadSteps && <ScannerMethodSteps method="读取" currentStep={currentStep} />}
              {!stageActive && (
                <div className="scanner-workbench__body scanner-workbench__body--prepare">
                  {showSavedResult ? (
                    <>
                      <div className="asset-quick-read__resume-summary">
                        <h4>{isEn ? 'Previous Read Is Ready to Review' : '上次读取尚未导入'}</h4>
                        <p>
                          {isEn
                            ? 'The result is saved locally. Review it before importing. You can continue without reconnecting or reading again.'
                            : '结果已保存在本机，可以继续检查后导入，无需重新连接或读取。'}
                        </p>
                      </div>
                      <div className="asset-quick-read__actions asset-quick-read__resume-actions">
                        {preparationRecovery}
                        <span>
                          {isEn
                            ? 'Review the result to import, export, or discard it. A new read can replace this result after you discard it.'
                            : '继续检查后可导入、导出或放弃；放弃前不会替换这份结果。'}
                        </span>
                        {diagnostic}
                      </div>
                    </>
                  ) : liveReadAvailable ? (
                    <>
                      {unsupportedClient ? (
                        <div className="asset-quick-read__game-preparation" role="status">
                          <h4>{isEn ? 'Update or alternate import' : '升级工具或其他导入方式'}</h4>
                          <p>{globalAdvice}</p>
                        </div>
                      ) : checkingClient ? (
                        <div className="asset-quick-read__game-preparation" aria-hidden="true" />
                      ) : (
                        <div className="asset-quick-read__game-preparation">
                          <h4>{isEn ? 'Prepare the Game' : '准备游戏'}</h4>
                          <ul>
                            <li>
                              {isEn
                                ? 'Finish game updates and shader compilation, then exit the game client completely.'
                                : '完成游戏更新及首次着色器编译，然后完全退出客户端。'}
                            </li>
                            <li>{launcherPreparation}</li>
                            <li>
                              {isEn
                                ? `Select ${t('quickRead.actions.start')}. Once ready, launch the game, sign in and enter the game.`
                                : '点击“一键读取”，看到“已就绪”后立即启动游戏，登录并进入游戏。'}
                            </li>
                          </ul>
                        </div>
                      )}
                      {preparationTools}
                      <div
                        className="asset-quick-read__connection-summary"
                        data-ready={capability === 'ready' || undefined}
                      >
                        {status}
                      </div>
                      {preparationActions}
                      {extras}
                    </>
                  ) : (
                    preparationRecovery
                  )}
                </div>
              )}
            </section>
          ),
          task: stageActive ? (
            <div className="asset-quick-read__task">
              {pendingInspection ? (
                <p role="status">
                  {isEn
                    ? 'Checking the local Quick Read file. Your account is unchanged.'
                    : '正在检查本机资产快读文件，账户尚未修改。'}
                </p>
              ) : (
                <>
                  {state !== 'completed' &&
                    state !== 'timed_out' &&
                    (state !== 'received' || pendingAction || errorMessage || actionError) &&
                    !(
                      typeof workbenchExtras === 'function' &&
                      (actionError || ['error', 'stopped'].includes(state))
                    ) &&
                    status}
                  {taskContent}
                  {stopButton}
                  {['error', 'stopped', 'timed_out'].includes(state) && (
                    <>
                      <QuickReadDetail
                        compact
                        className="asset-quick-read__issues asset-quick-read__failure"
                        label={
                          state === 'stopped'
                            ? isEn
                              ? 'Quick Read Stopped'
                              : '读取已停止'
                            : state === 'timed_out'
                              ? isEn
                                ? 'Timed Out Before All Data Arrived'
                                : '等待已结束 · 未收到完整数据'
                              : isEn
                                ? 'Quick Read Incomplete. Try Again.'
                                : '读取未完成 · 可重试'
                        }
                      >
                        {state === 'timed_out' ? (
                          <p role={diagnosticAction ? undefined : 'status'}>{compactStatus}</p>
                        ) : typeof workbenchExtras === 'function' && errorMessage ? (
                          <p>{compactStatus}</p>
                        ) : (
                          <>
                            <p>{t(`quickRead.state.${state}`)}</p>
                            {typeof workbenchExtras === 'function' &&
                              compactStatus !== t(`quickRead.state.${state}`) && (
                                <p>{compactStatus}</p>
                              )}
                          </>
                        )}
                      </QuickReadDetail>
                      <div className="asset-quick-read__retry">{disclosure}</div>
                    </>
                  )}
                </>
              )}
              {extras}
            </div>
          ) : null,
        })}
      </ScannerPreparationStatus.Provider>
    )
  return (
    <section className="asset-quick-read" aria-labelledby={headingId}>
      {heading}
      {showReadSteps && <AssetQuickReadProgress currentStep={currentStep} />}
      {scope}
      {state !== 'completed' && status}
      {preparation}
      {state === 'idle' && preparationRecovery}
      {taskContent}
      {disclosure}
      {stopButton}
    </section>
  )
}
