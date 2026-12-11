import type { AppLocale } from '../i18n'
import type { ScannerTargetAccountBinding } from '../scanner/targetAccountBinding'
import type { ScannerAccounts } from './ScannerAccountHydrationGate'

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
          ? `The scan was linked to “${targetBinding.displayName}”. The current account is “${activeName}”.`
          : `本次扫描锁定“${targetBinding.displayName}”，当前账户为“${activeName}”。`,
      }
    case 'baseline_changed':
      return {
        title: isEn ? 'The target account inventory has changed' : '目标账户的仓库已经变化',
        message: isEn
          ? `“${targetBinding.displayName}” had ${targetBinding.baselineDiscCount} Drive Discs when the scan was linked and now has ${currentDiscCount ?? 0}.`
          : `本次扫描锁定“${targetBinding.displayName}”时有 ${targetBinding.baselineDiscCount} 张驱动盘，当前为 ${currentDiscCount ?? 0} 张。`,
      }
    case 'target_account_changed':
      return {
        title: isEn ? 'Target account details have changed' : '目标账户资料已经变化',
        message: isEn
          ? `The scan was linked to “${targetBinding.displayName}”. The account is now named “${currentTarget?.displayName ?? activeName}”.`
          : `本次扫描锁定“${targetBinding.displayName}”，当前账户名称为“${currentTarget?.displayName ?? activeName}”。`,
      }
    case 'target_account_missing':
      return {
        title: isEn ? 'The target account is no longer available' : '扫描目标账户已不可用',
        message: isEn
          ? `The scan was linked to “${targetBinding.displayName}”, which is no longer available.`
          : `本次扫描锁定“${targetBinding.displayName}”，但该账户已不存在或不可用。`,
      }
    default:
      return {
        title: isEn ? 'Confirm the receiving account again' : '需要重新确认扫描目标',
        message: isEn
          ? `The scan was originally linked to “${targetBinding.displayName}”.`
          : `本次扫描原先锁定“${targetBinding.displayName}”。`,
      }
  }
}
