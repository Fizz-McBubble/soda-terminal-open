import { loopbackAccessBlocked, loopbackMessage } from '../scanner/loopbackAccess'
import { installerConnectionHint } from '../scanner/installerTransferStatus'
import { useState, type ReactNode, type RefObject } from 'react'
import { AlertTriangle, Check, ChevronRight, LoaderCircle, ScanLine } from 'lucide-react'
import { ExplanationPopover } from '../components/ExplanationPopover'
import { useI18n } from '../i18n'
import { type ScannerAssistantSnapshot } from '../scanner/runtime'
import { createPrepareChecks } from './scannerPrepareChecks'
import {
  ScannerPrepareGuidance,
  ScannerWindowModeGuidance,
} from './ScannerPrepareChecklist.guidance'
import {
  scannerEscapeHint,
  scannerSnapshotErrorGuidance,
} from './scannerAssistantStatePresentation'
import { ScannerPreparationStatus, type PreparationStatus } from './ScannerPreparationStatus'

export function PrepareChecklist({
  snapshot,
  diagnosticFeedback,
  resumeAction,
  actionPending = false,
  eyebrow,
  title,
  body,
  headingRef,
  targetReady,
  targetPanel,
  installer,
  accountDisclosure,
  fallbackJson,
  onStart,
  onRecover,
  onReconnect,
  onRevoke,
  compact = false,
  blocked = false,
}: {
  snapshot: ScannerAssistantSnapshot
  diagnosticFeedback?: ReactNode
  resumeAction?: ReactNode
  actionPending?: boolean
  eyebrow: string
  title: string
  body: string
  headingRef: RefObject<HTMLHeadingElement | null>
  targetReady: boolean
  targetPanel: ReactNode
  installer?: ReactNode
  accountDisclosure: ReactNode
  fallbackJson?: ReactNode
  onStart: () => void
  onRecover?: () => void
  onReconnect: () => void
  onRevoke?: () => void
  compact?: boolean
  blocked?: boolean
}) {
  const { locale } = useI18n()
  const isEn = locale === 'en'
  const [installerStatus, setInstallerStatus] = useState<PreparationStatus>({
    text: '',
    pending: false,
  })
  const currentConnection = {
    state: snapshot.state,
    actionPending,
    message: snapshot.error?.userMessage,
    remedy: snapshot.error?.remedy,
  }
  const [reportedConnection, setReportedConnection] = useState(currentConnection)
  if (
    reportedConnection.state !== currentConnection.state ||
    reportedConnection.actionPending !== actionPending ||
    reportedConnection.message !== currentConnection.message ||
    reportedConnection.remedy !== currentConnection.remedy
  ) {
    setReportedConnection(currentConnection)
    if (
      actionPending ||
      ['connecting', 'checking', 'awaiting_elevation', 'connection_failed'].includes(snapshot.state)
    )
      setInstallerStatus({ text: '', pending: false })
  }
  const checks = createPrepareChecks(snapshot, locale)
  const readyCount = checks.filter((check) => check.status === 'ready').length
  const checksReady = checks.every((check) => check.status === 'ready')
  const startReady =
    targetReady &&
    !['connecting', 'checking', 'awaiting_elevation'].includes(snapshot.state) &&
    snapshot.readiness.helperConnected &&
    snapshot.distribution?.state === 'ready'
  const totalReady = readyCount + (targetReady ? 1 : 0)
  const totalChecks = checks.length + 1
  const checking = ['connecting', 'checking', 'awaiting_elevation'].includes(snapshot.state)
  const unchecked = snapshot.state === 'unchecked'
  const requestInFlight =
    actionPending || snapshot.state === 'checking' || snapshot.state === 'awaiting_elevation'
  const stoppedByEscape =
    (snapshot.state === 'ready' || unchecked) && snapshot.stopReason === 'escape'
  const showEscapeHint =
    snapshot.state === 'ready' &&
    startReady &&
    !blocked &&
    !requestInFlight &&
    !stoppedByEscape &&
    snapshot.capabilities?.includes('scan_escape')
  const waitingForPlayer = snapshot.state === 'ready' && !snapshot.prepare
  const needsConnection = !snapshot.readiness.helperConnected
  const canSelectTarget =
    compact && !targetReady && !needsConnection && !blocked && !requestInFlight
  const headingId = compact ? 'scanner-preparation-heading' : 'scanner-stage-heading'
  const observedFailures = snapshot.prepare
    ? checks.filter((check) =>
        check.id === 'filters'
          ? snapshot.prepare?.playerChecks?.filtersClear === false
          : check.id === 'overlay'
            ? snapshot.prepare?.playerChecks?.overlayClear === false
            : check.id === 'warehouse-ready' && check.status === 'blocked',
      )
    : []
  const Heading = compact ? 'h4' : 'h2'
  const gateExplanation = startReady
    ? isEn
      ? 'Scanning starts once the game view and Drive Disc Storage pass the checks.'
      : '画面和驱动仓库检查通过后才开始扫描。'
    : !targetReady
      ? isEn
        ? 'Select or create a target account first.'
        : '请先选择本次扫描要更新的账户。'
      : installerConnectionHint(locale)
  const showInstallerStatus =
    compact &&
    !requestInFlight &&
    !checking &&
    Boolean(installerStatus.text) &&
    (needsConnection ||
      installerStatus.pending ||
      snapshot.distribution?.state === 'update_available')
  const failure =
    snapshot.error && (isEn || snapshot.error.diagnosticCode || snapshot.diagnostics?.code)
      ? scannerSnapshotErrorGuidance(snapshot, locale)
      : null
  const remedy = failure?.nextAction || snapshot.error?.remedy
  const blockedByBrowser =
    needsConnection &&
    snapshot.error?.diagnosticCode === 'helper_unavailable' &&
    loopbackAccessBlocked()
  const currentBody =
    blockedByBrowser && !actionPending
      ? loopbackMessage(isEn)
      : actionPending &&
          needsConnection &&
          !['checking', 'awaiting_elevation'].includes(snapshot.state)
        ? isEn
          ? 'Open Screen Scan on this PC. If your browser asks, allow this site to connect to the local app.'
          : '请在这台电脑上打开画面扫描。若浏览器询问本地网络权限，请允许本站连接。'
        : compact
          ? snapshot.state === 'connection_failed'
            ? failure && snapshot.readiness.helperConnected
              ? [failure.problem, failure.nextAction].join(isEn ? ' ' : '')
              : remedy || body
            : gateExplanation
          : body

  return (
    <ScannerPreparationStatus.Provider value={compact ? setInstallerStatus : null}>
      <section
        className={`scanner-prepare${compact ? ' scanner-prepare--compact' : ''} scanner-prepare--${checksReady && targetReady ? 'ready' : checking ? 'checking' : waitingForPlayer ? 'prompt' : 'blocked'}${snapshot.state === 'connection_failed' ? ' scanner-prepare--connection-failed' : ''}${diagnosticFeedback ? ' scanner-prepare--with-feedback' : ''}`}
        aria-labelledby={headingId}
        data-prepare-gate={startReady ? 'ready' : 'blocked'}
      >
        {compact && !checking && observedFailures.length === 0 && (
          <section
            className="scanner-prepare__requirements"
            aria-label={isEn ? 'Pre-scan requirements' : '扫描前必需条件'}
          >
            <h4>{isEn ? 'Prepare the Game' : '准备游戏'}</h4>
            <ul>
              <li>
                {isEn
                  ? 'Open Drive Disc Storage, clear filters, close pop-ups and sidebars, then select the first disc. Full scans and marking both use the default Rarity order.'
                  : '打开「驱动仓库」，清除筛选，关闭弹窗和侧栏，回到第一格。完整扫描和补标都用「稀有度」默认排序，无需切换。'}
              </li>
              <li>
                <ScannerWindowModeGuidance />
              </li>
              <li>
                {isEn
                  ? 'Screen Scan brings the game to the front and restores it if minimized. Keep it visible. Avoid mouse or keyboard input and switching windows.'
                  : '游戏会切到前台，若已最小化会先恢复。扫描时保持画面可见，勿操作键鼠或切换窗口。'}
                {showEscapeHint && scannerEscapeHint(isEn)}
              </li>
            </ul>
          </section>
        )}
        <header
          className="scanner-prepare__intro"
          data-ready={(startReady && !needsConnection && !blocked) || undefined}
        >
          {!compact && <span>{eyebrow}</span>}
          <div className={compact ? 'scanner-prepare__status-row' : undefined}>
            <Heading id={headingId} ref={headingRef} tabIndex={-1}>
              {showInstallerStatus ? (isEn ? 'Screen Scan installer' : '画面扫描安装包') : title}
            </Heading>
            {compact &&
              snapshot.prepare &&
              (observedFailures.length > 0 || snapshot.prepare.observedTotal != null) && (
                <ExplanationPopover
                  className="scanner-prepare__observations"
                  closeLabel={isEn ? 'Close pre-scan results' : '关闭实际准备检查结果'}
                  label={isEn ? 'Check results' : '检查结果'}
                  title={isEn ? 'Pre-scan check results' : '实际准备检查结果'}
                  variant="text"
                >
                  {snapshot.prepare?.geometry?.client && (
                    <p>
                      {isEn ? 'Game view: ' : '检测画面：'}
                      {snapshot.prepare.geometry.client.width} ×{' '}
                      {snapshot.prepare.geometry.client.height}
                    </p>
                  )}
                  {snapshot.prepare?.observedTotal != null && (
                    <p>
                      {isEn ? 'Inventory count: ' : '检测仓库数量：'}
                      {snapshot.prepare.observedTotal} / 3000
                    </p>
                  )}
                </ExplanationPopover>
              )}
          </div>
          <p
            id={compact ? 'scanner-gate-explanation' : undefined}
            aria-live={compact ? 'polite' : undefined}
          >
            {stoppedByEscape &&
              !requestInFlight &&
              !showInstallerStatus &&
              (isEn ? 'Scan stopped. Nothing was imported. ' : '扫描已停止，本次未导入。')}
            {showInstallerStatus
              ? installerStatus.text
              : stoppedByEscape && unchecked && !requestInFlight
                ? null
                : currentBody}
          </p>
          {!compact &&
          snapshot.state === 'connection_failed' &&
          remedy &&
          !body.includes(remedy) ? (
            <p>{remedy}</p>
          ) : null}
        </header>
        {compact && observedFailures.length > 0 && (
          <ul
            className="scanner-prepare__blocking-reasons"
            aria-label={isEn ? 'Issues to resolve before scanning' : '扫描前需处理的问题'}
          >
            {observedFailures.map((check) => (
              <li key={check.id}>{check.feedback}</li>
            ))}
          </ul>
        )}

        <div className="scanner-prepare__primary">
          {targetPanel && <ol className="scanner-prepare__account">{targetPanel}</ol>}

          <div className="scanner-prepare__actions">
            {canSelectTarget ? (
              <a
                className="button button--primary scanner-web__primary-action"
                href="#scanner-target"
              >
                <ScanLine aria-hidden="true" size={19} />
                {isEn ? 'Select target account' : '选择目标账户'}
              </a>
            ) : (
              <button
                className="button button--primary scanner-web__primary-action"
                type="button"
                disabled={blocked || requestInFlight || (!startReady && !needsConnection)}
                aria-busy={actionPending}
                aria-describedby="scanner-gate-explanation"
                title={
                  !targetReady && !needsConnection
                    ? isEn
                      ? 'Select or create a target account first.'
                      : '请先创建或选择目标账户'
                    : undefined
                }
                onClick={() => {
                  const action = startReady
                    ? onStart
                    : needsConnection
                      ? (onRecover ?? onReconnect)
                      : undefined
                  if (action) {
                    setInstallerStatus({ text: '', pending: false })
                    action()
                  }
                }}
              >
                <ScanLine aria-hidden="true" size={19} />
                {!startReady && needsConnection
                  ? actionPending
                    ? isEn
                      ? 'Connecting…'
                      : '正在连接画面扫描'
                    : unchecked
                      ? isEn
                        ? 'Connect'
                        : '连接画面扫描'
                      : isEn
                        ? 'Reconnect'
                        : '重新连接画面扫描'
                  : snapshot.state === 'awaiting_elevation'
                    ? isEn
                      ? 'Waiting for Admin Prompt'
                      : '等待 Windows 权限确认'
                    : snapshot.state === 'checking'
                      ? isEn
                        ? 'Checking…'
                        : '正在检查'
                      : snapshot.state === 'connection_failed'
                        ? isEn
                          ? 'Retry Scan'
                          : '重新扫描'
                        : isEn
                          ? 'Start Scan'
                          : '开始扫描'}
                <ChevronRight aria-hidden="true" size={18} />
              </button>
            )}
            {installer}
            {compact &&
              onRevoke &&
              snapshot.readiness.helperConnected &&
              snapshot.state === 'ready' && (
                <button
                  className="button button--quiet"
                  type="button"
                  disabled={blocked}
                  onClick={onRevoke}
                >
                  {isEn ? 'Revoke access' : '断开授权'}
                </button>
              )}
            {resumeAction}
            {compact && diagnosticFeedback}
          </div>
        </div>

        {!compact && diagnosticFeedback ? (
          <div className="scanner-prepare__feedback">{diagnosticFeedback}</div>
        ) : null}

        {!compact && (
          <section
            className="scanner-prepare__details"
            aria-label={isEn ? 'Local preparation' : '本机准备条件'}
          >
            <div className="scanner-prepare__details-heading">
              <h3>{isEn ? 'Local preparation' : '本机准备条件'}</h3>
            </div>
            {accountDisclosure ? (
              <div className="scanner-prepare__account-disclosure">{accountDisclosure}</div>
            ) : null}
            <p id="scanner-gate-explanation" aria-live="polite">
              {gateExplanation}
            </p>
            <div className="scanner-prepare__summary">
              <strong>
                {waitingForPlayer && targetReady
                  ? isEn
                    ? 'Check whether the game is ready'
                    : '点击后检查游戏是否就绪'
                  : unchecked || needsConnection
                    ? isEn
                      ? 'Connect Screen Scan first'
                      : '先连接画面扫描'
                    : checksReady && targetReady
                      ? isEn
                        ? `All ${totalChecks} checks passed`
                        : `${totalChecks} 项准备全部通过`
                      : isEn
                        ? `${totalReady} / ${totalChecks} checks passed`
                        : `${totalReady} / ${totalChecks} 项准备已通过`}
              </strong>
              <b aria-live="polite">
                {checksReady && targetReady
                  ? isEn
                    ? 'Ready'
                    : '可以开始'
                  : startReady
                    ? isEn
                      ? 'Checks run automatically when you start'
                      : '点击后自动检查'
                    : checking
                      ? isEn
                        ? 'Connecting to Screen Scan'
                        : '正在连接画面扫描'
                      : unchecked
                        ? isEn
                          ? 'Select Connect'
                          : '点击连接'
                        : isEn
                          ? 'Not ready yet'
                          : '暂不可开始'}
              </b>
            </div>
            <ScannerPrepareGuidance isEn={isEn} />

            <ol
              className="scanner-prepare__checks"
              aria-label={isEn ? 'Local preparation checklist' : '本机准备检查项'}
            >
              {checks.map((check, index) => (
                <li
                  className={`scanner-prepare__check is-${check.status}${index % 2 ? ' is-right-column' : ''}${index >= 2 ? ' is-lower-row' : ''}`}
                  key={check.id}
                >
                  {check.status === 'unchecked' ? null : (
                    <span className="scanner-prepare__check-icon" aria-hidden="true">
                      {check.status === 'ready' ? (
                        <Check size={16} strokeWidth={3} />
                      ) : check.status === 'checking' ? (
                        <LoaderCircle size={16} />
                      ) : (
                        <AlertTriangle size={16} />
                      )}
                    </span>
                  )}
                  <div>
                    <strong>{check.label}</strong>
                    {check.id === 'local-scanner' &&
                    onRevoke &&
                    snapshot.readiness.helperConnected &&
                    snapshot.state === 'ready' ? (
                      <span className="scanner-prepare__instruction-row">
                        <span className="scanner-prepare__instruction">{check.instruction}</span>
                        <button
                          className="scanner-prepare__revoke"
                          type="button"
                          disabled={blocked}
                          onClick={onRevoke}
                        >
                          {isEn ? 'Revoke access' : '断开授权'}
                        </button>
                      </span>
                    ) : (
                      <span className="scanner-prepare__instruction">{check.instruction}</span>
                    )}
                    {check.status === 'ready' || check.status === 'blocked' ? (
                      <small className="scanner-prepare__feedback">{check.feedback}</small>
                    ) : null}
                  </div>
                </li>
              ))}
            </ol>
          </section>
        )}
        {!compact && fallbackJson}
      </section>
    </ScannerPreparationStatus.Provider>
  )
}
