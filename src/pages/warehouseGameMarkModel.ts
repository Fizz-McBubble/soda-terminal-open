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

export function gameMarkGroups({ discs, analyzed, actions, filters, marks }: MarkScope) {
  const byId = uniqueBy(discs, (d) => d.id)
  const byFacts = uniqueBy(discs, driveDiscFactIdentity)
  const before = uniqueBy(analyzed, (d) => d.id)
  const items = uniqueBy(actions, (item) => item.disc.id)
  // Keep three S pieces for a supported set/partition/main combination, independent
  // of the view. Known protections, observation and manual-review rows count first.
  const families = new Map<string, { count: number; supported: boolean; candidates: MarkRow[] }>()
  const result: Record<MarkDirection, MarkRow[]> = { keep: [], cleanup: [] }
  for (const item of actions) {
    const { action } = item
    const disc = byId.get(item.disc.id)
    if (!disc || disc.rarity !== 'S') continue
    const mark = marks ? (marks.get(disc.id) ?? 'unknown') : undefined
    const inUse = hasWarehouseProtection(item) || disc.favorite
    if (action === 'enhance') continue
    const familyKey = filterFamily(disc)
    const captured = before.get(disc.id)
    const final = item.finalRecommendation
    let reason: MarkRow['reason']
    if (inUse || final?.basis === 'explicit_protection' || final?.basis === 'recorded_use')
      reason = 'protected'
    else if (!byFacts.get(driveDiscFactIdentity(disc)) || !items.get(disc.id)) reason = 'duplicate'
    else if (
      !captured ||
      driveDiscFactIdentity(captured) !== driveDiscFactIdentity(disc) ||
      item.recommendationState !== 'current' ||
      final?.state !== 'current' ||
      final.action !== action ||
      final.basis !== 'absolute_quality' ||
      item.evidenceState !== 'complete' ||
      item.statuses.some((s) => s === 'stale' || s === 'needs_review') ||
      needsWarehouseDecisionRecheck(item) ||
      (action === 'keep'
        ? item.absoluteRetention?.disposition !== 'keep' ||
          item.absoluteRetention.sourceCoverage !== 'complete'
        : currentDiscAction(item, true).action !== 'cleanup')
    )
      reason = 'review'
    const row: MarkRow = { disc, reason }
    if (mark === 'locked' || mark === 'discarded') row.reason = 'marked'
    else if (mark === 'unknown' || mark === 'changed') row.reason = 'uncertain'
    if (action === 'cleanup' && !row.reason) {
      if (disc.slot === 5 && disc.mainStat.endsWith('_dmg')) row.reason = 'reserve'
      else {
        const family = families.get(familyKey) ?? { count: 0, supported: false, candidates: [] }
        family.candidates.push(row)
        families.set(familyKey, family)
      }
    }
    if (matchesWarehouseDiscFilters(item, { ...filters, action })) result[action].push(row)
  }
  for (const d of discs) {
    const family = families.get(filterFamily(d))
    if (!family || d.rarity !== 'S' || !byId.get(d.id)) continue
    // Discarded or conflicting observations cannot protect the last three copies.
    const mark = marks?.get(d.id)
    if (!marks || mark === 'clear' || mark === 'locked') family.count++
    const evidence = items.get(d.id)?.absoluteRetention
    if (
      !evidence ||
      evidence.reasonKind !== 'no_supported_use' ||
      evidence.leadingUses.some((u) => u.mainFit === 'valid')
    )
      family.supported = true
  }
  for (const { count, supported, candidates } of families.values()) {
    const reserve = supported ? Math.min(3, count) - (count - candidates.length) : 0
    if (reserve <= 0) continue
    const score = (row: MarkRow) => items.get(row.disc.id)?.absoluteRetention?.bestUseScore ?? -1
    // Only withhold additional items. No new cleanup recommendation can arise here.
    candidates.sort(
      (a, b) =>
        score(b) - score(a) || b.disc.level - a.disc.level || a.disc.id.localeCompare(b.disc.id),
    )
    for (const row of candidates.slice(0, reserve)) row.reason = 'reserve'
  }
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
