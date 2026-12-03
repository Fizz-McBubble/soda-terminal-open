import { contentHash } from '../application/contentHash'
import { getScopedId } from '../accounts/types'
import { assertActiveAccountScope } from '../db/accountScanImportScope'
import { database, type SodaDatabase } from '../db/databaseCore'
import { prepareAssetSnapshotExport } from './snapshotRecovery'

export const pendingAssetResultKey = 'asset-quick-read-pending-result'
export type PendingAssetResult = { snapshot: unknown; snapshotSha256: string; savedAt: string }

type StoredPendingAssetResult = PendingAssetResult & { version?: unknown; accountId: string }

function isStoredPendingAssetResult(
  value: unknown,
  accountId: string,
): value is StoredPendingAssetResult {
  if (!value || typeof value !== 'object') return false
  const record = value as Record<string, unknown>
  return (
    record.format === 'soda-pending-asset-result' &&
    record.accountId === accountId &&
    typeof record.snapshotSha256 === 'string' &&
    /^[a-f0-9]{64}$/i.test(record.snapshotSha256) &&
    typeof record.savedAt === 'string' &&
    Number.isFinite(Date.parse(record.savedAt)) &&
    record.hash === contentHash(record.snapshot) &&
    prepareAssetSnapshotExport(record.snapshot) !== null
  )
}

export function rescopePendingAssetResult(
  value: unknown,
  sourceAccountId: string,
  accountId: string,
) {
  return isStoredPendingAssetResult(value, sourceAccountId) ? { ...value, accountId } : value
}

export async function savePendingAssetResult(
  accountId: string,
  raw: unknown,
  snapshotSha256: string,
  db: SodaDatabase = database,
  replaceOnlyIfCurrent = false,
) {
  const prepared = prepareAssetSnapshotExport(raw)
  if (!prepared || !/^[a-f0-9]{64}$/i.test(snapshotSha256)) return false
  const snapshot = prepared.snapshot
  if (JSON.stringify(snapshot).length > 16 * 1024 * 1024) return false
  const value = {
    format: 'soda-pending-asset-result',
    version: 2,
    accountId,
    snapshot,
    snapshotSha256,
    savedAt: new Date().toISOString(),
    hash: contentHash(snapshot),
  }
  return db.transaction('rw', [db.settings, db.accountPreferences], async () => {
    await assertActiveAccountScope(accountId, db)
    const scopedId = getScopedId(accountId, pendingAssetResultKey)
    if (replaceOnlyIfCurrent) {
      const existing = await db.accountPreferences.get(scopedId)
      if (
        existing?.accountId !== accountId ||
        (existing.value as Partial<PendingAssetResult> | undefined)?.snapshotSha256 !==
          snapshotSha256
      )
        return false
    }
    await db.accountPreferences.put({
      scopedId,
      accountId,
      key: pendingAssetResultKey,
      value,
      updatedAt: value.savedAt,
    })
    return true
  })
}

export async function readPendingAssetResult(
  accountId: string,
  db: SodaDatabase = database,
): Promise<PendingAssetResult | null> {
  return db.transaction('r', [db.settings, db.accountPreferences], async () => {
    await assertActiveAccountScope(accountId, db)
    const stored = await db.accountPreferences.get(getScopedId(accountId, pendingAssetResultKey))
    if (!stored) return null
    const value = stored.value
    if (stored.accountId !== accountId || !isStoredPendingAssetResult(value, accountId))
      throw new Error('上次读取结果未通过完整性检查，请重新读取或选择已导出的文件。')
    const imported = await db.accountPreferences.get(
      getScopedId(accountId, `asset-quick-read-recovery-${value.snapshotSha256.toLowerCase()}`),
    )
    if (imported) return null
    return {
      // Older receipts discarded diagnostic scopes. Keep the assets recoverable but
      // require a fresh observation before they can authorize an account change.
      snapshot:
        value.version === 2
          ? value.snapshot
          : {
              ...(value.snapshot as object),
              issues: [{ code: 'legacy_observation_unverified', asset: 'snapshot', field: '' }],
            },
      snapshotSha256: value.snapshotSha256,
      savedAt: value.savedAt,
    }
  })
}

export async function clearPendingAssetResult(
  accountId: string,
  snapshotSha256: string,
  db: SodaDatabase = database,
) {
  await db.transaction('rw', [db.settings, db.accountPreferences], async () => {
    await assertActiveAccountScope(accountId, db)
    const stored = await db.accountPreferences.get(getScopedId(accountId, pendingAssetResultKey))
    if (
      (stored?.value as Partial<PendingAssetResult> | undefined)?.snapshotSha256 === snapshotSha256
    )
      await db.accountPreferences.delete(stored!.scopedId)
  })
}
