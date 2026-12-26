import {
  factHash,
  type AccountFacts,
  type Recovery,
  validRecovery,
  quickReadMarkCacheKey,
  latestQuickReadBatch,
  readQuickReadMarks,
} from '../assetQuickRead/quickReadRecoveryFacts'
import type { SodaDatabase } from '../db/databaseCore'
import type { OrderedDiscImportSource } from '../domain/discOrderSource'
import { driveDiscFactIdentity } from '../domain/driveDiscFactIdentity'
import { discGameMarkSchema } from '../domain/discGameMark'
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

function liveReceipts(backup: AccountBackup) {
  return backup.data.preferences.flatMap(({ key, value }) =>
    recoveryKeyPattern.test(key) && validRecovery(value, backup.account.id) && !value.restoredAt
      ? [{ key, value }]
      : [],
  )
}

/** Bind only receipts whose original after state still matches the live account being exported. */
export function bindQuickReadRecoveryForBackup(
  backup: AccountBackup,
  current: AccountFacts,
  db: SodaDatabase,
) {
  const receipts = liveReceipts(backup)
  const liveHash = receipts.length ? factHash(current) : undefined
  const recoveryKeys = receipts
    .filter(({ value }) => value.afterHash === liveHash)
    .map(({ key }) => key)
  const bound = recoveryKeys.length
    ? {
        ...backup,
        quickReadRecoveryBinding: {
          recoveryKeys,
          afterExportHash: afterExportHash(backup, new Set(recoveryKeys)),
        },
      }
    : backup
  return exportQuickReadMarks(bound, db, backup.account.id, receipts)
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

type MarkBinding = NonNullable<AccountBackup['quickReadMarkBindings']>[number]
type MarkSnapshot = NonNullable<Recovery['markSnapshot']>

// A removed recovery can leave a mark observation in local settings. Do not
// export arbitrary settings, a deleted rollback or unrelated inventory history.
function markGrids(backup: AccountBackup, receipts = liveReceipts(backup)) {
  const grids = new Map<string, AccountFacts['discs']>()
  const preferences = new Set(backup.data.preferences.map((p) => p.key))
  function collect(discs: AccountFacts['discs']) {
    const { batchId } = latestQuickReadBatch(discs)
    if (
      !batchId ||
      preferences.has('asset-quick-read-recovery-' + batchId.slice(-64)) ||
      grids.has(batchId)
    )
      return
    grids.set(
      batchId,
      discs.filter((d) => d.importBatchId === batchId),
    )
  }
  collect(backup.data.driveDiscs)
  for (const { value } of receipts) collect(value.before.discs)
  return grids
}

// Rebuild facts from the backed-up panels. The file needs only the observed
// flags and a binding to their original account, physical instances and order.
function bindMarks(
  accountId: string,
  discs: AccountFacts['discs'],
  input: Omit<MarkBinding, 'evidenceHash'>,
) {
  const { batchId, capturedAt, warehouseTotal, marks } = input
  const bySource: MarkSnapshot['bySource'] = {}
  const positions: Record<string, readonly [string, number | undefined, boolean | undefined]> = {}
  if (!discs.length || discs.length > 3000 || !Number.isFinite(Date.parse(capturedAt))) return
  for (const d of discs) {
    const src: OrderedDiscImportSource | undefined = d.importSource
    const id = src?.sourceId
    if (
      d.accountId !== accountId ||
      src?.adapter !== 'asset-quick-read' ||
      src.capturedAt !== capturedAt ||
      !id ||
      !/^asset-quick-read:[1-9][0-9]{0,9}$/.test(id) ||
      positions[id]
    )
      return
    const facts = driveDiscFactIdentity(d)
    positions[id] = [facts, src.scanSequence, src.equippedAtRead]
    const mark = marks[id]
    if (mark) bySource[id] = { facts, mark }
  }
  if (Object.keys(bySource).length !== Object.keys(marks).length) return
  const snapshot: MarkSnapshot = { capturedAt, warehouseTotal, bySource }
  const evidenceHash = contentHash({
    accountId,
    batchId,
    capturedAt,
    warehouseTotal,
    positions,
    marks,
  })
  return { snapshot, evidenceHash }
}

export async function exportQuickReadMarks(
  backup: AccountBackup,
  db: SodaDatabase,
  sourceId: string,
  receipts = liveReceipts(backup),
) {
  const id = backup.account.id
  const bindings: MarkBinding[] = []
  for (const [batchId, discs] of markGrids(backup, receipts)) {
    const saved = await readQuickReadMarks(
      db,
      sourceId,
      batchId,
      Date.parse(discs[0]?.importSource?.capturedAt ?? ''),
    )
    if (!saved) continue
    const { capturedAt, warehouseTotal } = saved
    if (
      warehouseTotal !== undefined &&
      (!Number.isSafeInteger(warehouseTotal) || warehouseTotal < 1 || warehouseTotal > 3000)
    )
      continue
    const marks: MarkBinding['marks'] = {}
    const parseMark = discGameMarkSchema.catch('unknown')
    for (const d of discs) {
      const uid = d.importSource?.sourceId
      const observed = uid && saved.bySource[uid]
      // Never re-attest an edited panel as part of the observed grid.
      if (!uid || !observed || observed.facts !== driveDiscFactIdentity(d)) continue
      marks[uid] = parseMark.parse(observed.mark)
    }
    const entry = { batchId, capturedAt, warehouseTotal, marks }
    const bound = bindMarks(id, discs, entry)
    if (bound) bindings.push({ ...entry, evidenceHash: bound.evidenceHash })
  }
  return bindings.length ? { ...backup, quickReadMarkBindings: bindings } : backup
}

export function restoredQuickReadMarks(backup: AccountBackup, targetId = backup.account.id) {
  const rows: { key: string; value: MarkSnapshot }[] = []
  if (!backup.quickReadMarkBindings?.length) return rows
  const grids = markGrids(backup)
  for (const entry of backup.quickReadMarkBindings) {
    const discs = grids.get(entry.batchId)
    if (!discs) return
    grids.delete(entry.batchId)
    const bound = bindMarks(backup.account.id, discs, entry)
    if (!bound || bound.evidenceHash !== entry.evidenceHash) return
    rows.push({ key: quickReadMarkCacheKey(targetId, entry.batchId), value: bound.snapshot })
  }
  return rows
}
