import { hydrateRosterDefaults } from '../accounts/rosterHydration'
import type { AccountDriveDisc } from '../accounts/types'
import { getScopedId } from '../accounts/types'
import { contentHash } from '../application/contentHash'

import {
  publicScannerDriveDiscData,
  publicScannerSetIdentities,
} from '../application/publicScannerCatalog'

import { driveDiscFactIdentity, reconcileAccountReplacementDiscs } from '../db/discReplacementFacts'
import { preflightDriveDiscImport } from '../domain/discImport'
import { resolveCurrentReleasedIdentity } from '../gameDataPacks/currentReleasedIdentityMap'
import { driveDiscSchema } from '../domain/schemas'
import { type AccountFacts, factHash } from './accountImportRecoverySupport'
import { bindObservedDiscOrder } from './observedDiscOrder'
import { mergeAssetQuickReadRoster } from './accountRosterMerge'
import {
  AssetQuickReadImportError,
  AssetQuickReadRegionError,
  AssetReviewError,
} from './importErrors'
import type { AssetQuickReadCandidate } from './snapshotAdapter'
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

export function createPlan(
  accountId: string,
  candidate: AssetQuickReadCandidate,
  before: AccountFacts,
  planningDiscIds: Set<string>,
  requestedMode: AssetQuickReadSyncMode | 'live' = 'merge_only',
  options?: { liveCapture?: boolean },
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
  if (!candidate.importable || candidate.issues.length) throw new AssetReviewError(candidate.issues)
  // Legacy snapshots have mainland instance IDs. Manual and ZOD-only accounts
  // have no Quick Read region yet, so the first confirmed file can establish it.
  const storedRoster = before.roster?.roster
  const previousRegion =
    storedRoster?.quickReadRegion ??
    (before.discs.some((disc) => disc.importSource?.adapter === 'asset-quick-read') ||
    storedRoster?.agents.some((agent) => agent.observedFacts?.source === 'asset_quick_read')
      ? 'CN'
      : undefined)
  if (previousRegion && previousRegion !== (candidate.gameRegion ?? 'CN'))
    throw new AssetQuickReadRegionError(previousRegion, candidate.gameRegion ?? 'CN')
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
      'snapshot_instance_invalid',
    )
  const incomingSources = new Set(sources)
  const existingBySource = new Map<string, AccountDriveDisc>()
  for (const disc of before.discs) {
    const uid = disc.importSource?.sourceId
    if (!uid || !incomingSources.has(uid)) continue
    if (existingBySource.has(uid))
      throw new AssetQuickReadImportError(
        'import_identity_conflict',
        '已有盘的实例编号重复或品级冲突，未写入账户。',
        'existing_instance_conflict',
      )
    existingBySource.set(uid, disc)
  }
  for (const incoming of parsed.readyDiscs) {
    const previous = existingBySource.get(incoming.importSource!.sourceId!)
    if (previous && previous.rarity !== incoming.rarity)
      throw new AssetQuickReadImportError(
        'import_identity_conflict',
        '已有盘的实例编号重复或品级冲突，未写入账户。',
        'existing_instance_conflict',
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
        'new_instance_collision',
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
      'ambiguous_legacy_match',
    )
  const current = hydrateRosterDefaults(before.roster?.roster ?? {})
  const knownAgentIds = new Set(
    current.agents.map((agent) => resolveCurrentReleasedIdentity(agent.agentId)),
  )
  if (
    candidate.agents.some(
      (agent) => !knownAgentIds.has(resolveCurrentReleasedIdentity(agent.agentId)),
    )
  )
    throw new AssetQuickReadImportError(
      'import_data_unavailable',
      '代理人目录未覆盖本次角色，未写入账户。',
    )
  const confirmedDiscIds = new Set<string>()
  for (const [uid, previous] of existingBySource) {
    const source = previous.importSource
    if (
      source?.adapter === 'asset-quick-read' &&
      /^asset-quick-read:[1-9]\d*$/.test(uid) &&
      source.capturedAt &&
      Date.parse(source.capturedAt) < Date.parse(candidate.capturedAt) &&
      sourceToId.get(uid) === previous.id
    )
      confirmedDiscIds.add(previous.id)
  }
  const merged = mergeAssetQuickReadRoster(
    current,
    candidate,
    sourceToId,
    before.roster?.updatedAt,
    confirmedDiscIds,
  )
  // Quick Read has no completeness proof. Absence alone never means dismantled.
  // Only offer an explicit local reconciliation of older, unannotated S instances.
  // Saved Global files stay merge_only; live Bridge 1.1.4+ captures may reconcile
  // the same inventory just like CN live reads.
  const canFullSync =
    !candidate.gameRegion || requestedMode === 'live' || options?.liveCapture === true
  const asOf = Date.parse(candidate.capturedAt)
  const removable = retained.filter(
    (disc) =>
      canFullSync &&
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
  const syncMode = !canFullSync
    ? 'merge_only'
    : requestedMode === 'live'
      ? sameInventory
        ? 'full_sync'
        : 'merge_only'
      : requestedMode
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
      discs: [
        ...keptRetained,
        ...bindObservedDiscOrder(
          candidate,
          observed,
          before.discs,
          new Set(current.agents.flatMap((a) => a.equippedDiscIds ?? [])),
        ),
      ],
      roster: {
        accountId,
        roster: candidate.gameRegion
          ? { ...cleanedRoster, quickReadRegion: candidate.gameRegion }
          : cleanedRoster,
        updatedAt:
          before.roster && Date.parse(before.roster.updatedAt) > Date.parse(candidate.capturedAt)
            ? before.roster.updatedAt
            : candidate.capturedAt,
        source: before.roster?.source ?? 'manual',
      },
    },
  }
}
