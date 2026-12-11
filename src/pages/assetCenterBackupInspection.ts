import {
  getIndependentRestoreDisplayName,
  preflightAccountBackupAgainstDatabase,
} from '../accounts/backup'
import { BackupInspectionError } from '../accounts/backupValidationMessage'
import type { BackupPreview } from '../components/assets/r6/types'
import { getAppLocale, translate } from '../i18n'

export async function inspectBackup(file: File): Promise<BackupPreview> {
  const contents = await file.text()
  let input: unknown
  try {
    input = JSON.parse(contents) as unknown
  } catch {
    throw new BackupInspectionError(translate('account.error.invalidBackupJson'))
  }
  const preflight = await preflightAccountBackupAgainstDatabase(input)
  if (!preflight.success || !preflight.backup) {
    if (preflight.playerValidationMessage)
      throw new BackupInspectionError(preflight.playerValidationMessage)
    throw new Error(
      getAppLocale() === 'en'
        ? translate('account.error.inspectBackup')
        : (preflight.errors[0] ?? translate('account.error.inspectBackup')),
    )
  }
  const backup = preflight.backup
  return {
    fileName: file.name,
    accountName: backup.account.displayName,
    exportedAt: backup.exportedAt,
    scope: translate('account.restore.scopeDetails', {
      ...backup.counts,
      roster: translate(
        backup.counts.roster ? 'account.restore.roster' : 'account.restore.noRoster',
      ),
    }),
    payload: input,
    identity: preflight.identity,
    archived: backup.account.status === 'archived',
    replacementNotice:
      getAppLocale() === 'en'
        ? preflight.identity === 'same_id'
          ? translate('account.restore.replaceTargetNotice')
          : ''
        : preflight.conflicts.join(' '),
    restoreDisplayName: getIndependentRestoreDisplayName(
      backup.account.displayName,
      getAppLocale(),
    ),
  }
}
