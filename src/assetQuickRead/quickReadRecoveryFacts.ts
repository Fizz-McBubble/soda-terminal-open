import type { AccountDriveDisc, AccountRosterRecord } from '../accounts/types'
import { getScopedId } from '../accounts/types'
import { contentHash } from '../application/contentHash'
import { driveDiscSchema, type DriveDisc } from '../domain/schemas'
import type { SodaDatabase } from '../db/databaseCore'

export const assetQuickReadRecoveryLimit = 10
export const quickReadMarkCacheKey = (accountId: string, batchId: string) =>
  'asset-quick-read-mark-cache:' + accountId + ':' + batchId

export type AccountFacts = { discs: AccountDriveDisc[]; roster: AccountRosterRecord | null }
export type Recovery = {
  format: 'soda-asset-quick-read-recovery'
  schemaVersion: 1
  accountId: string
  createdAt: string
  before: AccountFacts
  beforeHash: string
  afterHash: string
  markSnapshot?: {
    capturedAt: string
    warehouseTotal?: number
    bySource: Record<string, { mark: import('../domain/discGameMark').DiscGameMark; facts: string }>
  }
  restoredAt?: string
}

export function factHash(facts: AccountFacts) {
  return contentHash({ ...facts, discs: [...facts.discs].sort((a, b) => a.id.localeCompare(b.id)) })
}

export function validRecovery(value: unknown, accountId: string): value is Recovery {
  if (!value || typeof value !== 'object') return false
  const recovery = value as Partial<Recovery>
  if (
    recovery.format !== 'soda-asset-quick-read-recovery' ||
    recovery.schemaVersion !== 1 ||
    recovery.accountId !== accountId ||
    typeof recovery.createdAt !== 'string' ||
    !Number.isFinite(Date.parse(recovery.createdAt)) ||
    typeof recovery.beforeHash !== 'string' ||
    typeof recovery.afterHash !== 'string' ||
    !recovery.before ||
    !Array.isArray(recovery.before.discs) ||
    (recovery.before.roster !== null && recovery.before.roster?.accountId !== accountId)
  )
    return false
  try {
    return (
      recovery.before.discs.every(
        (disc) =>
          driveDiscSchema.safeParse(disc).success &&
          disc.accountId === accountId &&
          disc.scopedId === getScopedId(accountId, disc.id),
      ) && factHash(recovery.before) === recovery.beforeHash
    )
  } catch {
    return false
  }
}

export function latestQuickReadBatch(discs: readonly DriveDisc[]) {
  // Only the newest observed Quick Read may contribute. Never search older
  // recoveries when this one is missing, undone or predates mark collection.
  let batchId: string | undefined
  let when = 0
  for (const disc of discs) {
    const time = Date.parse(disc.importSource?.capturedAt ?? '')
    if (time > when && disc.importBatchId?.match(/^asset-quick-read-[a-f0-9]{64}$/)) {
      batchId = disc.importBatchId
      when = time
    }
  }
  return { batchId, when }
}

export async function readQuickReadMarks(
  db: SodaDatabase,
  accountId: string,
  batchId: string,
  when: number,
) {
  return (await readQuickReadEvidence(db, accountId, batchId, when))?.marks
}

// A mark cache alone cannot prove that a surplus S disc was kept from the
// previous inventory. Only the original, account-bound undo record can.
export async function readQuickReadEvidence(
  db: SodaDatabase,
  accountId: string,
  batchId: string,
  when: number,
) {
  const key = 'asset-quick-read-recovery-' + batchId.slice(-64)
  const row = await db.accountPreferences.get(getScopedId(accountId, key))
  const value = row?.value as Partial<Recovery> | undefined
  if (!row) {
    const cached = (await db.settings.get(quickReadMarkCacheKey(accountId, batchId)))
      ?.value as Recovery['markSnapshot']
    return cached?.bySource && Date.parse(cached.capturedAt) === when
      ? { marks: cached, recovery: undefined }
      : undefined
  }
  if (
    row.accountId === accountId &&
    row.key === key &&
    value?.format === 'soda-asset-quick-read-recovery' &&
    value.schemaVersion === 1 &&
    value.accountId === accountId &&
    !value.restoredAt &&
    value.markSnapshot?.bySource &&
    Date.parse(value.markSnapshot.capturedAt) === when
  )
    return { marks: value.markSnapshot, recovery: value }
}
