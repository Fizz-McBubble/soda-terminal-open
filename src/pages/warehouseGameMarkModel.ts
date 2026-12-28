import { fullScanConfig, quickConfig } from './warehouseMarkOrder'
import { driveDiscFactIdentity } from '../db/discReplacementFacts'
import type { DriveDisc } from '../domain/schemas'
import type { ReviewedGameMark } from '../domain/discGameMark'
import {
  filterFamily,
  currentDiscAction,
  hasWarehouseProtection,
  type WarehouseReviewItem,
} from './warehouseCleanupReview'
import { needsWarehouseDecisionRecheck } from './warehouseActionGuidanceModel'
import { matchesWarehouseDiscFilters } from './warehouseDiscFilters'
import type { FilterState } from './warehouseDiscPresentation'

export type MarkDirection = 'keep' | 'cleanup'
export type MarkRow = {
  disc: DriveDisc
  kind?: 'quality_keep' | 'embryo'
  reason?: 'protected' | 'duplicate' | 'review' | 'reserve' | 'marked' | 'uncertain'
}
export type MarkScope = {
  discs: readonly DriveDisc[]
  analyzed: readonly DriveDisc[]
  actions: readonly WarehouseReviewItem[]
  filters: FilterState
  marks?: ReadonlyMap<string, ReviewedGameMark>
}

// A duplicate hidden by the filter or in another group still matters.
function uniqueBy<T>(entries: readonly T[], key: (entry: T) => string) {
  const index = new Map<string, T | null>()
  for (const entry of entries) {
    const k = key(entry)
    index.set(k, index.has(k) ? null : entry)
  }
  return index
}

function isQualifiedEmbryo(item: WarehouseReviewItem) {
  return (
    !item.savedSetUses?.length &&
    item.action === 'enhance' &&
    item.recommendationState === 'current' &&
    item.evidenceState === 'complete' &&
    item.finalRecommendation?.state === 'current' &&
    item.finalRecommendation.action === 'enhance' &&
    item.absoluteRetention?.reasonKind === 'try_next_upgrade' &&
    item.absoluteRetention.sourceCoverage === 'complete' &&
    item.nextStep?.kind === 'try_upgrade'
  )
}

export function gameMarkGroups(
  { discs, analyzed, actions, filters, marks }: MarkScope,
  unreviewed?: ReadonlySet<string>,
) {
  const byId = uniqueBy(discs, (d) => d.id)
  const byFacts = uniqueBy(discs, driveDiscFactIdentity)
  const before = uniqueBy(analyzed, (d) => d.id)
  const items = uniqueBy(actions, (item) => item.disc.id)
  // Align with the main list's single-truth reserve: keep at most the last 1 surviving S copy
  // for supported 4-6 slot set/main combinations, with no extra modal-only 3-copy or slot-5 drift.
  const families = new Map<
    string,
    { surviving: number; supported: boolean; candidates: MarkRow[] }
  >()
  const result: { keep: MarkRow[]; cleanup: MarkRow[]; staleLocked: MarkRow[] } = {
    keep: [],
    cleanup: [],
    staleLocked: [],
  }
  const factFilters: FilterState = {
    ...filters,
    cleanupGroup: undefined,
    referenced: 'all',
  }
  for (const item of actions) {
    const { action } = item
    const disc = byId.get(item.disc.id)
    if (!disc || disc.rarity !== 'S') continue
    const embryo = isQualifiedEmbryo(item)
    if (action === 'enhance' && !embryo) continue
    const target: MarkDirection = action === 'cleanup' ? 'cleanup' : 'keep'
    const mark = marks ? (marks.get(disc.id) ?? 'unknown') : undefined
    const inUse = hasWarehouseProtection(item) || disc.favorite
    const familyKey = filterFamily(disc)
    const captured = before.get(disc.id)
    const facts = driveDiscFactIdentity(disc)
    const final = item.finalRecommendation
    let reason: MarkRow['reason']
    if (inUse || final?.basis === 'explicit_protection' || final?.basis === 'recorded_use')
      reason = 'protected'
    else if (!byFacts.get(facts) || !items.get(disc.id)) reason = 'duplicate'
    else if (
      unreviewed?.has(facts) ||
      !captured ||
      // The action is a summary. Substats and rarity come from the analyzed snapshot.
      item.disc.setId !== disc.setId ||
      item.disc.slot !== disc.slot ||
      item.disc.level !== disc.level ||
      item.disc.mainStat !== disc.mainStat ||
      driveDiscFactIdentity(captured) !== facts ||
      item.recommendationState !== 'current' ||
      final?.state !== 'current' ||
      final.action !== action ||
      item.evidenceState !== 'complete' ||
      item.statuses.some((s) => s === 'stale' || s === 'needs_review') ||
      needsWarehouseDecisionRecheck(item) ||
      (target === 'keep'
        ? embryo
          ? false
          : final.basis === 'saved_set'
            ? !item.savedSetUses?.some((use) => use.reason !== 'potential') ||
              !item.cleanupAssessment?.complete
            : final.basis !== 'absolute_quality' ||
              item.absoluteRetention?.disposition !== 'keep' ||
              item.absoluteRetention.sourceCoverage !== 'complete'
        : !!item.savedSetUses?.length ||
          final.basis !== 'absolute_quality' ||
          currentDiscAction(item, true).action !== 'cleanup')
    )
      reason = 'review'

    const matchesView = matchesWarehouseDiscFilters(item, { ...factFilters, action })
    // Surface outdated in-game locked transitional discs as read-only manual unlock hints
    // (never auto-unlocked, never included in auto-marking selection).
    const row: MarkRow = {
      disc,
      ...(target === 'keep' ? { kind: embryo ? 'embryo' : 'quality_keep' } : {}),
      reason,
    }
    if (mark === 'locked' || mark === 'discarded') row.reason = 'marked'
    else if (mark === 'unknown' || mark === 'changed') row.reason ??= 'uncertain'
    const manualReview = target === 'cleanup' && !reason && mark === 'locked'
    if (manualReview && matchesView) result.staleLocked.push(row)
    if (target === 'cleanup' && (!row.reason || manualReview) && disc.slot >= 4) {
      const family = families.get(familyKey) ?? { surviving: 0, supported: false, candidates: [] }
      family.candidates.push(row)
      families.set(familyKey, family)
    }
    if (matchesView) result[target].push(row)
  }
  for (const d of discs) {
    const family = families.get(filterFamily(d))
    if (!family || d.rarity !== 'S' || !byId.get(d.id)) continue
    const item = items.get(d.id)
    const mark = marks?.get(d.id)
    const isCandidate = family.candidates.some((row) => row.disc.id === d.id)
    // Discarded or conflicting observations cannot count as a surviving last copy.
    if (!isCandidate && (!marks || mark === 'clear' || mark === 'locked')) {
      if (item?.action !== 'cleanup' || mark === 'locked') family.surviving++
    }
    const evidence = item?.absoluteRetention
    if (
      !evidence ||
      evidence.reasonKind !== 'no_supported_use' ||
      evidence.leadingUses.some((u) => u.mainFit === 'valid')
    )
      family.supported = true
  }
  const retainedLocks = new Set<string>()
  for (const { surviving, supported, candidates } of families.values()) {
    if (!supported || surviving > 0 || !candidates.length) continue
    const score = (row: MarkRow) => items.get(row.disc.id)?.absoluteRetention?.bestUseScore ?? -1
    // An existing lock can cover the fallback only if we do not also suggest releasing it.
    candidates.sort(
      (a, b) =>
        Number(b.reason === 'marked') - Number(a.reason === 'marked') ||
        score(b) - score(a) ||
        b.disc.level - a.disc.level ||
        a.disc.id.localeCompare(b.disc.id),
    )
    const fallback = candidates[0]!
    if (fallback.reason === 'marked') retainedLocks.add(fallback.disc.id)
    else fallback.reason = 'reserve'
  }
  result.staleLocked = result.staleLocked.filter((row) => !retainedLocks.has(row.disc.id))
  return result
}

// Both import paths describe a one-based index in the unfiltered game grid.
export function markScanGridPosition(sequence: number, config?: string) {
  if (
    (config !== fullScanConfig && config !== quickConfig) ||
    !Number.isSafeInteger(sequence) ||
    sequence < 1
  )
    return undefined
  return { row: Math.floor((sequence - 1) / 9) + 1, column: ((sequence - 1) % 9) + 1 }
}

// Sequence is a locator only. Never match by order, name, or slot alone.
export function matchMarkRows(
  selected: readonly DriveDisc[],
  scanned: readonly { facts: string; sequence: number; reviewed: boolean }[],
) {
  const index = uniqueBy(scanned, (row) => row.facts)
  return selected
    .map((disc) => {
      const row = index.get(driveDiscFactIdentity(disc))
      const reason =
        row === null
          ? ('duplicate' as const)
          : !row
            ? ('missing' as const)
            : !row.reviewed
              ? ('review' as const)
              : undefined
      return { disc, reason, sequence: reason ? undefined : row?.sequence }
    })
    .sort((a, b) => (a.sequence ?? Infinity) - (b.sequence ?? Infinity))
}

// Index the S-rank inventory once per review. Filter counts still include
// unselected discs, protected pieces and matches outside the visible group.
export function createMarkFilterLookup(discs: readonly DriveDisc[]) {
  const families = new Map<string, DriveDisc[]>()
  for (const disc of discs) {
    if (disc.rarity !== 'S') continue
    const key = filterFamily(disc)
    const pool = families.get(key)
    if (pool) pool.push(disc)
    else families.set(key, [disc])
  }
  return (disc: DriveDisc) => filterForDisc(disc, families.get(filterFamily(disc)) ?? [])
}

// Game filters take stat names and a match count, not values. Evaluate all
// subsets of the (at most four) observed lines, preferring fewer taps on ties.
function filterForDisc(disc: DriveDisc, pool: readonly DriveDisc[]) {
  const names = disc.subStats.slice(0, 4).map((s) => s.stat)
  let stats: typeof names = []
  let count = pool.length
  for (let mask = 1; mask < 1 << names.length; mask++) {
    const required = names.filter((_, i) => mask & (1 << i))
    if (count === 1 && stats.length <= required.length) continue
    const found = pool.filter((d) =>
      required.every((stat) => d.subStats.some((s) => s.stat === stat)),
    ).length
    if (found > 0 && (found < count || (found === count && required.length < stats.length))) {
      count = found
      stats = required
    }
  }
  return { stats, count }
}
