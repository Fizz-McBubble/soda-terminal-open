import { driveDiscFactIdentity } from '../db/discReplacementFacts'
import type { DriveDisc } from '../domain/schemas'
import type { WarehouseActionItem } from '../application/warehouseActionContract'
import { hasMismatchedRecommendationWitness } from './warehouseActionGuidanceModel'

export const cleanupOrder = ['first', 'growth', 'flex', 'invested', 'last', 'similar'] as const
export type CleanupGroup = (typeof cleanupOrder)[number]
export type WarehouseReviewItem = WarehouseActionItem & {
  cleanupGroup?: CleanupGroup
  cleanupFamily?: { total: number; remaining: number }
  cleanupPair?: 'crit' | 'anomaly'
  cleanupPairHits?: number
  unrevealedFourth?: boolean
}
export const cleanupGroupLabel = {
  first: 'warehouse.review.first',
  invested: 'warehouse.review.invested',
  flex: 'warehouse.review.flex',
  last: 'warehouse.review.last',
  similar: 'warehouse.review.similar',
  growth: 'warehouse.review.growth',
} as const
// A low ceiling on the currently recommended build says nothing about a
// different damage archetype. Main stats can complete a pair, too. A maxed
// piece with zero hits on the pair needn't slow the normal low-ceiling queue.
function versatilePair(disc: DriveDisc | undefined, unassigned: boolean) {
  if (!disc) return
  const pair = (kind: 'crit' | 'anomaly', a: string, b: string) => {
    const left = disc.subStats.find((line) => line.stat === a)
    const right = disc.subStats.find((line) => line.stat === b)
    if ((!left && disc.mainStat !== a) || (!right && disc.mainStat !== b)) return
    // Main stats and opening lines can form the pair but never count as upgrades.
    const hits = (left?.upgrades ?? 0) + (right?.upgrades ?? 0)
    if (disc.level < 15 || hits > 0 || (unassigned && left && right)) return { kind, hits }
  }
  const crit = pair('crit', 'crit_rate', 'crit_dmg')
  const anomaly = pair('anomaly', 'atk_percent', 'anomaly_proficiency')
  return anomaly && (!crit || anomaly.hits > crit.hits) ? anomaly : crit
}
export const filterFamily = (disc: WarehouseActionItem['disc']) =>
  [disc.setId, disc.slot, disc.mainStat].join('|')

export function hasWarehouseProtection(item: WarehouseActionItem) {
  const safety = item.cleanupAssessment
  return Boolean(
    item.usageAgentIds.length ||
    item.affectedPlans.length ||
    item.affectedTeams.length ||
    item.statuses.some(
      (s) =>
        s === 'currently_equipped' ||
        s === 'favorite' ||
        s === 'active_plan_reference' ||
        s === 'saved_plan_reference' ||
        s === 'selected_portfolio_reference',
    ) ||
    safety?.favorite ||
    safety?.equipped ||
    safety?.referenced ||
    safety?.portfolioReferenced ||
    safety?.savedPlanReferenced ||
    safety?.activePlanReferenced,
  )
}

// Extra scrutiny for finished pieces, not a second quality threshold.
function investedOffense(disc: DriveDisc | undefined) {
  if (disc?.level !== 15) return false
  const crit = (stat: string) => stat === 'crit_rate' || stat === 'crit_dmg'
  const concentrated = disc.subStats.some(
    ({ stat, upgrades }) =>
      upgrades >= 2 && (crit(stat) || stat === 'atk_percent' || stat === 'anomaly_proficiency'),
  )
  const damageMain =
    disc.slot === 5 &&
    disc.mainStat.endsWith('_dmg') &&
    disc.subStats.some((line) => line.stat === 'atk_percent') &&
    disc.subStats.some((line) => crit(line.stat) && line.upgrades > 0)
  return concentrated || damageMain
}

// Only withdraw a recommendation contradicted by the current account. A positive verdict
// still comes from the retention kernel, never from a filter or another candidate.
export function currentDiscAction(
  item: WarehouseActionItem,
  unchanged: boolean,
): WarehouseActionItem {
  if (item.action !== 'cleanup') return item
  const safety = item.cleanupAssessment
  if (hasWarehouseProtection(item))
    return {
      ...item,
      action: 'keep',
      recommendationState: 'current',
      retentionBasis: 'in_use',
      finalRecommendation: { action: 'keep', state: 'current', basis: 'explicit_protection' },
      nextStep: { kind: 'keep', targetLevel: null, detail: '这张盘已被装备或方案使用。' },
    }
  if (
    unchanged &&
    !item.savedSetUses?.length &&
    safety?.complete &&
    safety.cleanupEvidenceComplete &&
    safety.deleteAfterFeasible &&
    safety.adoptedSetIdentity &&
    safety.protectedDemandCoverageComplete &&
    safety.protectedDemandReferencesResolved &&
    item.finalRecommendation?.action === 'cleanup' &&
    item.finalRecommendation.state === 'current' &&
    item.recommendationState === 'current' &&
    item.evidenceState === 'complete' &&
    item.absoluteRetention?.disposition === 'cleanup_candidate' &&
    item.absoluteRetention.sourceCoverage === 'complete' &&
    !hasMismatchedRecommendationWitness(item)
  )
    return item
  return {
    ...item,
    action: 'enhance',
    recommendationState: 'needs_review',
    evidenceState: 'needs_review',
    statuses: [...new Set([...item.statuses, 'needs_review' as const])],
    finalRecommendation: { action: 'enhance', state: 'needs_review', basis: 'evidence_review' },
    nextStep: {
      kind: 'check_condition',
      targetLevel: null,
      detail: '先核对盘的套装身份与当前分析依据。',
    },
  }
}

// Count survivors against the entire inventory BEFORE applying any filter. Never use
// another cleanup candidate as a reason to call a flexible main stat replaceable.
export function groupCleanupReviews(
  actions: WarehouseActionItem[],
  liveById?: ReadonlyMap<string, DriveDisc>,
): WarehouseReviewItem[] {
  const families = new Map<string, { total: number; remaining: number }>()
  const retainedFacts = new Set<string>()
  for (const item of actions) {
    const key = filterFamily(item.disc)
    const family = families.get(key) ?? { total: 0, remaining: 0 }
    family.total++
    if (item.action !== 'cleanup') {
      family.remaining++
      const live = liveById?.get(item.disc.id)
      if (live) retainedFacts.add(driveDiscFactIdentity(live))
    }
    families.set(key, family)
  }
  return actions.map((item) => {
    if (item.action !== 'cleanup') return item
    const reason = item.absoluteRetention?.reasonKind
    const live = liveById?.get(item.disc.id)
    const family = families.get(filterFamily(item.disc))!
    const similar = live && family.remaining > 0 && retainedFacts.has(driveDiscFactIdentity(live))
    const last = item.disc.slot >= 4 && !family.remaining
    const pair = versatilePair(live, reason === 'no_supported_use')
    const growth = reason !== 'no_supported_use' && reason !== 'proven_low_ceiling'
    return {
      ...item,
      cleanupGroup: similar
        ? 'similar'
        : last
          ? 'last'
          : pair
            ? 'flex'
            : investedOffense(live)
              ? 'invested'
              : growth
                ? 'growth'
                : 'first',
      cleanupFamily: family,
      cleanupPair: pair?.kind,
      cleanupPairHits: pair?.hits,
      unrevealedFourth: live?.level === 0 && live.subStats.length === 3,
    }
  })
}
