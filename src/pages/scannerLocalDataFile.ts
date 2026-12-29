import {
  classifyLocalDataFile,
  localDataFileMaxBytes,
  localDataFileSizeIssue,
} from '../application/localDataFile'
import { BackupReadError, readBackupInput } from '../application/readBackupInput'

export async function readLocalInput(file: File, signal: AbortSignal) {
  if (file.size > localDataFileMaxBytes) {
    const kind = await readBackupInput(file, signal, true)
    if (kind !== 'account-backup') throw new Error('file_too_large')
    return { kind: 'account-backup' as const, text: '', input: undefined }
  }
  const text = await file.text()
  let input: unknown
  try {
    input = JSON.parse(text)
  } catch {
    /* The scanner validator below provides the file error. */
  }
  const kind = classifyLocalDataFile(input)

  if (kind === 'asset-snapshot') {
    const problem = localDataFileSizeIssue(kind, file.size)
    if (problem) throw new Error(problem)
  }
  return { kind, text, input }
}
export function localInputIssue(error: unknown, isEn: boolean) {
  const issue =
    error instanceof BackupReadError ? error.issue : error instanceof Error ? error.message : ''
  const message =
    issue === 'file_too_large'
      ? isEn
        ? 'This file exceeds 32 MiB. Choose a valid scan result JSON file.'
        : '文件超过 32 MiB，请选择有效的扫描结果文件（JSON）。'
      : issue === 'asset_snapshot_too_large'
        ? isEn
          ? 'The Quick Read result exceeds 16 MiB. Choose a smaller result or run a new read. Your account is unchanged.'
          : '资产快读结果超过 16 MiB，请缩小或重新读取；账户资料未被修改。'
        : isEn
          ? 'This file could not be read. Select a valid scan result JSON file.'
          : '无法读取这份文件，请重新选择有效的扫描结果文件（JSON）。'
  return message
}
