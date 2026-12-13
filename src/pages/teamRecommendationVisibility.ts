import type { TeamLoadoutOverviewFamily, TeamLoadoutOverviewItem } from './teamLoadoutOverviewTypes'
import { orderVisibleFamilies, rebuildVisibleFamily } from './teamVisibleFamilyPresentation'

export function hasRatedTeamStrength(item: TeamLoadoutOverviewItem) {
  return (
    item.teamRatingBand !== null &&
    item.teamRatingBand !== 'Experimental' &&
    item.confidence !== null &&
    item.confidence !== 'experimental'
  )
}

export function isHistoricalReferenceDirection(item: TeamLoadoutOverviewItem) {
  return (
    item.sourceConfirmed &&
    item.historicalReferenceOnly &&
    (!hasRatedTeamStrength(item) || item.inferredStrength)
  )
}

/** Scope exact trios before rebuilding a family: a rated sibling must not make
 * every historical or unreviewed alternative visible by default. */
export function visibleRecommendationFamilies(
  families: readonly TeamLoadoutOverviewFamily[],
  includeHistorical: boolean,
  includeExploratory = false,
) {
  return orderVisibleFamilies(
    selectRecommendationFamilies(families, includeHistorical, includeExploratory),
  )
}

// Counts only need membership. Ranking every family for a dropdown replays
// the same source comparisons as the visible list.
export function selectRecommendationFamilies(
  families: readonly TeamLoadoutOverviewFamily[],
  includeHistorical: boolean,
  includeExploratory = false,
) {
  return families.flatMap((family) => {
    const variants = family.variants.filter((item) => {
      if (item.mechanicValidity === 'invalid') return false
      if (item.defaultEligible === true) return true
      if (item.defaultEligible === false && !includeExploratory) return false
      return (
        (!item.authorComparisonMembership?.explicitSelectionOnly ||
          item.authorComparisonMembership.independentDefaultAdmission ||
          includeExploratory) &&
        (!item.hasPreparedBenchmark32 || includeExploratory) &&
        (!item.fallbackOnly ||
          (hasRatedTeamStrength(item) && !item.inferredStrength) ||
          includeHistorical ||
          includeExploratory) &&
        ((includeExploratory && item.hasPreparedBenchmark32 === true) ||
          (includeExploratory &&
            item.authorComparisonMembership?.explicitSelectionOnly === true &&
            item.authorComparisonMembership.observationRole === 'author_comparison_setup' &&
            item.authorComparisonMembership.sourceVersion === '3.2') ||
          (item.authorComparisonMembership?.independentDefaultAdmission === true &&
            item.teamSystemRanking?.genericOrder?.status === 'recommended') ||
          (hasRatedTeamStrength(item) &&
            (!item.inferredStrength || item.sourceConfirmed || includeExploratory)) ||
          (item.sourceConfirmed &&
            (!item.historicalReferenceOnly || includeHistorical || includeExploratory)))
      )
    })
    if (!variants.length) return []
    return variants.length === family.variants.length
      ? [family]
      : [rebuildVisibleFamily(family, variants)]
  })
}

/** Historical source directions remain selectable, but need an explicit player action. */
export function referenceRecommendationFamilies(families: readonly TeamLoadoutOverviewFamily[]) {
  const visible = families.flatMap((family) => {
    const variants = family.variants.filter(
      (item) =>
        item.mechanicValidity !== 'invalid' &&
        item.defaultEligible !== true &&
        !item.authorComparisonMembership?.explicitSelectionOnly &&
        !item.hasPreparedBenchmark32 &&
        isHistoricalReferenceDirection(item),
    )
    if (!variants.length) return []
    return variants.length === family.variants.length
      ? [family]
      : [rebuildVisibleFamily(family, variants)]
  })
  return orderVisibleFamilies(visible)
}
