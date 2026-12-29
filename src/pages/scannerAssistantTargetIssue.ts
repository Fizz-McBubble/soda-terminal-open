import type { AppLocale } from '../i18n'
import type { ScannerTargetAccountBinding } from '../scanner/targetAccountBinding'
import type { ScannerAccounts } from './ScannerAccountHydrationGate'

import { incrementalScanReplacementNotice } from '../domain/scanImportScope'
import { partialScanWarning } from './scannerImportFailureCopy'

const handoffFailures = {
  scan_result_timeout: '扫描结果读取超时，请重试或选择扫描结果文件（JSON）。账户仓库尚未更新。',
  scan_file_invalid: '无法读取这份扫描结果文件，请选择有效的 JSON 文件。账户仓库尚未更新。',
  scan_result_read_failed:
    '暂时无法读取本次扫描结果。请重试；仍失败时重新连接画面扫描，或选择扫描结果文件（JSON）。账户仓库尚未更新。',
  scan_import_handoff_failed: '暂时无法检查本次扫描结果，请重试。',
}

// The presentation layer localizes these known messages and offers draft recovery.
export function scanHandoffFailure(code: keyof typeof handoffFailures, error: unknown) {
  const message = error instanceof Error ? error.message : ''
  if (message === incrementalScanReplacementNotice) return partialScanWarning['zh-CN']
  if (message.includes('不完整的同源识别结果')) return '当前账户已有不完整的同源识别结果，未覆盖。'
  if (message.includes('不完整扫描草稿包含已导入记录'))
    return '不完整扫描草稿包含已导入记录，已拒绝清除。'
  if (
    code === 'scan_import_handoff_failed' &&
    [
      '扫描结果已经变化，请重新查看本次结果。',
      '游戏资料尚未加载完成，请稍后重新查看扫描结果。',
      '仓库已更新，请重新检查本次扫描结果。',
    ].includes(message)
  )
    return message
  return handoffFailures[code]
}

export function createFrozenScannerTargetIssue(
  targetBinding: ScannerTargetAccountBinding | null,
  frozenTargetValidation: { valid: boolean; code?: string },
  accountState: ScannerAccounts,
  locale: AppLocale = 'zh-CN',
) {
  if (!targetBinding || frozenTargetValidation.valid) return null
  const isEn = locale === 'en'
  const activeName =
    accountState?.activeAccount?.displayName ?? (isEn ? 'No account selected' : '尚未选择账户')
  const currentTarget = accountState?.accounts.find(
    (account) => account.id === targetBinding.accountId,
  )
  const currentDiscCount = accountState?.discCounts.get(targetBinding.accountId)
  const issueCode =
    'code' in frozenTargetValidation ? frozenTargetValidation.code : 'binding_missing'
  switch (issueCode) {
    case 'active_account_changed':
      return {
        title: isEn
          ? 'The scan target differs from the current account'
          : '扫描目标与当前账户不一致',
        message: isEn
          ? `You selected “${targetBinding.displayName}” for this scan. The current account is “${activeName}”.`
          : `扫描时选择的是“${targetBinding.displayName}”，当前账户为“${activeName}”。`,
      }
    case 'baseline_changed':
      return {
        title: isEn ? 'The target account inventory has changed' : '目标账户的仓库已经变化',
        message: isEn
          ? `“${targetBinding.displayName}” had ${targetBinding.baselineDiscCount} Drive Discs when you selected it for this scan and now has ${currentDiscCount ?? 0}.`
          : `扫描时选择的账户“${targetBinding.displayName}”原有 ${targetBinding.baselineDiscCount} 张驱动盘，当前为 ${currentDiscCount ?? 0} 张。`,
      }
    case 'target_account_changed':
      return {
        title: isEn ? 'Target account details have changed' : '目标账户资料已经变化',
        message: isEn
          ? `You selected “${targetBinding.displayName}” for this scan. The account is now named “${currentTarget?.displayName ?? activeName}”.`
          : `扫描时的账户名为“${targetBinding.displayName}”，现在已改为“${currentTarget?.displayName ?? activeName}”。`,
      }
    case 'target_account_missing':
      return {
        title: isEn ? 'The target account is no longer available' : '扫描目标账户已不可用',
        message: isEn
          ? `The account you selected for this scan, “${targetBinding.displayName}”, is no longer available.`
          : `扫描时选择的账户“${targetBinding.displayName}”已不存在或不可用。`,
      }
    default:
      return {
        title: isEn ? 'Confirm the receiving account again' : '需要重新确认扫描目标',
        message: isEn
          ? `You selected “${targetBinding.displayName}” for this scan.`
          : `扫描时选择的账户是“${targetBinding.displayName}”。`,
      }
  }
}
