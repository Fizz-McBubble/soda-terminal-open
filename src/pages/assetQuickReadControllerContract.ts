import { loopbackAccessBlocked, loopbackGuidance } from '../scanner/loopbackAccess'
import { snapshotRegionLabel } from '../assetQuickRead/gameRegion'
import { assetFailureGuidance } from '../assetQuickRead/diagnosticGuidance'
import {
  AssetQuickReadImportError,
  AssetQuickReadRegionError,
} from '../assetQuickRead/importErrors'
import { getAppLocale, type AppLocale } from '../i18n/locale'
import { playerErrorMessage } from '../application/playerErrorMessage'
import type { ReactNode } from 'react'
import type { AssetQuickReadBridgeClient, AssetBridgeJob } from '../assetQuickRead/bridgeClient'
import type { AssetQuickReadState } from './AssetQuickReadEntry'
import {
  AssetQuickReadRequestError,
  type AssetDiagnosticReport,
} from '../assetQuickRead/diagnostics'
import { AssetQuickReadUnavailableError } from '../assetQuickRead/launcher'

export type Bridge = Pick<
  AssetQuickReadBridgeClient,
  'connect' | 'start' | 'status' | 'cancel' | 'result'
> &
  Partial<Pick<AssetQuickReadBridgeClient, 'clientEdition'>>
export type AssetQuickReadWorkbenchView = {
  preparation: ReactNode
  task: ReactNode | null
  recovery: ReactNode | null
  importHistory?: ReactNode
  state: AssetQuickReadState
  busy: boolean
  hasTask: boolean
  stageActive: boolean
  inspectFile: (file: File) => Promise<void>
}
export type AssetQuickReadControllerProps = {
  blocked?: boolean
  liveReadAvailable?: boolean
  preparationCondensed?: boolean
  onViewAssets?: (tab: 'agents' | 'discs') => void
  riskNoticeHref?: string
  workbench?: (view: AssetQuickReadWorkbenchView) => ReactNode
  targetAccountId?: string
  targetAccountName?: string
  targetRegion?: import('../assetQuickRead/gameRegion').GlobalSnapshotRegion
  activeAccountId?: string
  onImported?: () => void
  onTaskStart?: () => void
  client?: Bridge
}
export function assetQuickReadErrorMessage(error: unknown) {
  const locale = getAppLocale()
  if (error instanceof AssetQuickReadRequestError) {
    if (error.diagnosticCode === 'bridge_unavailable')
      return assetQuickReadConnectionMessage(
        error.diagnosticCode,
        error.diagnostic?.connectionStage,
      )
    const hint = assetFailureGuidance(error.diagnosticCode, null, locale)
    if (hint) return [hint.problem, hint.nextAction].join(locale === 'en' ? ' ' : '')
  }
  if (error instanceof AssetQuickReadRegionError) {
    const en = locale === 'en'
    const label = (r: typeof error.accountRegion) =>
      r === 'CN' ? (en ? 'CN' : '国服') : snapshotRegionLabel(r, en)
    const from = label(error.fileRegion)
    const target = label(error.accountRegion)
    return en
      ? `This result is for ${from}. The selected account is for ${target}. Select or create a ${from} account above. Nothing was imported.`
      : `结果来自${from}，当前账户为${target}。请在顶部选择或新建${from}账户，本次未导入。`
  }
  if (error instanceof AssetQuickReadImportError) {
    const isEn = locale === 'en'
    // Local recovery blockers can name the player's plans. Keep that detail in the
    // confirmation, never in the diagnostic or in a generic failure message.
    if (error.diagnosticCode === 'import_restore_conflict') {
      if (isEn && error.message.startsWith('Saved plans “')) return error.message
      if (!isEn && error.message.startsWith('规划“')) return error.message
    }
    if (error.diagnosticCode === 'import_recovery_limit_reached')
      return isEn
        ? 'The recovery copy limit has been reached. Download and keep an older copy, then remove its local copy.'
        : playerErrorMessage(error, '恢复副本已达上限，请先下载并保管一份旧副本，再移除本机副本。')
    if (error.diagnosticCode === 'import_snapshot_reused')
      return isEn
        ? 'This result was already imported or the account changed after recovery. Run Quick Read again and review your latest assets.'
        : '这份结果已导入，或账户在恢复后有过修改。请重新读取并核对最新资产。'
    const hint = assetFailureGuidance(
      error.diagnosticCode,
      error.identityReason ? { identityReason: error.identityReason } : null,
      locale,
    )
    if (hint) return [hint.problem, hint.nextAction].join(isEn ? ' ' : '')
    return isEn
      ? 'Review the target account and the result before confirming import again.'
      : '请核对目标账户和读取结果，再次确认导入。'
  }
  if (locale !== 'en')
    return playerErrorMessage(error, '无法读取这份结果，请重新读取或选择有效文件。')
  return 'The result could not be read. Run Quick Read again or select a valid result file.'
}
const connectionGuidance = (
  isEn: boolean,
): Record<string, { problem: string; nextAction: string }> => ({
  bridge_unavailable: {
    problem: isEn ? 'Quick Read could not connect.' : '未能连接资产快读。',
    nextAction: isEn
      ? 'Check that the tool is running and allow local device access in your browser’s site permissions. Reconnect, or open Diagnostics if the issue persists.'
      : '请确认工具已运行，并在浏览器的网站权限中允许本站访问本机设备后重试；仍失败时可查看诊断。',
  },
  bridge_incompatible: {
    problem: isEn ? 'This version of Quick Read is incompatible.' : '资产快读版本不兼容。',
    nextAction: isEn ? 'Update Quick Read and reconnect.' : '请更新资产快读后重新连接。',
  },
  origin_not_allowed: {
    problem: isEn
      ? 'Quick Read has not authorized this site to connect.'
      : '资产快读尚未允许当前站点连接。',
    nextAction: isEn
      ? 'Check the tool version and the site address, then reconnect.'
      : '请核对工具版本与当前页面地址后重新连接。',
  },
  session_invalid: {
    problem: isEn ? 'The Quick Read connection expired.' : '资产快读连接已失效。',
    nextAction: isEn ? 'Reconnect to Quick Read.' : '请重新连接资产快读。',
  },
})
export function assetQuickReadConnectionGuidance(
  code: string,
  connectionStage?: string,
  locale: AppLocale = getAppLocale(),
) {
  const isEn = locale === 'en'
  if (code === 'bridge_unavailable' && loopbackAccessBlocked()) return loopbackGuidance(isEn)
  if (code === 'bridge_unavailable' && connectionStage === 'connect_exchange') {
    return {
      problem: isEn
        ? 'Quick Read responded, but pairing did not finish.'
        : '已找到资产快读，连接未完成。',
      nextAction: isEn
        ? 'Keep the tool open and reconnect. No read has started.'
        : '请保持工具运行，重新连接。本次尚未开始读取。',
    }
  }
  if (code === 'bridge_unavailable' && connectionStage === 'protocol_launch') {
    return {
      problem: isEn ? 'The connection to Quick Read timed out.' : '等待资产快读连接超时。',
      nextAction: isEn
        ? 'Check that Quick Read is running, allow local device access in your browser and reconnect.'
        : '请确认资产快读已运行，允许浏览器访问本机设备后重新连接。',
    }
  }
  const entries = connectionGuidance(isEn)
  if (code === 'token_invalid') return entries.session_invalid
  return Object.hasOwn(entries, code) ? entries[code] : undefined
}
export function assetQuickReadConnectionMessage(code: string, connectionStage?: string) {
  const hint =
    assetQuickReadConnectionGuidance(code, connectionStage) ??
    assetFailureGuidance(code) ??
    connectionGuidance(getAppLocale() === 'en').bridge_unavailable!
  return [hint.problem, hint.nextAction].join(getAppLocale() === 'en' ? ' ' : '')
}
/** Only finite diagnostic codes choose copy. Raw exceptions can contain private
 * paths, server responses or browser details and never become connection copy. */
export const assetQuickReadConnectionErrorMessage = (error: unknown) =>
  assetQuickReadConnectionMessage(
    error instanceof AssetQuickReadRequestError ? error.diagnosticCode : 'bridge_unavailable',
    error instanceof AssetQuickReadUnavailableError ? error.diagnostic?.connectionStage : undefined,
  )
export const quickReadStopUnconfirmed = (isEn: boolean) =>
  isEn
    ? 'The tool could not confirm that reading stopped. Check Quick Read before starting another read. Nothing was imported.'
    : '工具未确认停止。请先检查资产快读，确认任务结束后再试。本次未导入。'

// A missing start response cannot tell us whether the tool received the request.
export const quickReadStartUnconfirmed = () =>
  getAppLocale() === 'en'
    ? 'Quick Read did not respond. Check whether the tool is already reading before reconnecting.'
    : '资产快读未响应。请先确认工具是否已开始读取，再重新连接。'

export const assetQuickReadConnectionStatus = (
  error: string,
  diagnostic: AssetDiagnosticReport | null,
  reported = false,
) => {
  if (!error) return ''
  if (diagnostic?.stage === 'startup' && diagnostic.code === 'bridge_unavailable')
    return quickReadStartUnconfirmed()
  if (diagnostic && isExpiredQuickReadCode(diagnostic.code)) return error
  if (
    diagnostic &&
    (diagnostic.stage === 'connection' || diagnostic.code === 'origin_not_allowed')
  ) {
    return assetQuickReadConnectionMessage(diagnostic.code, diagnostic.evidence.connectionStage)
  }
  if (diagnostic) {
    const hint = assetFailureGuidance(
      diagnostic.code,
      diagnostic.evidence,
      getAppLocale(),
      reported,
    )
    if (hint) return [hint.problem, hint.nextAction].join(getAppLocale() === 'en' ? ' ' : '')
  }
  return error
}
export const assetQuickReadJobActive = (job: AssetBridgeJob | null) =>
  job?.state === 'starting' || job?.state === 'capturing'

const isExpiredQuickReadCode = (code: string) =>
  code === 'session_invalid' || code === 'token_invalid'
export const expiredQuickReadConnection = (error: unknown) =>
  error instanceof AssetQuickReadRequestError && isExpiredQuickReadCode(error.diagnosticCode)
