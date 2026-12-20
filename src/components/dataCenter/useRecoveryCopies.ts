import { useLiveQuery } from 'dexie-react-hooks'
import {
  readRestoreRecoveryInventory,
  type RestoreRecoveryDamageReason,
  type RestoreRecoverySafetyIssue,
} from '../../accounts/restoreRecovery'

import { contentHash } from '../../application/contentHash'
import { database } from '../../db/databaseCore'

export type RecoveryCopy = {
  key: string
  date: string | null
  scope: string
  hash: string | null
  backup: unknown
  kind: 'restore-valid' | 'restore-damaged' | 'quick-read'
  exportable: boolean
  damageReason?: RestoreRecoveryDamageReason
  safetyIssue?: RestoreRecoverySafetyIssue | null
}
export function useRecoveryCopies(accountId: string | undefined, quickOnly: boolean) {
  return useLiveQuery(
    async () => {
      const replacements: RecoveryCopy[] = quickOnly
        ? []
        : (await readRestoreRecoveryInventory(database)).map((entry) =>
            entry.status === 'valid'
              ? {
                  key: entry.recovery.key,
                  date: entry.recovery.createdAt,
                  scope: entry.recovery.scope,
                  hash: entry.recovery.backupHash,
                  backup: entry.recovery.backup,
                  kind: 'restore-valid',
                  exportable: true,
                }
              : {
                  key: entry.key,
                  date: entry.createdAt,
                  scope: entry.scope ?? '',
                  hash: entry.recordHash,
                  backup: entry.rawValue,
                  kind: 'restore-damaged',
                  exportable: entry.exportable,
                  damageReason: entry.reason,
                  safetyIssue: entry.safetyIssue,
                },
          )
      const quickReads: RecoveryCopy[] = accountId
        ? (await database.accountPreferences.where('accountId').equals(accountId).toArray())
            .filter((row) => /^asset-quick-read-recovery-[a-f0-9]{64}$/.test(row.key))
            .map((row) => ({
              key: row.key,
              date: row.updatedAt,
              scope: '',
              hash: contentHash(row.value),
              backup: row.value,
              kind: 'quick-read' as const,
              exportable: true,
            }))
        : []
      return [
        ...replacements,
        ...quickReads.sort((a, b) => (a.date ?? '').localeCompare(b.date ?? '')),
      ]
    },
    [accountId, quickOnly],
    [],
  )
}
