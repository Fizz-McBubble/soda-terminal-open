import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { AlertTriangle, CheckCircle2, Folder, Plug, ShieldCheck } from 'lucide-react'
import './AssetQuickReadEntry.css'
import { focusScannerWorkspaceTarget } from './scannerWorkbenchNavigation'
import { AssetQuickReadDirectoryGuide } from './AssetQuickReadGuide'
import {
  AssetQuickReadHeading,
  AssetQuickReadProgress,
  AssetQuickReadScope,
} from './AssetQuickReadIntroduction'
import { AssetCaptureRiskDetails } from './AssetCaptureMethodsNotice'
import { useI18n } from '../i18n'
import { ScannerMethodSteps } from './ScannerMethodSteps'
import { ScannerPreparationStatus, type PreparationStatus } from './ScannerPreparationStatus'

import type { AssetQuickReadEntryProps } from './assetQuickReadEntryContract'
export type {
  AssetQuickReadEntryProps,
  AssetQuickReadPreview,
  AssetQuickReadState,
} from './assetQuickReadEntryContract'

type PendingAction = 'connect' | 'start' | 'import' | 'export' | 'inspect' | 'discard' | 'restart'
function actionErrorCopy(isEn: boolean): Record<PendingAction | 'stop', string> {
  return {
    connect: isEn
      ? 'Quick Read could not connect. Check that the tool is running, allow local device access in your browser and retry.'
      : '未能连接资产快读。请确认工具已运行，并在浏览器的网站权限中允许本站访问本机设备后重试。',
    start: isEn
      ? 'The read could not start. Check Quick Read and retry.'
      : '启动请求未完成，请检查资产快读状态后重试。',
    import: isEn
      ? 'The import did not finish. Review the result and target account before confirming again.'
      : '导入请求未完成。请检查结果和目标账户，再次确认后重试。',
    export: isEn ? 'Export did not finish. Try again.' : '导出请求未完成，请重试。',
    inspect: isEn ? 'The file check did not finish. Try again.' : '候选文件检查未完成，请重试。',
    discard: isEn
      ? 'The result review could not be closed. Try again. Your account is unchanged.'
      : '关闭结果检查未完成，请重试；账户未修改。',
    restart: isEn
      ? 'Could not return to read preparation. Try again. Imported assets are still saved.'
      : '未能返回读取准备，请重试；已导入的资产保留。',
    stop: isEn
      ? 'Quick Read could not stop. Check its status or try again.'
      : '停止请求未完成，请重试或检查资产快读状态。',
  }
}

function suppliedSeconds(value: number | undefined) {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
    ? Math.floor(value)
    : undefined
}

function QuickReadDetail({
  compact,
  label,
  className,
  children,
}: {
  compact: boolean
  label: string
  className: string
  children: ReactNode
}) {
  return compact ? (
    <section className={`asset-quick-read__detail-entry ${className ?? ''}`} aria-label={label}>
      <p>{label}</p>
      {children}
    </section>
  ) : (
    <details className={className}>
      <summary>{label}</summary>
      {children}
    </details>
  )
}

export function AssetQuickReadEntry({
  capability = 'unavailable',
  connectedBridgeVersion,
  liveReadAvailable = true,
  state = 'idle',
  onConnect,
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
  elapsedSeconds,
  remainingSeconds,
  transactionNotice,
  resultSaveNotice,
  errorMessage,
  completionMessage,
  onClose,
  onContinueScanning,
  blocked = false,
  onViewAssets,
  completionActions,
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
  const available =
    capability === 'ready' && Boolean(onStart) && !targetMissing && !pendingBlocksReplacement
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
  const elapsed = suppliedSeconds(elapsedSeconds)
  const remaining = suppliedSeconds(remainingSeconds)
  const reviewIssueCount = preview?.issues.length ?? 0
  const reviewTitle = isEn
    ? `Import blocked · Items to review: ${reviewIssueCount}`
    : `暂时不能导入 · ${reviewIssueCount} 项需核对`
  const resultSummary = (
    (renderParts ? preview?.compactSummary : undefined) ??
    preview?.validSummary ??
    []
  ).filter((summary) => !renderParts || !summary.startsWith('本次仅检查已出现的代理人和'))

  useEffect(() => {
    if (state === 'received' && preview?.snapshotId && !pendingInspection)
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

  const heading = <AssetQuickReadHeading headingId={headingId} renderParts={Boolean(renderParts)} />
  const steps = <AssetQuickReadProgress currentStep={currentStep} />
  const scope = (
    <AssetQuickReadScope
      renderParts={Boolean(renderParts)}
      connectedBridgeVersion={connectedBridgeVersion}
    />
  )
  const showInstallerStatus = currentStep === 0 && Boolean(installerStatus.text) && !pendingAction
  const compactStatus =
    pendingAction === 'connect'
      ? isEn
        ? 'Checking the Quick Read connection.'
        : '正在检查资产快读连接。'
      : pendingAction === 'start'
        ? isEn
          ? 'Starting Quick Read. Keep the game closed.'
          : '正在提交读取请求，请保持游戏退出。'
        : pendingAction === 'import'
          ? isEn
            ? 'Import in progress.'
            : '正在导入，请等待结果。'
          : currentStep === 0 && installerStatus.text
            ? installerStatus.text
            : actionError
              ? errorMessage || actionErrorCopy(isEn)[actionError]
              : errorMessage ||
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
                    : t(`quickRead.state.${state}`))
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
                    ? isEn
                      ? 'Install first, then connect. (Global players can also drop ZOD JSON above.)'
                      : '首次使用先安装，再连接。'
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
        ) : renderParts && state === 'idle' && capability === 'ready' ? (
          isEn ? (
            'Quick Read is connected and ready for setup.'
          ) : (
            '资产快读已连接，可准备本次资产快读。'
          )
        ) : (
          t(`quickRead.state.${state}`)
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
          role: errorMessage || actionError ? 'alert' : 'status',
        })
      : workbenchExtras
  const diagnostic =
    typeof diagnosticAction === 'function'
      ? diagnosticAction({
          message: compactStatus,
          role: errorMessage || actionError ? 'alert' : 'status',
        })
      : diagnosticAction
  const connectionButton = (
    <>
      <button
        className={
          renderParts && capability !== 'ready' ? 'button button--primary' : 'button button--quiet'
        }
        type="button"
        disabled={!onConnect || preparationBlocked}
        onClick={() => {
          if (onConnect && !preparationBlocked) {
            void runAction('connect', onConnect)
          }
        }}
      >
        {pendingAction === 'connect'
          ? isEn
            ? 'Connecting…'
            : '正在连接资产快读'
          : capability === 'ready'
            ? isEn
              ? 'Reconnect Tool'
              : '重新连接资产快读'
            : isEn
              ? 'Connect Tool'
              : '连接资产快读'}
      </button>
    </>
  )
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
                  : '先单独运行资产快读。这里只填写游戏目录，不读取账号密码。连接仅探测工具；开始读取时才请求管理员权限。'}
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
                    {isEn ? 'Review a Quick Read JSON file' : '检查资产快读 JSON 候选'}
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
          {!renderParts && (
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
                <li>
                  {isEn
                    ? 'Once the tool is ready, launch the game and sign in.'
                    : '工具实际就绪后，才完整启动游戏并登录。'}
                </li>
              </ol>
              <p className="asset-quick-read__muted">
                {isEn
                  ? 'The read waits up to 180 seconds and reports when the required data arrives. In-game stat panels are excluded from capture and import.'
                  : '最长等待 180 秒；所需数据齐全后立即反馈。游戏面板仅用于开发校对，不采集或导入。'}
              </p>
            </div>
          )}
        </div>
      )}
    </>
  )
  const discardButton = (
    <>
      {onDiscard && (
        <button
          className="button button--quiet"
          type="button"
          disabled={actionBlocked}
          onClick={() => {
            if (actionBlocked) return
            setAcknowledgedAccount(null)
            setDisclosureOpen(false)
            void runAction('discard', onDiscard)
          }}
        >
          {isEn ? 'Discard' : '放弃'}
        </button>
      )}
    </>
  )
  const exportButton = (
    <>
      <button
        className="button button--quiet"
        type="button"
        disabled={!onExport || busy}
        onClick={() => {
          if (onExport && !busy) void runAction('export', onExport)
        }}
      >
        {pendingAction === 'export' ? (isEn ? 'Exporting…' : '导出中…') : isEn ? 'Export' : '导出'}
      </button>
    </>
  )
  const taskContent = (
    <>
      {currentStep === 1 && (
        <div className="asset-quick-read__panel">
          {!renderParts && <h3>{isEn ? 'Reading login data' : '读取登录数据'}</h3>}
          {!renderParts && (
            <p>
              {state === 'capturing'
                ? isEn
                  ? 'Launch the game and sign in. You can review the result when the required data arrives.'
                  : '请现在完整启动游戏并登录，收到所需数据后即可进入检查。'
                : isEn
                  ? 'Keep the game closed until Quick Read is ready.'
                  : '请保持游戏退出，等待资产快读实际就绪。'}
            </p>
          )}
          <div className="asset-quick-read__timing">
            {elapsed !== undefined && (
              <span>{isEn ? `Elapsed: ${elapsed} s` : `已等待 ${elapsed} 秒`}</span>
            )}
            {remaining !== undefined && (
              <span>{isEn ? `Remaining: ${remaining} s` : `剩余 ${remaining} 秒`}</span>
            )}
          </div>
          {elapsed === undefined && remaining === undefined && (
            <p className="asset-quick-read__muted">
              {isEn
                ? 'Quick Read has not reported a wait time yet.'
                : '等待时间由资产快读反馈，当前尚未提供。'}
            </p>
          )}
        </div>
      )}
      {state === 'received' && (
        <div className="asset-quick-read__panel asset-quick-read__result-panel">
          <h3 ref={resultHeading} tabIndex={-1}>
            {isEn ? 'Read result' : '本次读取结果'}
          </h3>
          {resultSaveNotice && <p role="alert">{resultSaveNotice}</p>}
          {preview ? (
            <>
              <p className="asset-quick-read__target">
                {isEn ? 'Import to: ' : '导入目标：'}
                <strong>
                  {targetAccountName || (isEn ? 'No target account selected' : '尚未选择目标账户')}
                </strong>
              </p>
              <dl className="asset-quick-read__counts">
                <div>
                  <dt>{isEn ? 'Agents' : '代理人'}</dt>
                  <dd>
                    {preview.counts.agents}
                    {isEn ? '' : ' 位'}
                  </dd>
                </div>
                <div>
                  <dt>{isEn ? 'Total Drive Discs' : '驱动盘总数'}</dt>
                  <dd>
                    {preview.counts.discs}
                    {isEn ? '' : ' 张'}
                  </dd>
                </div>
              </dl>
              {resultSummary.length > 0 && (
                <ul className="asset-quick-read__summary">
                  {resultSummary.map((summary, index) => (
                    <li key={index}>{summary}</li>
                  ))}
                </ul>
              )}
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
              {transactionNotice && importAvailable && <p>{transactionNotice}</p>}
              {!onImport && (
                <p className="asset-quick-read__muted">
                  {isEn
                    ? 'Import is currently unavailable. You can review this result.'
                    : '当前导入尚未接通，可先核对结果。'}
                </p>
              )}
              <div className="asset-quick-read__actions">
                <button
                  className="button button--primary"
                  type="button"
                  disabled={!importAvailable || actionBlocked}
                  onClick={importResult}
                >
                  {pendingAction === 'import'
                    ? isEn
                      ? 'Importing…'
                      : '导入中…'
                    : isEn
                      ? 'Import'
                      : '导入'}
                </button>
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
              <h3>{isEn ? 'Import complete' : '导入完成'}</h3>
              {status}
              <strong>{targetAccountName}</strong>
            </div>
          </div>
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
    <div
      key="quick-read-actions"
      className={disclosureOpen || renderParts ? 'asset-quick-read__disclosure' : undefined}
      id={disclosureId}
    >
      {!renderParts && !disclosureOpen && (
        <div className="asset-quick-read__actions">
          {beginButton}
          {onContinueScanning && (
            <button className="button button--quiet" type="button" onClick={onContinueScanning}>
              {isEn ? 'Use Screen Scan' : '改用画面扫描'}
            </button>
          )}
        </div>
      )}
      {disclosureOpen && !renderParts && (
        <div>
          <h3>
            <AlertTriangle aria-hidden="true" size={20} />
            {isEn ? 'Before you read' : '读取前确认'}
          </h3>
          {riskNoticeHref ? (
            <>
              <p>
                {isEn
                  ? 'Quick Read requires administrator access and a network driver. Review the result and confirm import to update the account.'
                  : '读取需管理员权限和网络驱动；数据先供检查，确认导入后才更新账户。'}
              </p>
              <AssetCaptureRiskDetails label={isEn ? 'Full risk disclosure' : '完整风险说明'} />
            </>
          ) : (
            <>
              <p>
                {isEn
                  ? 'Quick Read is an unofficial experimental feature. HoYoverse has not provided written authorization or endorsed this method.'
                  : '这是非官方实验功能，未取得米哈游对该读取方式的书面授权，也不代表官方认可或推荐。'}
              </p>
              <p>
                <strong>
                  {isEn
                    ? 'Reading network data from a normal login may conflict with game rules and can lead to service restrictions or an account ban. The likelihood is unknown.'
                    : '读取正常登录产生的网络数据可能与游戏规则冲突，存在服务受限或账号封禁风险。处罚概率未知，不能保证账号安全。'}
                </strong>
                {isEn
                  ? 'The absence of public ban reports does not establish account safety.'
                  : '缺少公开封号报告也不能证明安全。'}
              </p>
              <p>
                {isEn
                  ? 'Quick Read needs administrator access, a local network driver and an online configuration check. It reads copies of network data. It does not change game files, inject into the game or modify or replay game traffic.'
                  : '资产快读需要管理员权限和本地网络驱动；配置查询需要联网。采集只接收网络数据副本，不修改游戏文件、不注入游戏进程，不修改或重放游戏通信。'}
              </p>
              <p>
                {isEn
                  ? 'The result stays on your device. Quick Read does not upload snapshots, credentials, raw traffic or keys, or equip, upgrade or dismantle items. Review the target account, counts and contents before confirming an import into Soda.'
                  : '资产结果保存在本地，不上传资产快照、账号凭据、原始流量或密钥，不执行装备、升级或拆解。本次采集不写入\n                Soda 账户；后续须先核对目标账户、数量和内容，再由你另行确认导入。'}
              </p>
              <p>
                {isEn
                  ? 'Unobserved Potential keeps its saved value. Quick Read does not collect in-game stat panels. Game updates or parsing errors can cause missing or incorrect results.'
                  : '未读到的潜能保留原值，游戏面板不采集。游戏更新或解析问题可能导致读取失败、缺失或错误。'}
              </p>
              <p>
                {isEn
                  ? 'You can stop a read. Configuration requests already sent cannot be recalled. Saved results remain on your device, and closing the tool leaves the network driver installed.'
                  : '采集可停止，但已发出的配置请求不能撤回；已保存的本地结果不会自动删除，退出工具不等于卸载网络驱动。'}
              </p>
              <p>
                {isEn
                  ? 'This disclosure explains the scope and risks. It grants no official permission or guarantee of account safety. Statutory developer responsibilities still apply.'
                  : '本声明仅用于告知边界与风险，不构成官方许可或账号安全保证，也不排除开发者依法应承担、不能免除的责任。'}
              </p>
            </>
          )}
          <label className="asset-quick-read__confirmation">
            <input
              type="checkbox"
              checked={acknowledged}
              disabled={preparationBlocked || !available}
              onChange={(event) =>
                setAcknowledgedAccount(event.target.checked ? riskAccountKey : null)
              }
            />
            <span>
              {isEn
                ? 'I have read the risks and choose to start this Quick Read.'
                : '我已阅读上述风险，自主选择开始本次资产快读'}
            </span>
          </label>
          {!renderParts && (
            <div className="asset-quick-read__actions">
              <button
                className="button button--primary"
                type="button"
                disabled={!available || !acknowledged || preparationBlocked}
                onClick={() => void start()}
              >
                {isEn ? 'Start this read' : '开始本次资产快读'}
              </button>
              <button className="button button--quiet" type="button" onClick={closeDisclosure}>
                {isEn ? 'Close risk disclosure' : '关闭风险告知'}
              </button>
              {onContinueScanning && (
                <button
                  className="button button--quiet"
                  type="button"
                  onClick={() => {
                    closeDisclosure()
                    onContinueScanning()
                  }}
                >
                  {isEn ? 'Use Screen Scan or Manual Entry' : '改用画面扫描或手动录入'}
                </button>
              )}
            </div>
          )}
        </div>
      )}
      {renderParts && (
        <>
          <div className="asset-quick-read__actions">
            {capability !== 'ready' ? (
              connectionButton
            ) : targetMissing ? (
              <a className="button button--primary" href="#scanner-target">
                选择目标账户
              </a>
            ) : (
              <button
                ref={startTriggerRef}
                className="button button--primary"
                type="button"
                disabled={!available || preparationBlocked}
                onClick={() => void start()}
              >
                {t('quickRead.actions.start')}
              </button>
            )}
            {!stageActive && installer}
            {!stageActive && !resumeAvailable && preparationRecovery}
            {diagnostic}
            {stageActive && onPrepareAgain && (
              <button
                className="button button--quiet"
                type="button"
                disabled={actionBlocked}
                onClick={() => {
                  setDisclosureOpen(false)
                  setAcknowledgedAccount(null)
                  void runAction('restart', onPrepareAgain)
                }}
              >
                {isEn ? 'Back' : '返回'}
              </button>
            )}
            {onContinueScanning && (
              <button
                className="button button--quiet"
                type="button"
                onClick={() => {
                  closeDisclosure()
                  onContinueScanning()
                }}
              >
                {isEn ? 'Use Screen Scan or Manual Entry' : '改用画面扫描或手动录入'}
              </button>
            )}
          </div>
        </>
      )}
    </div>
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
              <ScannerMethodSteps method="读取" currentStep={currentStep} />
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
                      <div className="asset-quick-read__game-preparation">
                        <h4>{isEn ? 'Prepare the Game' : '准备游戏'}</h4>
                        <ul>
                          <li>
                            {isEn
                              ? 'Finish game updates and shader compilation, then exit the game client completely.'
                              : '完成游戏更新及首次着色器编译，然后完全退出客户端。'}
                          </li>
                          <li>
                            {isEn
                              ? `Select ${t('quickRead.actions.start')} and wait for Ready. Then launch the game and sign in.`
                              : '点击读取，等页面显示“已就绪”后再启动游戏并登录。'}
                          </li>
                        </ul>
                      </div>
                      {preparationTools}
                      <div className="asset-quick-read__connection-summary">{status}</div>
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
                    (state !== 'received' || pendingAction || errorMessage || actionError) &&
                    !(
                      typeof workbenchExtras === 'function' &&
                      (actionError || ['error', 'stopped', 'timed_out'].includes(state))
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
                        <p>{t(`quickRead.state.${state}`)}</p>
                        {typeof workbenchExtras === 'function' && <p>{compactStatus}</p>}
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
      {steps}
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
