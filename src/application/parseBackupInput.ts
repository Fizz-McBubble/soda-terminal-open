import { classifyLocalDataFile, localDataFileSizeIssue } from './localDataFile'

export type BackupReadIssue =
  | 'invalid'
  | 'unavailable'
  | 'file_too_large'
  | 'asset_snapshot_too_large'
export type ReadResult = { value: unknown } | { issue: BackupReadIssue }

export class BackupReadError extends Error {
  readonly issue: BackupReadIssue

  constructor(issue: BackupReadIssue) {
    super(
      issue === 'file_too_large'
        ? '导入文件超过 32 MiB，请检查所选文件。'
        : issue === 'asset_snapshot_too_large'
          ? '资产快读文件超过 16 MiB，请重新导出。'
          : issue === 'invalid'
            ? '无法识别文件内容，请选择完整的 JSON 文件。'
            : '文件读取失败，请检查本机空间和文件是否完整。',
    )
    this.issue = issue
  }
}

// The scanner's single-input limits do not describe our own exports. Validate
// the complete format and all references in the receiving preflight as before.
export function checkBackupInput(value: unknown, size: number): ReadResult {
  const format = value && typeof value === 'object' && 'format' in value ? value.format : null
  const kind = classifyLocalDataFile(value)
  if (
    kind !== 'asset-snapshot' &&
    (format === 'soda-terminal-vault-backup' ||
      format === 'soda-terminal-backup' ||
      kind === 'account-backup')
  )
    return { value }
  const issue = localDataFileSizeIssue(kind, size)
  return issue ? { issue } : { value }
}

export async function parseBackupInput(file: File): Promise<ReadResult> {
  let text: string
  try {
    text = await file.text()
  } catch {
    return { issue: 'unavailable' }
  }
  try {
    return checkBackupInput(JSON.parse(text.replace(/^\uFEFF/, '')), file.size)
  } catch {
    return { issue: 'invalid' }
  }
}
