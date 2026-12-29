import type { AppLocale } from '../i18n/locale'

const messages = {
  alreadyRestored: [
    '这次扫描导入已恢复，恢复副本继续保留。',
    'This scan import has already been undone. The recovery copy is still available.',
  ],
  alreadyAtPreviousInventory: [
    '仓库已恢复到这次扫描导入前的状态，无需再次撤销。',
    'The inventory is already in its pre-import state. There is nothing left to undo.',
  ],
  assetsChanged: [
    '扫描导入后账户已有其他修改，暂时不能撤销。恢复副本仍保留。',
    'This account changed after the scan import, so undo is unavailable. The recovery copy is still available.',
  ],
  importHistoryChanged: [
    '这次扫描的导入记录已变化，暂时不能撤销。恢复副本仍保留。',
    'This scan’s import record changed, so undo is unavailable. The recovery copy is still available.',
  ],
  equippedDisc: [
    '本次扫描导入的驱动盘已被代理人装备。请先调整当前装备，再尝试恢复；当前资产和恢复副本均保留。',
    'An Agent is using a Drive Disc from this import. Change the equipped disc before retrying. Your assets and recovery copy are still available.',
  ],
  accountUnavailable: [
    '原账户已不存在或已归档。请选择可用的本机账户查看导入记录。',
    'The receiving account is missing or archived. Select an active account to review its import history.',
  ],
  confirmationRequired: [
    '请先确认是否撤销这次扫描导入。',
    'Confirm that you want to undo this scan import first.',
  ],
  invalidRecovery: [
    '无法识别恢复副本。请重新打开「导入记录」查看最新记录。',
    'This recovery copy is invalid. Reopen Import History and select the current record.',
  ],
  copyUnavailable: [
    '这次扫描导入的恢复副本不可用，未修改账户。请重新打开「导入记录」查看最新记录。',
    'The recovery copy is unavailable. Reopen Import History and check the latest record. Your account has not changed.',
  ],
  batchUnavailable: [
    '这次扫描导入记录不可用，未修改账户。请重新打开「导入记录」查看最新记录。',
    'This scan import is no longer available. Reopen Import History to check for newer records. Your account has not changed.',
  ],
  proofMismatch: [
    '扫描结果与导入记录不符，未修改账户。请重新打开「导入记录」核对。',
    'The scan result does not match the import record. Reopen Import History and review the latest record. Your account is unchanged.',
  ],
  rollbackFailedCheck: [
    '无法确认恢复后的驱动盘资料是否完整，账户保持原样。请核对导入记录后重试。',
    'Soda could not verify the restored Drive Discs. Your account is unchanged. Review the current import record before retrying.',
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
      ' use Drive Discs that undo would remove or change. Update those plans before retrying. Your assets and recovery copy are still available.'
    )
  }
  return (
    '规划' +
    names +
    (extra ? '等 ' + issue.total + ' 个规划' : '') +
    '用到了撤销时会移除或改动的驱动盘。请先调整这些规划的用盘，再尝试撤销。现有资产、规划和恢复副本都会保留。'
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
