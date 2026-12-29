import { splitQuickReadHistory } from '../domain/discOrdering'
import { sameOrderSource } from '../domain/discOrderSource'
import { discTargetIdentity } from '../accounts/savedDiscTargets'
import { resolvePlanningDiscReferences } from '../accounts/planningDiscReferences'
import {
  latestQuickReadBatch,
  readQuickReadEvidence,
  validRecovery,
  type Recovery,
} from '../assetQuickRead/quickReadRecoveryFacts'
import { getPublicFormalImportActiveAccount } from '../application/publicFormalImportAccount'
import {
  publicScannerDriveDiscData,
  publicScannerSetIdentities,
} from '../application/publicScannerCatalog'
import { database } from '../db/databaseCore'
import { driveDiscFactIdentity } from '../db/discReplacementFacts'
import {
  discGameMarkSchema,
  reconcileGameMark,
  type ReviewedGameMark,
} from '../domain/discGameMark'
import { assessScanImportItem } from '../domain/scanImportAssessment'
import {
  resolveScanBatchManifest,
  isIncrementalPrefixScanBatch,
} from '../domain/scanImportManifest'
import type { ScanImportBatchMeta, ScanImportItem } from '../domain/scanImportStagingSchemas'
import { driveDiscSchema, type DriveDisc } from '../domain/schemas'
import { activeScannerResultBatchSettingKey } from '../scanner/resultHandoff'
import { matchMarkRows } from './warehouseGameMarkModel'
import { fullScanConfig, resolveMarkOrder } from './warehouseMarkOrder'

const panel = driveDiscSchema.pick({
  setId: true,
  slot: true,
  level: true,
  rarity: true,
  mainStat: true,
  subStats: true,
})
export function markScanIndex(batch: ScanImportBatchMeta, items: ScanImportItem[]) {
  if (
    !publicScannerDriveDiscData ||
    !batch.total ||
    batch.manifest?.schemaVersion !== 2 ||
    batch.manifest.legacyAdapter ||
    isIncrementalPrefixScanBatch(batch) ||
    batch.importHistory?.at(-1)?.action === 'rolled_back' ||
    new Set(items.map((i) => i.sequence)).size !== items.length ||
    items.some((i) => !Number.isInteger(i.sequence) || i.sequence < 1 || i.sequence > items.length)
  )
    return null
  const { manifest } = resolveScanBatchManifest(batch, items)
  if (manifest.capturedTotal !== items.length || manifest.markLayout?.sPrefix === false) return null
  if (
    manifest.markLayout &&
    (manifest.scanConfigIdentity !== fullScanConfig ||
      items.some((item) => item.candidate.rarity !== 'S'))
  )
    return null
  const context = {
    ...publicScannerDriveDiscData,
    driveDiscSetIdentities: publicScannerSetIdentities,
  }
  // Recheck values against the same main-stat and upgrade rules as import, without staging or writing.
  return items.flatMap((item) => {
    const assessed = assessScanImportItem({ ...item, state: 'ready' }, context)
    const parsed = panel.safeParse(assessed.candidate)
    if (!parsed.success || parsed.data.rarity !== 'S') return []
    // Retain ambiguous complete panels in the index, even when one needs review.
    const reviewed =
      (item.state === 'ready' || item.state === 'imported') &&
      !item.duplicate &&
      !item.issues.length &&
      assessed.state === 'ready' &&
      !assessed.candidate.subStats.some((s) => s.confidence === 'low')
    const mark =
      batch.manifest?.scanConfigIdentity === fullScanConfig ? item.evidence.gameMark : undefined
    return [
      {
        facts: driveDiscFactIdentity(parsed.data),
        sequence: item.sequence,
        reviewed,
        ...(mark
          ? { mark: reviewed && !item.confirmations.length ? mark : ('unknown' as const) }
          : {}),
      },
    ]
  })
}

type ScanIndex = NonNullable<ReturnType<typeof markScanIndex>>

// Identity comes from the observed instance or the unique complete panel, never
// from the relative position of a row. Absent (legacy) and unreadable differ.
export function reconcileMarkSources(
  discs: readonly DriveDisc[],
  quick: Recovery['markSnapshot'],
  batchId: string | undefined,
  index?: ScanIndex,
) {
  if (!quick && !index?.some((row) => row.mark)) return undefined
  const byPanel = new Map<string, ScanIndex[number] | null>()
  for (const row of index ?? []) byPanel.set(row.facts, byPanel.has(row.facts) ? null : row)
  const observed = new Map<string, ReviewedGameMark>()
  for (const disc of discs) {
    const facts = driveDiscFactIdentity(disc)
    const source = disc.importSource
    const reading =
      quick &&
      disc.importBatchId === batchId &&
      source?.capturedAt === quick.capturedAt &&
      source.sourceId
        ? quick.bySource[source.sourceId]
        : undefined
    const scan = byPanel.get(facts)
    const fromQuick = reading
      ? reading.facts === facts
        ? discGameMarkSchema.catch('unknown').parse(reading.mark)
        : 'unknown'
      : undefined
    const fromScan =
      scan === null || scan?.reviewed === false
        ? 'unknown'
        : scan?.mark && discGameMarkSchema.catch('unknown').parse(scan.mark)
    observed.set(disc.id, reconcileGameMark(fromQuick, fromScan))
  }
  return observed
}

// Keeping an earlier S disc does not make it a cell in the new capture. Require
// a verified pre-import copy, at least one unchanged S instance bridging the
// two reads, and a one-to-one match for every cell in the confirmed receipt.
function retainedSCheck(
  accountId: string,
  discs: readonly DriveDisc[],
  batchId: string,
  recovery: Partial<Recovery> | undefined,
) {
  if (!discs.some((d) => d.rarity === 'S' && d.importBatchId !== batchId)) return
  if (!validRecovery(recovery, accountId)) return
  const previous = new Map(recovery.before.discs.map((d) => [d.id, d]))
  if (previous.size !== recovery.before.discs.length) return
  function sameInstance(d: DriveDisc) {
    const old = previous.get(d.id)
    return old?.importSource?.adapter === 'asset-quick-read' &&
      old.importSource.sourceId === d.importSource?.sourceId &&
      driveDiscFactIdentity(old) === driveDiscFactIdentity(d)
      ? old
      : undefined
  }
  if (
    !discs.some(
      (d) =>
        d.rarity === 'S' &&
        d.importBatchId === batchId &&
        Date.parse(sameInstance(d)?.importSource?.capturedAt ?? '') <
          Date.parse(d.importSource?.capturedAt ?? ''),
    )
  )
    return
  return (d: DriveDisc) => {
    const old = sameInstance(d)
    return (
      !!old &&
      old.importBatchId === d.importBatchId &&
      old.importSource?.capturedAt === d.importSource?.capturedAt &&
      sameOrderSource(old.importSource, d.importSource)
    )
  }
}

function quickReadGrid(
  accountId: string,
  discs: readonly DriveDisc[],
  batchId: string | undefined,
  receipt: Awaited<ReturnType<typeof readQuickReadEvidence>>,
  requireReceipt = false,
) {
  const quick = receipt?.marks
  if (!batchId || quick?.warehouseTotal === undefined) return requireReceipt ? undefined : discs
  const total = quick.warehouseTotal
  if (!Number.isSafeInteger(total) || total < 1 || total > 3000) return
  const groups = splitQuickReadHistory(
    discs,
    batchId,
    quick.capturedAt,
    retainedSCheck(accountId, discs, batchId, receipt?.recovery),
  )
  if (!groups || groups.current.length !== total) return
  if (requireReceipt || groups.retained.length) {
    if (Object.keys(quick.bySource).length !== total) return
    for (const disc of groups.current) {
      const uid = disc.importSource?.sourceId
      if (!uid || quick.bySource[uid]?.facts !== driveDiscFactIdentity(disc)) return
    }
  }
  return groups.current
}

async function readEvidence(accountId: string, discs: readonly DriveDisc[], db = database) {
  const { batchId, when } = latestQuickReadBatch(discs)
  const receipt = batchId ? await readQuickReadEvidence(db, accountId, batchId, when) : undefined
  const quick = receipt?.marks
  const active = (await db.settings.get(activeScannerResultBatchSettingKey(accountId)))?.value
  const batches = await db.accountScanImportBatches.where('accountId').equals(accountId).toArray()
  // UTC input may omit milliseconds. Compare instants, and never let storage
  // order break a tie between two captures of the same warehouse.
  const latest = batches.reduce((time, row) => Math.max(time, Date.parse(row.createdAt)), when)
  const newest = batches.filter((row) => Date.parse(row.createdAt) === latest)
  const batch = active
    ? newest.find((row) => row.id === active)
    : newest.length === 1
      ? newest[0]
      : undefined
  let index: ScanIndex | undefined
  if (batch) {
    const items = await db.accountScanImportItems
      .where('[accountId+batchId]')
      .equals([accountId, batch.id])
      .toArray()
    try {
      index = markScanIndex(batch, items) ?? undefined
    } catch {
      // A changed manifest cannot contribute either a position or an observation.
    }
  }
  // A legacy full scan gives us the S order but no scrollbar size. Use only
  // the latest intact Quick Read for an expected count. The helper checks
  // this count against the game before navigating to any target.
  const pair =
    !batch?.manifest?.markLayout && index && discs.some((d) => d.rarity !== 'S') ? index : undefined
  const confirmed = quickReadGrid(accountId, discs, batchId, receipt, !!pair)
  // Prefer a newer complete scan. If it matches just the confirmed batch,
  // compare its S panels against that batch, not against surplus local rows.
  const useConfirmed =
    index &&
    confirmed &&
    batch &&
    latest > when &&
    index.length === batch.total &&
    index.length === confirmed.filter((d) => d.rarity === 'S').length &&
    (batch.manifest?.markLayout?.warehouseTotal ?? confirmed.length) === confirmed.length
  const grid = index && !pair && !useConfirmed ? discs : confirmed
  const marks = reconcileMarkSources(discs, quick, batchId, index)
  if (marks && grid && grid.length < discs.length) {
    const observed = new Set(grid.map((d) => d.id))
    for (const disc of discs) if (!observed.has(disc.id)) marks.set(disc.id, 'unknown')
  }
  const paired =
    !!pair &&
    !!grid &&
    latest > when &&
    batch?.manifest?.scanConfigIdentity === fullScanConfig &&
    pair.length === batch.total &&
    pair.every((row) => row.reviewed)
  return {
    batch,
    index,
    quickTime: when,
    grid,
    paired,
    total: paired ? grid.length : batch?.manifest?.markLayout?.warehouseTotal,
    unresolved: !Number.isFinite(latest) || (newest.length > 0 && !index) || (pair && !paired),
    // Bind both the physical layout and ordered panels. These identifiers
    // stay in the local review and never become part of a helper request.
    sourceIdentity: index
      ? JSON.stringify([
          batch!.manifest!.sourceHash,
          batch!.manifest!.payloadHash,
          ...(paired || (useConfirmed && grid && grid.length < discs.length)
            ? [batchId, when, grid.length]
            : []),
        ])
      : JSON.stringify([batchId, when, quick?.warehouseTotal]),
    marks,
  }
}

function resolveObservedOrder(
  equipped: ReadonlySet<string>,
  { batch, index, unresolved, grid }: Awaited<ReturnType<typeof readEvidence>>,
) {
  if (unresolved || !grid) return { state: 'incomplete' } as const
  // A scan observes S panels only. Retained inventory does not prove the current game grid.
  const panels = index ? grid.filter((disc) => disc.rarity === 'S') : grid
  const map = resolveMarkOrder(
    panels,
    equipped,
    index && { config: batch?.manifest?.scanConfigIdentity, index },
  )
  return map ? ({ state: 'checked', map } as const) : ({ state: 'noScan' } as const)
}

// The preview and the last check share the same eligibility rules. Never reuse
// a previously calculated order for a write: the roster or plans may have changed.
export function loadMarkReview(accountId: string, discs: readonly DriveDisc[], db = database) {
  return db.transaction(
    'r',
    [
      db.settings,
      db.accountPreferences,
      db.accountScanImportBatches,
      db.accountScanImportItems,
      db.accountRosters,
    ],
    async () => {
      const evidence = await readEvidence(accountId, discs, db)
      const roster = await db.accountRosters.get(accountId)
      const equipped = new Set(roster?.roster.agents.flatMap((a) => a.equippedDiscIds ?? []))
      const order = resolveObservedOrder(equipped, evidence)
      const { total, paired } = evidence
      const count = evidence.index?.length
      const manual =
        order.state !== 'checked' ? order.state : !order.map.ordered ? 'incomplete' : undefined
      const positionSource = (() => {
        if (order.state !== 'checked') return order.state
        if (!order.map.ordered)
          return order.map.config === fullScanConfig && count === evidence.batch?.total
            ? 'mismatch'
            : 'incomplete'
        if (evidence.index) return 'scan'
        return order.map.estimated ? 'estimated' : 'calibrated'
      })()
      // Older scans may have no game marks. A readable panel that failed
      // validation must still be excluded before the player selects targets.
      const unreviewed = new Set(
        evidence.index?.filter((row) => !row.reviewed).map((row) => row.facts),
      )
      return {
        positionSource,
        unreviewed,
        marks: evidence.marks,
        manual,
        sourceIdentity: evidence.sourceIdentity,
        layout:
          !manual && !paired && total && count && total > count ? { total, count } : undefined,
        pairedLayout: !manual && paired && total && count ? { total, count } : undefined,
        quickLayout:
          !manual &&
          order.state === 'checked' &&
          !evidence.index &&
          evidence.grid &&
          evidence.grid.length < discs.length
            ? {
                total: evidence.grid.length,
                count: order.map.index.length,
                retained: discs.length - evidence.grid.length,
              }
            : undefined,
      } as const
    },
  )
}

export async function loadGameMarks(accountId: string, discs: readonly DriveDisc[], db = database) {
  return (await loadMarkReview(accountId, discs, db)).marks
}

function markReviewTables(db = database) {
  return [
    db.settings,
    db.accounts,
    db.accountPreferences,
    db.accountDriveDiscs,
    db.accountRosters,
    db.accountPlanningDrafts,
    db.accountScanImportBatches,
    db.accountScanImportItems,
  ]
}

async function currentMarkScope(
  accountId: string,
  discs: readonly DriveDisc[],
  targetIdentity: string,
) {
  const db = database
  const account = await getPublicFormalImportActiveAccount(db)
  if (account?.id !== accountId) return
  const live = await db.accountDriveDiscs.where('accountId').equals(accountId).toArray()
  const inventory = new Map(discs.map((d) => [d.id, d]))
  if (
    live.length !== inventory.size ||
    live.some((d) => {
      const previous = inventory.get(d.id)
      return (
        !previous ||
        previous.importBatchId !== d.importBatchId ||
        previous.importSource?.sourceId !== d.importSource?.sourceId ||
        previous.importSource?.capturedAt !== d.importSource?.capturedAt ||
        !sameOrderSource(previous.importSource, d.importSource) ||
        previous.favorite !== d.favorite ||
        driveDiscFactIdentity(previous) !== driveDiscFactIdentity(d)
      )
    })
  )
    return
  // A roster or a saved plan can change in another tab without changing the disc.
  const roster = await db.accountRosters.get(accountId)
  const drafts = await db.accountPlanningDrafts.where('accountId').equals(accountId).toArray()
  if (discTargetIdentity(roster?.roster, drafts) !== targetIdentity) return
  return { live, inventory, roster, drafts }
}

// Returning from Scan & Import can add a fresh layout without changing assets.
// Reuse the same account and plan guard as the final check, never import a batch here.
export function refreshMarkReview(
  accountId: string,
  discs: readonly DriveDisc[],
  targetIdentity = '',
) {
  return database.transaction('r', markReviewTables(), async () => {
    const scope = await currentMarkScope(accountId, discs, targetIdentity)
    if (!scope) return
    return loadMarkReview(accountId, scope.live)
  })
}

export async function checkMarkScan(
  accountId: string,
  discs: readonly DriveDisc[],
  selected: readonly DriveDisc[],
  expected?: ReadonlyMap<string, ReviewedGameMark>,
  targetIdentity = '',
  expectedSource?: string,
) {
  return database.transaction('r', markReviewTables(), async () => {
    const scope = await currentMarkScope(accountId, discs, targetIdentity)
    if (!scope) return { state: 'changed' } as const
    const { live, inventory, roster, drafts } = scope
    const ids = new Set(selected.map((d) => d.id))
    // A selected panel must still belong to that exact inventory row. A matching
    // panel on a different disc must not inherit the old disc's protection checks.
    if (
      !ids.size ||
      ids.size !== selected.length ||
      selected.some((d) => {
        const saved = inventory.get(d.id)
        return (
          !saved ||
          saved.favorite ||
          saved.rarity !== 'S' ||
          driveDiscFactIdentity(saved) !== driveDiscFactIdentity(d)
        )
      })
    )
      return { state: 'changed' } as const
    if (
      roster?.roster.agents.some((a) => a.equippedDiscIds?.some((id) => ids.has(id))) ||
      drafts.some((draft) =>
        resolvePlanningDiscReferences(draft).referenceIds.some((id) => ids.has(id)),
      )
    )
      return { state: 'changed' } as const

    const evidence = await readEvidence(accountId, live)
    const { batch, index, marks, quickTime } = evidence
    if (evidence.grid && evidence.grid.length < live.length) {
      const observed = new Set(evidence.grid.map((d) => d.id))
      if (selected.some((disc) => !observed.has(disc.id))) return { state: 'changed' } as const
    }
    if (
      live.some((d) => expected?.get(d.id) !== marks?.get(d.id)) ||
      (marks && selected.some((d) => marks.get(d.id) !== 'clear'))
    )
      return { state: 'changed' } as const
    const equipped = new Set(roster?.roster.agents.flatMap((a) => a.equippedDiscIds ?? []))
    if (expectedSource !== undefined && expectedSource !== evidence.sourceIdentity)
      return { state: 'scanChanged' } as const
    const order = resolveObservedOrder(equipped, evidence)
    if (order.state !== 'checked') return order
    const { map } = order
    const rows = matchMarkRows(selected, map.index)
    return {
      state: 'checked',
      capturedAt: index ? batch!.createdAt : new Date(quickTime).toISOString(),
      config: map.config,
      estimated: map.estimated,
      warehouseTotal: evidence.total,
      rows,
      ordered: rows.every((row) => row.sequence !== undefined) ? map.ordered : undefined,
    } as const
  })
}
