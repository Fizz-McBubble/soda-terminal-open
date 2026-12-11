import type { AppLocale } from '../i18n/locale'

const messages = {
  alreadyRestored: [
    '这次扫描导入已恢复，恢复副本继续保留。',
    'This scan import has already been undone. The recovery copy is still available.',
  ],
  alreadyAtPreviousInventory: [
    '当前仓库已处于这次扫描导入前的状态，导入完成证明无法继续撤销。',
    'The inventory is already in its pre-import state. There is nothing left to undo.',
  ],
  assetsChanged: [
    '扫描导入后账户已有其他修改，恢复副本保留，不能直接覆盖。',
    'This account changed after the scan import. Review the changes before making another update. The recovery copy is still available.',
  ],
  importHistoryChanged: [
    '该扫描批次的导入记录已变化，恢复副本保留，不能直接撤销。',
    'This scan’s import record changed, so undo is unavailable. The recovery copy is still available.',
  ],
  equippedDisc: [
    '本次扫描导入的驱动盘已被代理人装备。请先调整当前装备，再尝试恢复；当前资产和恢复副本均保留。',
    'An Agent is using a Drive Disc from this import. Change the equipped disc before retrying. Your assets and recovery copy are still available.',
  ],
  accountUnavailable: [
    '扫描恢复目标账户已不存在或已归档。',
    'The receiving account is missing or archived. Select an active account to review its import history.',
  ],
  confirmationRequired: [
    '必须先明确确认撤销这次扫描导入。',
    'Confirm that you want to undo this scan import first.',
  ],
  invalidRecovery: [
    '扫描导入恢复副本标识无效。',
    'This recovery copy is invalid. Reopen Import History and select the current record.',
  ],
  copyUnavailable: [
    '这次扫描导入的恢复副本不可用，未修改账户。',
    'The recovery copy is unavailable. Reopen Import History and check the latest record. Your account has not changed.',
  ],
  batchUnavailable: [
    '扫描导入批次已不可用，未修改账户。',
    'This scan import is no longer available. Reopen Import History to check for newer records. Your account has not changed.',
  ],
  proofMismatch: [
    '扫描导入批次完成证明不一致，未修改账户。',
    'The import failed its consistency check. Reopen Import History and review the current record. Your account has not changed.',
  ],
  rollbackFailedCheck: [
    '扫描导入恢复守恒校验失败，事务已回滚。',
    'The restore failed its final check. The account was rolled back. Review the current import record before retrying.',
  ],
} as const

export type ScannerImportRecoveryIssue =
  | { code: keyof typeof messages }
  | { code: 'planReferences'; names: string[]; total: number }

export function scannerImportRecoveryIssueMessage(
  issue: ScannerImportRecoveryIssue,
  locale: AppLocale = 'zh-CN',
) {
  const isEn = locale === 'en'
  if (issue.code !== 'planReferences') return messages[issue.code][isEn ? 1 : 0]
  const names = issue.names
    .map((name) => '“' + (name || (isEn ? 'Untitled plan' : '未命名规划')) + '”')
    .join(isEn ? ', ' : '、')
  const extra = issue.total > issue.names.length
  if (isEn) {
    return (
      'Saved plans ' +
      names +
      (extra ? ' (' + issue.total + ' in total)' : '') +
      ' reference Drive Discs that undo would remove or change. Update those plans before retrying. Your assets and recovery copy are still available.'
    )
  }
  return (
    '规划' +
    names +
    (extra ? '等 ' + issue.total + ' 个规划' : '') +
    '引用了本次恢复将移除或回滚属性的驱动盘。请先调整这些规划的用盘，再尝试恢复；当前资产、规划和恢复副本均保留。'
  )
}

export class ScannerImportRecoveryError extends Error {
  readonly code: ScannerImportRecoveryIssue['code']
  readonly issue: ScannerImportRecoveryIssue

  constructor(issue: ScannerImportRecoveryIssue) {
    super(scannerImportRecoveryIssueMessage(issue))
    this.code = issue.code
    this.issue = issue
  }
}
