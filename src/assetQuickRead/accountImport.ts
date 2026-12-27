import {
  createPlan,
  type AssetQuickReadSyncMode,
  type AssetQuickReadImportPlan,
} from './accountImportPlan'
export type { AssetQuickReadImportPlan, AssetQuickReadSyncMode } from './accountImportPlan'

import { getScopedId } from '../accounts/types'
import { contentHash } from '../application/contentHash'
import {
  computeImportIncrementalRecap,
  type ImportIncrementalRecap,
} from '../application/importIncrementalRecap'

import { database, type SodaDatabase } from '../db/databaseCore'
import { driveDiscFactIdentity } from '../db/discReplacementFacts'

import {
  type Recovery,
  assertScope,
  factHash,
  readFacts,
  readPlanningDiscIds,
  validRecovery,
} from './accountImportRecoverySupport'

import { AssetQuickReadImportError } from './importErrors'
import { clearPendingAssetResult } from './pendingResult'
import type { AssetQuickReadCandidate } from './snapshotAdapter'
export {
  type AssetQuickReadRecoverySummary,
  readLatestAssetQuickReadRecovery,
} from './accountImportRecoverySupport'

import { assetQuickReadRecoveryLimit, quickReadMarkCacheKey } from './quickReadRecoveryFacts'
export { assetQuickReadRecoveryLimit }

async function assertSnapshotAvailable(
  accountId: string,
  snapshotSha256: string,
  db: SodaDatabase,
) {
  const key = `asset-quick-read-recovery-${snapshotSha256.toLowerCase()}`
  const existing = await db.accountPreferences.get(getScopedId(accountId, key))
  if (
    existing &&
    (!validRecovery(existing.value, accountId) ||
      !existing.value.restoredAt ||
      factHash(await readFacts(accountId, db)) !== existing.value.beforeHash)
  )
    throw new AssetQuickReadImportError(
      'import_snapshot_reused',
      '这份快照已导入或恢复后账户已有其他修改，请使用新的读取结果。',
    )
  if (
    !existing &&
    (await db.accountPreferences.where('accountId').equals(accountId).toArray()).filter((row) =>
      /^asset-quick-read-recovery-[a-f0-9]{64}$/.test(row.key),
    ).length >= assetQuickReadRecoveryLimit
  )
    throw new AssetQuickReadImportError(
      'import_recovery_limit_reached',
      `资产快读恢复副本已达 ${assetQuickReadRecoveryLimit} 份，请先下载并保管一份旧副本，再移除本机副本。`,
    )
  return existing
}

export function prepareAssetQuickReadImport(
  accountId: string,
  candidate: AssetQuickReadCandidate,
  db: SodaDatabase = database,
  options?: { syncMode?: AssetQuickReadSyncMode | 'live'; liveCapture?: boolean },
) {
  return db.transaction(
    'r',
    [
      db.accounts,
      db.settings,
      db.accountDriveDiscs,
      db.accountRosters,
      db.accountPreferences,
      db.accountPlanningDrafts,
    ],
    async () => {
      await assertScope(accountId, db)
      await assertSnapshotAvailable(accountId, candidate.snapshotSha256, db)
      return createPlan(
        accountId,
        candidate,
        await readFacts(accountId, db),
        await readPlanningDiscIds(accountId, db),
        options?.syncMode ?? 'merge_only',
        { liveCapture: options?.liveCapture },
      )
    },
  )
}

export function confirmAssetQuickReadImport(
  candidate: AssetQuickReadCandidate,
  plan: AssetQuickReadImportPlan,
  confirmation: {
    accountId: string
    snapshotSha256: string
    sameGameAccountAndCounts: true
    observedDiscCount?: number
    pendingRevision?: string
    syncMode?: AssetQuickReadSyncMode
    liveCapture?: boolean
  },
  db: SodaDatabase = database,
  beforeCommit?: () => void,
) {
  return db.transaction(
    'rw',
    [
      db.accounts,
      db.settings,
      db.accountDriveDiscs,
      db.accountRosters,
      db.accountPreferences,
      db.accountPlanningDrafts,
    ],
    async () => {
      if (
        confirmation.sameGameAccountAndCounts !== true ||
        confirmation.accountId !== plan.accountId ||
        confirmation.snapshotSha256 !== plan.snapshotSha256 ||
        contentHash(candidate) !== plan.candidateHash
      )
        throw new AssetQuickReadImportError(
          'import_scope_changed',
          '目标账户或快照已变化，请重新核对并确认。',
        )
      if (
        candidate.counts.discs !== candidate.counts.sDiscs &&
        confirmation.observedDiscCount !== candidate.counts.discs
      )
        throw new AssetQuickReadImportError(
          'import_scope_changed',
          '包含 A/B 盘的读取结果需要核对全部驱动盘数量；请更新预览后重新确认，未写入账户。',
        )
      await assertScope(plan.accountId, db)
      // Consume only this preview's revision. Any later failure rolls back this change too.
      if (confirmation.pendingRevision)
        await clearPendingAssetResult(plan.accountId, candidate.snapshotSha256, db, {
          revision: confirmation.pendingRevision,
          required: true,
        })
      const before = await readFacts(plan.accountId, db)
      if (factHash(before) !== plan.beforeHash)
        throw new AssetQuickReadImportError(
          'import_account_changed',
          '账户在检查后发生了变化，请重新检查，未写入。',
        )
      const confirmedSyncMode = confirmation.syncMode ?? plan.syncMode
      if (confirmedSyncMode !== plan.syncMode)
        throw new AssetQuickReadImportError(
          'import_scope_changed',
          '同步方式已变化，请重新核对预览后再确认。',
        )
      const fresh = createPlan(
        plan.accountId,
        candidate,
        before,
        await readPlanningDiscIds(plan.accountId, db),
        confirmedSyncMode,
        { liveCapture: Boolean(confirmation.liveCapture) },
      )
      // Planning references can change without changing the asset hash.
      if (contentHash(fresh.removedDiscScopedIds) !== contentHash(plan.removedDiscScopedIds))
        throw new AssetQuickReadImportError(
          'import_account_changed',
          '待移除的驱动盘已变化，请重新核对后再导入。账户未修改。',
        )
      const key = `asset-quick-read-recovery-${candidate.snapshotSha256.toLowerCase()}`
      const scopedId = getScopedId(plan.accountId, key)
      await assertSnapshotAvailable(plan.accountId, candidate.snapshotSha256, db)
      const recovery: Recovery = {
        format: 'soda-asset-quick-read-recovery',
        schemaVersion: 1,
        accountId: plan.accountId,
        createdAt: new Date().toISOString(),
        before,
        beforeHash: factHash(before),
        afterHash: factHash(fresh.next),
        ...(candidate.gameMarks && candidate.protocolVersion === '3.4'
          ? {
              markSnapshot: {
                capturedAt: candidate.capturedAt,
                // The player confirmed the observed count, not the merged local inventory.
                warehouseTotal: candidate.counts.discs,
                bySource: Object.fromEntries(
                  fresh.next.discs.flatMap((d) => {
                    const source = d.importSource?.sourceId
                    const mark = source && candidate.gameMarks?.[source]
                    return source &&
                      mark &&
                      d.importBatchId ===
                        'asset-quick-read-' + candidate.snapshotSha256.toLowerCase()
                      ? [[source, { mark, facts: driveDiscFactIdentity(d) }]]
                      : []
                  }),
                ),
              },
            }
          : {}),
      }
      await db.accountPreferences.put({
        scopedId,
        accountId: plan.accountId,
        key,
        value: recovery,
        updatedAt: recovery.createdAt,
      })
      if (fresh.removedDiscScopedIds.length > 0)
        await db.accountDriveDiscs.bulkDelete(fresh.removedDiscScopedIds)
      await db.accountDriveDiscs.bulkPut(fresh.next.discs)
      await db.accountRosters.put(fresh.next.roster!)
      const after = await readFacts(plan.accountId, db)
      if (
        factHash(after) !== recovery.afterHash ||
        after.discs.length !==
          before.discs.length + fresh.summary.newDiscs - fresh.summary.removedDiscs
      )
        throw new AssetQuickReadImportError(
          'import_conservation_failed',
          '账户守恒校验失败，事务已回滚。',
        )
      beforeCommit?.()
      const recap: ImportIncrementalRecap = computeImportIncrementalRecap(before, after)
      return {
        accountId: plan.accountId,
        recoveryKey: key,
        ...fresh.summary,
        totalDiscs: after.discs.length,
        recap,
      }
    },
  )
}

export async function removeSavedAssetQuickReadRecovery(
  accountId: string,
  recoveryKey: string,
  expectedHash: string,
  confirmation: 'downloaded_and_keep_external_copy',
  db: SodaDatabase = database,
) {
  if (
    confirmation !== 'downloaded_and_keep_external_copy' ||
    !/^asset-quick-read-recovery-[a-f0-9]{64}$/.test(recoveryKey)
  )
    throw new Error('请明确确认已下载并保管此恢复副本。')
  return db.transaction('rw', [db.accounts, db.settings, db.accountPreferences], async () => {
    await assertScope(accountId, db)
    const key = getScopedId(accountId, recoveryKey)
    const saved = await db.accountPreferences.get(key)
    if (!saved || saved.accountId !== accountId || contentHash(saved.value) !== expectedHash)
      throw new Error('恢复副本已变化，未移除。')
    const savedRecovery = saved.value as Partial<Recovery> | undefined
    if (
      savedRecovery?.format === 'soda-asset-quick-read-recovery' &&
      !savedRecovery.restoredAt &&
      savedRecovery.markSnapshot?.bySource
    ) {
      const batchId = `asset-quick-read-${recoveryKey.slice(-64)}`
      await db.settings.put({
        key: quickReadMarkCacheKey(accountId, batchId),
        value: savedRecovery.markSnapshot,
      })
    }
    await db.accountPreferences.delete(key)
  })
}

export { restoreAssetQuickReadImport } from './accountImportRestore'
