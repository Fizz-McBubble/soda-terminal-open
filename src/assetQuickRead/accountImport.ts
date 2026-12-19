import { hydrateRosterDefaults } from '../accounts/rosterHydration'
import type { AccountDriveDisc } from '../accounts/types'
import { getScopedId } from '../accounts/types'
import { contentHash } from '../application/contentHash'
import {
  computeImportIncrementalRecap,
  type ImportIncrementalRecap,
} from '../application/importIncrementalRecap'
import {
  publicScannerDriveDiscData,
  publicScannerSetIdentities,
} from '../application/publicScannerCatalog'
import { database, type SodaDatabase } from '../db/databaseCore'
import { driveDiscFactIdentity, reconcileAccountReplacementDiscs } from '../db/discReplacementFacts'
import { preflightDriveDiscImport } from '../domain/discImport'
import { driveDiscSchema } from '../domain/schemas'
import {
  type AccountFacts,
  type Recovery,
  assertScope,
  factHash,
  readFacts,
  readPlanningDiscIds,
  validRecovery,
} from './accountImportRecoverySupport'
import { mergeAssetQuickReadRoster } from './accountRosterMerge'
import { AssetQuickReadImportError } from './importErrors'
import type { AssetQuickReadCandidate } from './snapshotAdapter'
export {
  type AssetQuickReadRecoverySummary,
  readLatestAssetQuickReadRecovery,
} from './accountImportRecoverySupport'

export const assetQuickReadRecoveryLimit = 10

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

export type AssetQuickReadSyncMode = 'merge_only' | 'full_sync'

export type AssetQuickReadImportPlan = {
  accountId: string
  snapshotSha256: string
  candidateHash: string
  beforeHash: string
  syncMode: AssetQuickReadSyncMode
  removedDiscScopedIds: string[]
  summary: {
    observedDiscs: number
    newDiscs: number
    updatedDiscs: number
    retainedDiscs: number
    removedDiscs: number
    removableDiscs: number
    observedAgents: number
    protectedFields: number
    syncedManualProgressionFields: number
    inferredDiscLinks: number
  }
  issues: string[]
  importable: boolean
  next: AccountFacts
}

function createPlan(
  accountId: string,
  candidate: AssetQuickReadCandidate,
  before: AccountFacts,
  planningDiscIds: Set<string>,
  requestedMode: AssetQuickReadSyncMode | 'live' = 'merge_only',
): AssetQuickReadImportPlan {
  if (
    !Number.isFinite(Date.parse(candidate.capturedAt)) ||
    (before.roster &&
      (!Number.isFinite(Date.parse(before.roster.updatedAt)) ||
        !Number.isFinite(Date.parse(before.roster.roster.updatedAt)) ||
        before.roster.roster.agents.some((agent) =>
          Object.values(agent.observedFacts?.fields ?? {}).some(
            (field) => field && !Number.isFinite(Date.parse(field.capturedAt)),
          ),
        ))) ||
    before.discs.some(
      (disc) =>
        !Number.isFinite(Date.parse(disc.updatedAt)) ||
        (disc.importSource?.capturedAt !== undefined &&
          !Number.isFinite(Date.parse(disc.importSource.capturedAt))),
    )
  )
    throw new AssetQuickReadImportError(
      'import_snapshot_invalid',
      '驱动盘或快照时间无效，无法核对数据顺序，未写入账户。',
    )
  if (!candidate.importable || candidate.issues.length)
    throw new AssetQuickReadImportError(
      'import_review_required',
      '资产快读结果存在未解决的问题，不能导入。',
    )
  const data = publicScannerDriveDiscData
  if (!data)
    throw new AssetQuickReadImportError(
      'import_data_unavailable',
      '当前驱动盘规则不可用，请先完成数据加载。',
    )
  if (
    candidate.discs.discs.length !== candidate.counts.discs ||
    candidate.discs.discs.filter((disc) => disc.rarity === 'S').length !== candidate.counts.sDiscs
  )
    throw new AssetQuickReadImportError(
      'import_preflight_failed',
      '驱动盘数量或 S 级数量与快照不一致，未写入账户。',
    )
  const parsed = candidate.discs.discs.length
    ? preflightDriveDiscImport(candidate.discs, {
        driveDiscSets: data.driveDiscSets,
        driveDiscSetIdentities: publicScannerSetIdentities,
        driveDiscRules: data.rules,
        gameDataVersion: data.gameVersion,
        existingDiscs: [],
        now: candidate.capturedAt,
        batchId: `asset-quick-read-${candidate.snapshotSha256.toLowerCase()}`,
      })
    : { summary: { failed: 0, skipped: 0 }, readyDiscs: [] }
  if (
    parsed.summary.failed ||
    parsed.summary.skipped ||
    parsed.readyDiscs.length !== candidate.counts.discs
  )
    throw new AssetQuickReadImportError(
      'import_preflight_failed',
      '本次驱动盘预检未全部通过，未写入账户。',
    )
  const sources = parsed.readyDiscs.map((disc) => disc.importSource?.sourceId)
  if (sources.some((source) => !source) || new Set(sources).size !== sources.length)
    throw new AssetQuickReadImportError(
      'import_identity_conflict',
      '物理盘实例编号缺失或重复，未写入账户。',
    )
  const incomingSources = new Set(sources)
  for (const incoming of parsed.readyDiscs) {
    const matches = before.discs.filter(
      (disc) => disc.importSource?.sourceId === incoming.importSource?.sourceId,
    )
    if (matches.length > 1 || matches.some((disc) => disc.rarity !== incoming.rarity))
      throw new AssetQuickReadImportError(
        'import_identity_conflict',
        '已有盘的实例编号重复或品级冲突，未写入账户。',
      )
  }
  const eligible = before.discs.filter(
    (disc) =>
      !disc.importSource?.sourceId?.startsWith('asset-quick-read:') ||
      incomingSources.has(disc.importSource.sourceId),
  )
  const reconciled = reconcileAccountReplacementDiscs(parsed.readyDiscs, eligible)
  // Legacy scans have no physical UID. Equal-sized groups without player
  // annotations can keep all local IDs without moving any per-copy metadata.
  // This remains an inferred link; unequal or annotated groups stay unresolved.
  const reconciledIds = new Set(reconciled.discs.map((disc) => disc.id))
  const availableLegacyByFact = new Map<string, AccountDriveDisc[]>()
  for (const disc of eligible) {
    if (reconciledIds.has(disc.id) || disc.importSource?.sourceId?.startsWith('asset-quick-read:'))
      continue
    const identity = driveDiscFactIdentity(disc)
    const group = availableLegacyByFact.get(identity) ?? []
    group.push(disc)
    availableLegacyByFact.set(identity, group)
  }
  const knownIds = new Set(before.discs.map((disc) => disc.id))
  const protectedDiscIds = new Set([
    ...planningDiscIds,
    ...(before.roster?.roster.agents.flatMap((agent) => agent.equippedDiscIds ?? []) ?? []),
  ])
  const unmatchedByFact = new Map<string, number[]>()
  for (const [index, disc] of reconciled.discs.entries()) {
    if (knownIds.has(disc.id)) continue
    const identity = driveDiscFactIdentity(disc)
    const group = unmatchedByFact.get(identity) ?? []
    group.push(index)
    unmatchedByFact.set(identity, group)
  }
  for (const [identity, indexes] of unmatchedByFact) {
    const legacy = availableLegacyByFact.get(identity) ?? []
    if (
      legacy.length !== indexes.length ||
      legacy.length < 2 ||
      legacy.some((disc) => disc.favorite || disc.tags.length > 0 || protectedDiscIds.has(disc.id))
    )
      continue
    const orderedLegacy = legacy.toSorted((a, b) => a.id.localeCompare(b.id))
    const orderedIndexes = indexes.toSorted((a, b) =>
      reconciled.discs[a]!.importSource!.sourceId!.localeCompare(
        reconciled.discs[b]!.importSource!.sourceId!,
      ),
    )
    orderedIndexes.forEach((index, position) => {
      const old = orderedLegacy[position]!
      reconciled.discs[index] = {
        ...reconciled.discs[index]!,
        id: old.id,
        favorite: old.favorite,
        tags: [...old.tags],
        createdAt: old.createdAt,
      }
    })
  }
  const knownById = new Map(before.discs.map((disc) => [disc.id, disc]))
  const matchedIds = new Set<string>()
  const sourceToId = new Map<string, string>()
  let inferredDiscLinks = 0
  const observed = reconciled.discs.map((disc) => {
    const previous = knownById.get(disc.id)
    if (previous) {
      matchedIds.add(previous.id)
      if (previous.importSource?.sourceId !== disc.importSource?.sourceId) inferredDiscLinks++
    }
    const id =
      previous?.id ?? `asset-disc-${disc.importSource!.sourceId!.slice('asset-quick-read:'.length)}`
    if (!previous && knownById.has(id))
      throw new AssetQuickReadImportError(
        'import_identity_conflict',
        '新实例编号与旧盘冲突，未写入账户。',
      )
    const unchangedFacts =
      previous && driveDiscFactIdentity(previous) === driveDiscFactIdentity(disc)
    const previousCapturedAt = previous?.importSource?.capturedAt
    const staleObservation =
      previousCapturedAt && Date.parse(candidate.capturedAt) <= Date.parse(previousCapturedAt)
    if (previous && staleObservation && !unchangedFacts)
      throw new AssetQuickReadImportError(
        'import_snapshot_stale',
        '文件中的驱动盘数据早于或冲突于已保存的资产快读结果，请重新读取，未写入账户。',
      )
    // An identical older observation can still resolve equipment IDs, but must not rewind its provenance.
    if (previous && staleObservation) {
      sourceToId.set(disc.importSource!.sourceId!, id)
      return previous
    }
    const value: AccountDriveDisc = {
      ...previous,
      ...disc,
      id,
      scopedId: getScopedId(accountId, id),
      accountId,
      sourceLegacyId: previous?.sourceLegacyId ?? null,
      migratedAt: previous?.migratedAt ?? null,
      updatedAt:
        previous && Date.parse(previous.updatedAt) > Date.parse(disc.updatedAt)
          ? previous.updatedAt
          : disc.updatedAt,
      discVersion: unchangedFacts
        ? previous.discVersion
        : contentHash({ id, facts: driveDiscFactIdentity(disc) }),
    }
    driveDiscSchema.parse(value)
    sourceToId.set(disc.importSource!.sourceId!, id)
    return value
  })
  const retained = before.discs.filter((disc) => !matchedIds.has(disc.id))
  // A different number of indistinguishable legacy records must not silently create duplicates.
  const retainedLegacyFacts = new Set(
    retained
      .filter((disc) => !disc.importSource?.sourceId?.startsWith('asset-quick-read:'))
      .map(driveDiscFactIdentity),
  )
  if (
    observed.some(
      (disc) => !matchedIds.has(disc.id) && retainedLegacyFacts.has(driveDiscFactIdentity(disc)),
    )
  )
    throw new AssetQuickReadImportError(
      'import_identity_conflict',
      '旧盘中有同属性记录暂无法确认对应关系，未自动合并或删除。',
    )
  const current = hydrateRosterDefaults(before.roster?.roster ?? {})
  const knownAgentIds = new Set(current.agents.map((agent) => agent.agentId))
  if (candidate.agents.some((agent) => !knownAgentIds.has(agent.agentId)))
    throw new AssetQuickReadImportError(
      'import_data_unavailable',
      '代理人目录未覆盖本次角色，未写入账户。',
    )
  const merged = mergeAssetQuickReadRoster(current, candidate, sourceToId, before.roster?.updatedAt)
  // Quick Read has no completeness proof. Absence alone never means dismantled.
  // Only offer an explicit local reconciliation of older, unannotated S instances.
  const asOf = Date.parse(candidate.capturedAt)
  const removable = retained.filter(
    (disc) =>
      candidate.counts.sDiscs > 0 &&
      disc.rarity === 'S' &&
      disc.importSource?.adapter === 'asset-quick-read' &&
      /^asset-quick-read:[1-9]\d*$/.test(disc.importSource.sourceId ?? '') &&
      !!disc.importSource.capturedAt &&
      Date.parse(disc.importSource.capturedAt) < asOf &&
      Date.parse(disc.updatedAt) < asOf &&
      !disc.favorite &&
      !disc.tags.length &&
      !planningDiscIds.has(disc.id),
  )
  // A live capture may propose reconciliation only with continuity of inventory.
  // A file, an inferred panel match or a different account never opts the player in.
  const sameInventory =
    requestedMode === 'live' &&
    removable.length > 0 &&
    observed.some((disc) => {
      const previous = knownById.get(disc.id)
      return (
        previous &&
        disc.rarity === 'S' &&
        previous.importSource?.adapter === 'asset-quick-read' &&
        previous.importSource.sourceId === disc.importSource?.sourceId &&
        Date.parse(previous.importSource.capturedAt ?? '') < asOf &&
        driveDiscFactIdentity(previous) === driveDiscFactIdentity(disc)
      )
    })
  const syncMode =
    requestedMode === 'live' ? (sameInventory ? 'full_sync' : 'merge_only') : requestedMode
  const removed = syncMode === 'full_sync' ? removable : []
  const removedIdSet = new Set(removed.map((disc) => disc.id))
  const keptRetained =
    removedIdSet.size > 0 ? retained.filter((disc) => !removedIdSet.has(disc.id)) : retained
  const cleanedRoster =
    removedIdSet.size > 0
      ? {
          ...merged.roster,
          agents: merged.roster.agents.map((agent) =>
            agent.equippedDiscIds?.some((id) => removedIdSet.has(id))
              ? {
                  ...agent,
                  equippedDiscIds: agent.equippedDiscIds.filter((id) => !removedIdSet.has(id)),
                }
              : agent,
          ),
        }
      : merged.roster
  return {
    accountId,
    snapshotSha256: candidate.snapshotSha256,
    candidateHash: contentHash(candidate),
    beforeHash: factHash(before),
    syncMode,
    removedDiscScopedIds: removed.map((disc) => disc.scopedId),
    summary: {
      observedDiscs: observed.length,
      newDiscs: observed.length - matchedIds.size,
      updatedDiscs: matchedIds.size,
      retainedDiscs: keptRetained.length,
      removedDiscs: removed.length,
      removableDiscs: removable.length,
      observedAgents: candidate.agents.length,
      protectedFields: merged.protectedFields,
      syncedManualProgressionFields: merged.syncedManualProgressionFields,
      inferredDiscLinks,
    },
    issues: [],
    importable: true,
    next: {
      discs: [...keptRetained, ...observed],
      roster: {
        accountId,
        roster: cleanedRoster,
        updatedAt:
          before.roster && Date.parse(before.roster.updatedAt) > Date.parse(candidate.capturedAt)
            ? before.roster.updatedAt
            : candidate.capturedAt,
        source: before.roster?.source ?? 'manual',
      },
    },
  }
}

export function prepareAssetQuickReadImport(
  accountId: string,
  candidate: AssetQuickReadCandidate,
  db: SodaDatabase = database,
  options?: { syncMode?: AssetQuickReadSyncMode | 'live' },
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
    syncMode?: AssetQuickReadSyncMode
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
        key: `asset-quick-read-mark-cache:${accountId}:${batchId}`,
        value: savedRecovery.markSnapshot,
      })
    }
    await db.accountPreferences.delete(key)
  })
}

export { restoreAssetQuickReadImport } from './accountImportRestore'
