import { useLiveQuery } from 'dexie-react-hooks'
import {
  countRestoreRecoveries,
  readRestoreRecoveryInventory,
  type RestoreRecoveryDamageReason,
  type RestoreRecoverySafetyIssue,
} from '../../accounts/restoreRecovery'

import { contentHash } from '../../application/contentHash'
import { database } from '../../db/databaseCore'
import { getScopedId } from '../../accounts/types'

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
const quickReadKey = /^asset-quick-read-recovery-[a-f0-9]{64}$/

export function useRecoveryCopies(
  accountId: string | undefined,
  quickOnly: boolean,
  open: boolean,
) {
  return useLiveQuery(
    async () => {
      const quickRows = accountId
        ? database.accountPreferences
            .where('scopedId')
            .startsWith(getScopedId(accountId, 'asset-quick-read-recovery-'))
        : null
      if (!open) {
        // Count damaged restore records too. Only keys are needed to exclude malformed Quick Read IDs.
        const saved = quickOnly ? 0 : await countRestoreRecoveries(database)
        const keys = quickRows ? await quickRows.primaryKeys() : []
        const count =
          saved + keys.filter((key) => quickReadKey.test(key.slice(key.indexOf(':') + 1))).length
        return { count, copies: [] }
      }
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
      const quickReads: RecoveryCopy[] = quickRows
        ? (await quickRows.toArray())
            .filter((row) => row.accountId === accountId && quickReadKey.test(row.key))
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
      const copies = [
        ...replacements,
        ...quickReads.sort((a, b) => (a.date ?? '').localeCompare(b.date ?? '')),
      ]
      return { count: copies.length, copies }
    },
    [accountId, quickOnly, open],
    { count: 0, copies: [] as RecoveryCopy[] },
  )
}
