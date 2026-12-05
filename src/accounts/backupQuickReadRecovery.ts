import {
  factHash,
  type AccountFacts,
  type Recovery,
  validRecovery,
} from '../assetQuickRead/accountImportRecoverySupport'
import { contentHash } from '../application/contentHash'
import type { AccountBackup } from './backupSchemas'
import { getScopedId } from './types'

const recoveryKeyPattern = /^asset-quick-read-recovery-[a-f0-9]{64}$/

function afterExportHash(backup: AccountBackup, keys: ReadonlySet<string>) {
  return contentHash({
    accountId: backup.account.id,
    discs: [...backup.data.driveDiscs].sort((left, right) => left.id.localeCompare(right.id)),
    roster: backup.data.roster,
    receipts: backup.data.preferences
      .filter(({ key }) => keys.has(key))
      .sort((left, right) => left.key.localeCompare(right.key)),
  })
}

/** Bind only receipts whose original after state still matches the live account being exported. */
export function bindQuickReadRecoveryForBackup(backup: AccountBackup, current: AccountFacts) {
  const receipts = backup.data.preferences.filter(
    ({ key, value }) =>
      recoveryKeyPattern.test(key) && validRecovery(value, backup.account.id) && !value.restoredAt,
  )
  if (!receipts.length) return backup
  const liveHash = factHash(current)
  const recoveryKeys = receipts
    .filter(({ value }) => (value as Recovery).afterHash === liveHash)
    .map(({ key }) => key)
  if (!recoveryKeys.length) return backup
  return {
    ...backup,
    quickReadRecoveryBinding: {
      recoveryKeys,
      afterExportHash: afterExportHash(backup, new Set(recoveryKeys)),
    },
  }
}

export function scopeQuickReadRecoveryFacts(facts: AccountFacts, accountId: string): AccountFacts {
  return {
    discs: facts.discs.map((disc) => ({
      ...disc,
      accountId,
      scopedId: getScopedId(accountId, disc.id),
    })),
    roster: facts.roster && { ...facts.roster, accountId },
  }
}

/** Consume the export proof against the original backup before rebinding the restored records. */
export function restoredQuickReadPreferences(
  source: AccountBackup,
  target: AccountBackup,
  restored: AccountFacts,
) {
  const sourceId = source.account.id
  const targetId = target.account.id
  const binding = source.quickReadRecoveryBinding
  const keys = new Set(binding?.recoveryKeys)
  const afterHash =
    binding && keys.size && afterExportHash(source, keys) === binding.afterExportHash
      ? factHash(restored)
      : undefined
  return target.data.preferences.map((preference) => {
    const { key, value } = preference
    if (!recoveryKeyPattern.test(key) || !validRecovery(value, sourceId)) return preference
    const before =
      sourceId === targetId ? value.before : scopeQuickReadRecoveryFacts(value.before, targetId)
    const recovery: Recovery = {
      ...value,
      accountId: targetId,
      before,
      beforeHash: sourceId === targetId ? value.beforeHash : factHash(before),
      afterHash: keys.has(key) && afterHash && !value.restoredAt ? afterHash : value.afterHash,
    }
    return { ...preference, value: recovery }
  })
}
