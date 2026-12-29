import { browserRelease } from '../offline/browserRelease'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { candidateIssueCountLabel } from '../assetQuickRead/candidateIssueGuidance'
import { sanitizeAssetDiagnostic, type AssetDiagnosticReport } from '../assetQuickRead/diagnostics'
import {
  assetFeedbackFailureMessage,
  readAssetReceipt,
  submitAssetFeedback,
} from '../assetQuickRead/feedback'
import { useFeedbackDelivery } from '../scanner/automaticFeedback'
import { DiagnosticEntry, DiagnosticPopover } from './DiagnosticFeedbackPresentation'
import { useI18n } from '../i18n'
import { assetQuickReadConnectionGuidance } from './assetQuickReadControllerContract'
import { assetFailureGuidance } from '../assetQuickRead/diagnosticGuidance'
import './scanner-guide.css'
import './scanner-diagnostic-feedback.css'

// Only used for current failures without a specific identity reason. A different public release is a recovery
// option, never evidence that an identity conflict can be ignored.
function IdentityRecovery({ fallback }: { fallback: string }) {
  const { locale } = useI18n()
  const [changed, setChanged] = useState(false)
  useEffect(() => {
    const current = browserRelease()
    const community = import.meta.env.VITE_SODA_COMMUNITY_BUILD === 'true'
    if (!current || (!community && import.meta.env.VITE_SODA_PUBLIC_BUILD !== 'true')) return
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 3500)
    void fetch('/offline-shell-manifest.json', {
      cache: 'no-store',
      credentials: 'omit',
      signal: controller.signal,
    })
      .then((response) => (response.ok ? response.json() : null))
      .then((manifest) => {
        if (
          !controller.signal.aborted &&
          typeof manifest?.releaseId === 'string' &&
          /^[a-zA-Z0-9._-]{8,80}$/.test(manifest.releaseId) &&
          manifest.releaseId !== current &&
          (community ? manifest.browserCompute : manifest.publicCoreSeparated) === true
        )
          setChanged(true)
      })
      .catch(() => undefined)
      .finally(() => clearTimeout(timer))
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [])
  if (!changed) return fallback
  return locale === 'en'
    ? 'The site has changed. Keep your inventory and read result. Save your edits, refresh, then resume the last read and check the target account.'
    : '网站版本已变化。保留库存和读取结果，保存编辑后刷新，再点「继续上次读取」核对目标账户。'
}

export function AssetQuickReadFeedback({
  report,
  workspaceMessage,
  workspaceMessageRole,
  previous = false,
  inline = false,
}: {
  report: AssetDiagnosticReport | null
  workspaceMessage?: string
  workspaceMessageRole?: 'alert' | 'status'
  previous?: boolean
  inline?: boolean
}) {
  const { locale } = useI18n()
  const isEn = locale === 'en'
  const safe = sanitizeAssetDiagnostic(report)
  const delivery = useFeedbackDelivery(safe)
  const key = safe ? JSON.stringify(safe) : ''
  const current = useRef(key)
  const pending = useRef<string | null>(null)
  const [state, setState] = useState<{
    key: string
    notice?: 'sending' | 'received' | 'copied' | 'copyFailed' | 'downloadFailed'
    failure?: unknown
    pending?: boolean
    receivedAt?: string
  } | null>(null)
  useLayoutEffect(() => {
    current.current = key
  }, [key])
  if (!safe) return null
  const receipt = readAssetReceipt(safe)
  const shown = state?.key === key ? state : null
  const receivedAt = shown?.receivedAt ?? receipt?.receivedAt ?? delivery?.receivedAt
  const sending = shown?.pending || delivery?.pending
  async function send() {
    if (!safe || pending.current === key || sending || receivedAt) return
    pending.current = key
    setState({ key, notice: 'sending', pending: true })
    try {
      const ack = await submitAssetFeedback(safe)
      if (current.current === key) setState({ key, notice: 'received', receivedAt: ack.receivedAt })
    } catch (error) {
      if (current.current === key) setState({ key, failure: error })
    } finally {
      if (pending.current === key) pending.current = null
    }
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(JSON.stringify(safe, null, 2))
      if (current.current === key) setState({ key, notice: 'copied', receivedAt })
    } catch {
      if (current.current === key) setState({ key, notice: 'copyFailed', receivedAt })
    }
  }
  function download() {
    let url: string | undefined
    try {
      url = URL.createObjectURL(
        new Blob([JSON.stringify(safe, null, 2)], { type: 'application/json' }),
      )
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = `soda-asset-diagnostic-${safe!.reportId}.json`
      anchor.click()
    } catch {
      if (current.current === key) setState({ key, notice: 'downloadFailed', receivedAt })
    } finally {
      if (url) {
        const objectUrl = url
        setTimeout(() => URL.revokeObjectURL(objectUrl), 0)
      }
    }
  }
  const guidance: Record<string, { problem: string; nextAction: string }> = {
    connection: {
      problem: isEn ? 'Quick Read could not connect.' : '资产快读未能连接。',
      nextAction: isEn
        ? 'Check that the tool is installed, allow local device access in your browser and reconnect.'
        : '确认工具已安装，并允许浏览器访问本机设备后重新连接。',
    },
    permission: {
      problem: isEn ? 'Quick Read permission was not confirmed.' : '资产快读权限确认没有完成。',
      nextAction: isEn
        ? 'Reconnect or start a new read and check for the Windows permission prompt.'
        : '重新连接或开始读取，留意本次 Windows 权限提示。',
    },
    startup: {
      problem: isEn ? 'Quick Read could not start this read.' : '资产快读未能启动本次读取。',
      nextAction: isEn
        ? 'The cause is unknown. Check that the tool is ready and try again.'
        : '暂时无法确定原因，请检查工具状态后重试。',
    },
    waiting: {
      problem: isEn
        ? 'Quick Read did not receive all the expected data.'
        : '资产快读未收到完整数据。',
      nextAction: isEn
        ? 'Wait until the game has started and you have signed in. If the data still does not arrive, start a new read.'
        : '确认已完整启动游戏并登录；仍未收到数据时可重新读取。',
    },
    result: {
      problem: isEn ? 'The Quick Read result failed validation.' : '资产快读结果未通过读取检查。',
      nextAction: isEn
        ? 'Run a new read or select a complete result file.'
        : '重新读取或选择完整的结果文件。',
    },
    import: {
      problem: isEn ? 'The Quick Read import did not complete.' : '资产快读结果未完成导入。',
      nextAction: isEn
        ? 'Check the target account and the result, then confirm the import again.'
        : '检查当前接收账户和结果，再重新确认导入。',
    },
  }
  const statusOnly = safe.outcome !== 'failed'
  const detailedFailureHint = statusOnly
    ? undefined
    : assetFailureGuidance(safe.code, safe.evidence, locale, Boolean(receivedAt || sending))
  const hint = statusOnly
    ? {
        problem:
          safe.outcome === 'completed'
            ? isEn
              ? 'Import complete.'
              : '本次导入已完成。'
            : safe.evidence.jobState === 'capturing'
              ? isEn
                ? 'Waiting for the read result.'
                : '正在等待读取结果。'
              : safe.evidence.jobState === 'received'
                ? isEn
                  ? 'The read result is ready.'
                  : '读取结果已就绪。'
                : safe.evidence.jobState === 'starting'
                  ? isEn
                    ? 'Preparing Quick Read.'
                    : '正在准备资产快读。'
                  : isEn
                    ? 'You can review and report the current status.'
                    : '可查看当前状态并反馈。',
        nextAction: isEn
          ? 'Report the current status if something looks wrong.'
          : '操作异常时可反馈当前状态。',
      }
    : ((safe.code === 'import_recovery_limit_reached'
        ? {
            problem: isEn
              ? 'Quick Read recovery copies have reached the limit.'
              : '资产快读恢复副本已达上限。',
            nextAction: isEn
              ? 'Open Account & Backup, download and keep an older recovery copy, then confirm removal of its local copy before continuing.'
              : '在账户与备份中下载并保管旧副本，再确认移除本机副本后继续。',
          }
        : safe.code === 'import_snapshot_reused'
          ? {
              problem: isEn
                ? 'This result was already imported, or the account changed after recovery.'
                : '这份读取结果已使用，或账户在恢复后已有修改。',
              nextAction: isEn
                ? 'Run a new read, review the latest assets, then confirm the import.'
                : '重新读取最新资产，再检查并确认导入。',
            }
          : (assetQuickReadConnectionGuidance(safe.code, safe.evidence.connectionStage, locale) ??
            detailedFailureHint ??
            guidance[safe.stage])) ?? {
        problem: isEn
          ? 'Quick Read could not complete this operation.'
          : '资产快读未完成本次操作。',
        nextAction: isEn ? 'Check that the tool is ready and retry.' : '检查工具准备状态后重试。',
      })
  const title = isEn
    ? previous
      ? 'Last Quick Read Diagnostics'
      : 'Quick Read Diagnostics'
    : previous
      ? '上次资产快读诊断'
      : '资产快读诊断'
  const prefix = previous ? (isEn ? 'Previous record: ' : '上次记录：') : ''
  const notices = {
    sending: isEn ? 'Sending…' : '正在发送…',
    received: isEn ? 'Feedback received.' : '已收到反馈。',
    copied: isEn ? 'Diagnostics copied.' : '已复制诊断。',
    copyFailed: isEn
      ? 'Copy failed. You can download the diagnostics.'
      : '复制未完成，可下载诊断。',
    downloadFailed: isEn
      ? 'Download failed. Retry or copy the diagnostics.'
      : '下载未完成，可重试或复制诊断。',
  }
  const metadata: string[] = []
  if (safe.versions.bridge) metadata.push(`Bridge ${safe.versions.bridge}`)
  if (typeof safe.evidence.nativeErrorCode === 'number')
    metadata.push(
      isEn
        ? `System error ${safe.evidence.nativeErrorCode}`
        : `系统错误码 ${safe.evidence.nativeErrorCode}`,
    )
  if (typeof safe.evidence.childExitCode === 'number')
    metadata.push(
      isEn
        ? `Quick Read exit code ${safe.evidence.childExitCode}`
        : `快读退出码 ${safe.evidence.childExitCode}`,
    )
  if (typeof safe.evidence.remainingSeconds === 'number')
    metadata.push(
      isEn
        ? `Time remaining: ${safe.evidence.remainingSeconds} s`
        : `剩余等待 ${safe.evidence.remainingSeconds} 秒`,
    )
  if (safe.counts.processed !== null)
    metadata.push(isEn ? `Processed: ${safe.counts.processed}` : `已处理 ${safe.counts.processed}`)
  const uiStateLabels: Record<string, string> = {
    idle: isEn ? 'Disconnected' : '未连接',
    connecting: isEn ? 'Connecting' : '连接中',
    starting: isEn ? 'Preparing' : '准备读取',
    capturing: isEn ? 'Waiting for game data' : '等待游戏数据',
    received: isEn ? 'Result received' : '结果已收到',
    timed_out: isEn ? 'Timed out' : '等待已结束',
    stopped: isEn ? 'Stopped' : '已停止',
    error: isEn ? 'Error' : '发生错误',
    completed: isEn ? 'Import complete' : '导入完成',
  }
  const actionLabels: Record<string, string> = {
    connect: isEn ? 'Connect Quick Read' : '连接资产快读',
    start: isEn ? 'Start read' : '开始读取',
    inspect_file: isEn ? 'Review result file' : '检查结果文件',
    import: isEn ? 'Confirm import' : '确认导入',
    restore: isEn ? 'Undo import' : '撤销导入',
    status_feedback: isEn ? 'Report current status' : '报告界面状态',
  }
  if (safe.evidence.uiState)
    metadata.push(
      isEn
        ? `Interface state: ${uiStateLabels[safe.evidence.uiState]}`
        : `界面状态 ${uiStateLabels[safe.evidence.uiState]}`,
    )
  if (safe.evidence.lastAction)
    metadata.push(
      isEn
        ? `Last action: ${actionLabels[safe.evidence.lastAction]}`
        : `最后操作 ${actionLabels[safe.evidence.lastAction]}`,
    )
  if (safe.evidence.connectionStage) {
    const stages: Record<string, string> = {
      health_probe: isEn ? 'Checking for Quick Read' : '查找资产快读',
      protocol_launch: isEn ? 'Starting Quick Read' : '启动资产快读',
      connect_exchange: isEn ? 'Connection setup' : '建立连接',
    }
    metadata.push(
      isEn
        ? `Failed stage: ${stages[safe.evidence.connectionStage]}`
        : `失败阶段 ${stages[safe.evidence.connectionStage]}`,
    )
  }
  if (typeof safe.evidence.healthProbeAttempts === 'number')
    metadata.push(
      isEn
        ? `Connection checks: ${safe.evidence.healthProbeAttempts}`
        : `连接检查 ${safe.evidence.healthProbeAttempts} 次`,
    )
  if (safe.evidence.candidateStatusReported === false)
    metadata.push(
      isEn
        ? 'This tool version does not report result status.'
        : '此版本的工具未提供读取结果状态。',
    )
  if (safe.evidence.candidateStatus) {
    const candidateStatuses: Record<string, string> = {
      validation_failed: isEn ? 'Result check failed' : '结果未通过检查',
      staged_for_field_review: isEn ? 'Some details need review' : '部分资料需要核对',
      response_semantics_unverified: isEn
        ? 'Game data could not be verified'
        : '尚未确认游戏数据是否可用',
      load_responses_observed: isEn ? 'Game data received' : '已收到游戏数据',
      timed_out: isEn ? 'Read timed out' : '读取超时',
      cancelled: isEn ? 'Cancelled' : '已取消',
      unknown: isEn ? 'Unknown' : '未识别',
    }
    metadata.push(
      isEn
        ? `Result status: ${candidateStatuses[safe.evidence.candidateStatus]}`
        : `读取结果状态 ${candidateStatuses[safe.evidence.candidateStatus]}`,
    )
  }
  if (typeof safe.evidence.candidateIssueCount === 'number') {
    const label = candidateIssueCountLabel(safe.evidence.candidateIssueCount)
    metadata.push(isEn ? `Issues found: ${label}` : `检查发现问题 ${label} 项`)
  }
  if (safe.evidence.captureOpenReason) {
    const reasons: Record<string, string> = {
      file_not_found: isEn ? 'Component missing' : '采集组件缺失',
      access_denied: isEn ? 'Permission denied' : '权限不足',
      sharing_violation: isEn ? 'Component in use' : '采集组件正在被占用',
      invalid_parameter: isEn ? 'Invalid read settings' : '读取设置无效',
      system_resources_unavailable: isEn ? 'System resources unavailable' : '系统资源不可用',
      other: isEn ? 'Other system error' : '其他系统错误',
    }
    metadata.push(
      isEn
        ? `Reading game data: ${reasons[safe.evidence.captureOpenReason]}`
        : `读取游戏数据 ${reasons[safe.evidence.captureOpenReason]}`,
    )
  }
  return (
    <DiagnosticEntry
      title={title}
      inline={inline}
      status={
        workspaceMessage ||
        (receivedAt ? (isEn ? 'Feedback sent.' : '本次反馈已发送。') : `${prefix}${hint.problem}`)
      }
      statusRole={workspaceMessage ? workspaceMessageRole : undefined}
    >
      <DiagnosticPopover
        key={key}
        delivery={delivery}
        title={title}
        problem={(!detailedFailureHint && workspaceMessage) || `${prefix}${hint.problem}`}
        nextAction={
          !statusOnly &&
          !previous &&
          safe.code === 'import_identity_conflict' &&
          !safe.evidence.identityReason ? (
            <IdentityRecovery fallback={hint.nextAction} />
          ) : (
            hint.nextAction
          )
        }
        metadata={metadata}
        receiptId={receivedAt ? safe.reportId : undefined}
        message={
          shown && 'failure' in shown
            ? assetFeedbackFailureMessage(shown.failure, locale)
            : shown?.notice
              ? notices[shown.notice]
              : receivedAt
                ? notices.received
                : sending
                  ? notices.sending
                  : delivery?.unconfirmed
                    ? assetFeedbackFailureMessage(null, locale)
                    : undefined
        }
        actions={
          <>
            <button
              type="button"
              className={statusOnly ? 'button button--quiet' : 'button button--primary'}
              disabled={Boolean(sending) || Boolean(receivedAt)}
              onClick={() => void send()}
            >
              {receivedAt
                ? isEn
                  ? 'Sent'
                  : '已发送'
                : sending
                  ? isEn
                    ? 'Sending…'
                    : '发送中…'
                  : statusOnly
                    ? isEn
                      ? 'Report current status'
                      : '报告界面状态'
                    : isEn
                      ? 'Send feedback'
                      : '发送反馈'}
            </button>
            <button
              type="button"
              className="button button--quiet"
              disabled={Boolean(shown?.pending)}
              onClick={() => void copy()}
            >
              {isEn ? 'Copy diagnostics' : '复制诊断'}
            </button>
            <button type="button" className="button button--quiet" onClick={download}>
              {isEn ? 'Download diagnostics' : '下载诊断'}
            </button>
          </>
        }
      />
    </DiagnosticEntry>
  )
}
