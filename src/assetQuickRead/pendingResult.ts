import { contentHash } from '../application/contentHash'
import { getScopedId, type AccountPreference } from '../accounts/types'
import { assertActiveAccountScope } from '../db/accountScanImportScope'
import { database, type SodaDatabase } from '../db/databaseCore'
import { prepareAssetSnapshotExport } from './snapshotRecovery'
import { PendingAssetResultChangedError } from './importErrors'

export const pendingAssetResultKey = 'asset-quick-read-pending-result'
// Two in-flight pages can finish independently even if one old receipt is unreadable.
// Keep the original key for existing accounts. Never evict an unreviewed result.
const pendingKeys = [
  pendingAssetResultKey,
  `${pendingAssetResultKey}-2`,
  `${pendingAssetResultKey}-3`,
]
export function isPendingAssetResultKey(key: string) {
  return pendingKeys.includes(key)
}
export type PendingAssetResult = {
  snapshot: unknown
  snapshotSha256: string
  savedAt: string
  revision?: string
  alternatives?: PendingAssetResult[]
}
export type DamagedPendingAssetResult = { damaged: true; recoverable?: PendingAssetResult }

type StoredPendingAssetResult = PendingAssetResult & {
  version?: unknown
  accountId: string
  hash: string
  startedAt?: number
}

function hasVerifiedPayload(value: unknown, accountId: string): value is StoredPendingAssetResult {
  if (!value || typeof value !== 'object') return false
  const record = value as Record<string, unknown>
  try {
    return (
      record.format === 'soda-pending-asset-result' &&
      record.accountId === accountId &&
      typeof record.snapshotSha256 === 'string' &&
      /^[a-f0-9]{64}$/i.test(record.snapshotSha256) &&
      typeof record.savedAt === 'string' &&
      record.hash === contentHash(record.snapshot) &&
      prepareAssetSnapshotExport(record.snapshot) !== null
    )
  } catch {
    // IndexedDB can hold values outside JSON. A malformed payload is local to
    // this slot. Storage and account failures outside this check still block.
    return false
  }
}

export function rescopePendingAssetResult(
  value: unknown,
  sourceAccountId: string,
  accountId: string,
) {
  return hasVerifiedPayload(value, sourceAccountId) ? { ...value, accountId } : value
}

function readSlots(accountId: string, db: SodaDatabase) {
  return db.accountPreferences.bulkGet(pendingKeys.map((key) => getScopedId(accountId, key)))
}

function verifiedValue(row: AccountPreference, accountId: string) {
  if (
    row.accountId !== accountId ||
    !isPendingAssetResultKey(row.key) ||
    row.scopedId !== getScopedId(accountId, row.key) ||
    !hasVerifiedPayload(row.value, accountId)
  )
    return null
  return row.value
}

function revisionOf(value: StoredPendingAssetResult) {
  return contentHash([
    value.hash,
    value.savedAt,
    Number.isFinite(value.startedAt) ? value.startedAt : null,
    value.version === 2 ? 2 : 1,
  ])
}

function asPending(value: StoredPendingAssetResult): PendingAssetResult {
  // Older receipts discarded diagnostic scopes. Keep the assets recoverable but
  // require a fresh observation before they can authorize an account change.
  return {
    snapshot:
      value.version === 2
        ? value.snapshot
        : {
            ...(value.snapshot as object),
            issues: [{ code: 'legacy_observation_unverified', asset: 'snapshot', field: '' }],
          },
    snapshotSha256: value.snapshotSha256,
    savedAt: value.savedAt,
    revision: revisionOf(value),
  }
}

function recoveryId(accountId: string, digest: string) {
  return getScopedId(accountId, `asset-quick-read-recovery-${digest.toLowerCase()}`)
}

export async function savePendingAssetResult(
  accountId: string,
  raw: unknown,
  snapshotSha256: string,
  db: SodaDatabase = database,
  replaceOnlyIfCurrent: boolean | PendingAssetResult = false,
  options: { startedAt?: number; onSaved?: (revision: string) => void } = {},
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
    startedAt: options.startedAt ?? Date.now(),
    savedAt: new Date().toISOString(),
    hash: contentHash(snapshot),
  }
  const revision = await db.transaction('rw', [db.settings, db.accountPreferences], async () => {
    await assertActiveAccountScope(accountId, db)
    if (await db.accountPreferences.get(recoveryId(accountId, snapshotSha256))) return false
    const slots = await readSlots(accountId, db)
    let index = slots.findIndex((row) => !row)
    let matched = false
    for (const [i, row] of slots.entries()) {
      if (!row) continue
      const current = verifiedValue(row, accountId)
      if (!current || !Number.isFinite(Date.parse(current.savedAt))) continue
      if (current.snapshotSha256.toLowerCase() !== snapshotSha256.toLowerCase()) continue
      if (!replaceOnlyIfCurrent) return current.hash === value.hash && revisionOf(current)
      if (replaceOnlyIfCurrent === true) {
        if (current.hash !== value.hash) return false
      } else if (
        current.snapshotSha256 !== replaceOnlyIfCurrent.snapshotSha256 ||
        revisionOf(current) !== replaceOnlyIfCurrent.revision
      )
        return false
      value.startedAt = current.startedAt ?? Date.parse(current.savedAt)
      index = i
      matched = true
      break
    }
    if ((replaceOnlyIfCurrent && !matched) || index < 0) return false
    const key = pendingKeys[index]!
    await db.accountPreferences.put({
      scopedId: getScopedId(accountId, key),
      accountId,
      key,
      value,
      updatedAt: value.savedAt,
    })
    return revisionOf(value)
  })
  if (revision) options.onSaved?.(revision)
  return Boolean(revision)
}

export function readPendingAssetResult(
  accountId: string,
  db?: SodaDatabase,
): Promise<PendingAssetResult | null>
export function readPendingAssetResult(
  accountId: string,
  db: SodaDatabase | undefined,
  includeDamage: true,
): Promise<PendingAssetResult | DamagedPendingAssetResult | null>
export async function readPendingAssetResult(
  accountId: string,
  db: SodaDatabase = database,
  includeDamage = false,
): Promise<PendingAssetResult | DamagedPendingAssetResult | null> {
  return db.transaction('r', [db.settings, db.accountPreferences], async () => {
    await assertActiveAccountScope(accountId, db)
    const available: StoredPendingAssetResult[] = []
    let damage: DamagedPendingAssetResult | null = null
    for (const row of await readSlots(accountId, db)) {
      if (!row) continue
      const value = verifiedValue(row, accountId)
      if (!value) {
        damage ??= { damaged: true }
        continue
      }
      if (await db.accountPreferences.get(recoveryId(accountId, value.snapshotSha256))) continue
      if (!Number.isFinite(Date.parse(value.savedAt))) {
        damage = { damaged: true, recoverable: asPending(value) }
        continue
      }
      available.push(value)
    }
    if (!available.length) {
      if (!damage || includeDamage) return damage
      throw new Error('上次读取结果未通过完整性检查，请重新读取或选择已导出的文件。')
    }
    const start = (item: StoredPendingAssetResult) =>
      typeof item.startedAt === 'number' && Number.isFinite(item.startedAt)
        ? item.startedAt
        : Date.parse(item.savedAt)
    available.sort((a, b) => start(b) - start(a) || Date.parse(b.savedAt) - Date.parse(a.savedAt))
    const result = asPending(available[0]!)
    if (available.length > 1) result.alternatives = available.slice(1).map(asPending)
    return result
  })
}

export async function clearPendingAssetResult(
  accountId: string,
  snapshotSha256: string,
  db: SodaDatabase = database,
  expected?: { revision: string; required?: boolean },
) {
  await db.transaction('rw', [db.settings, db.accountPreferences], async () => {
    await assertActiveAccountScope(accountId, db)
    for (const row of await readSlots(accountId, db)) {
      if (!row) continue
      const current = verifiedValue(row, accountId)
      if (
        current &&
        Number.isFinite(Date.parse(current.savedAt)) &&
        current.snapshotSha256 === snapshotSha256 &&
        (!expected || revisionOf(current) === expected.revision)
      ) {
        await db.accountPreferences.delete(row.scopedId)
        return
      }
    }
    if (expected?.required) throw new PendingAssetResultChangedError()
  })
}
