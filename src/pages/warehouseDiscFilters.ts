import type { WarehouseReviewItem } from './warehouseCleanupReview'
import {
  hasStatus,
  initialFilters,
  matchesBoolean,
  type FilterState,
} from './warehouseDiscPresentation'

export function hasWarehouseDiscFilters(filters: FilterState, hasAnalysis: boolean) {
  return Boolean(
    filters.setId ||
    filters.slot ||
    filters.mainStat ||
    filters.level ||
    (hasAnalysis && (filters.action !== 'all' || filters.fit || filters.referenced !== 'all')),
  )
}

export function warehouseSortForAction(sort: FilterState['sort'], action: FilterState['action']) {
  if (action === 'cleanup') return 'cleanup'
  if (sort === 'cleanup' || (sort === 'development' && action !== 'enhance')) return 'game'
  return sort
}

export function clearWarehouseDiscFilters(filters: FilterState): FilterState {
  return { ...initialFilters, sort: warehouseSortForAction(filters.sort, 'all') }
}

/** These four filters work on account records even while analysis is pending. */
export function matchesDiscFacts(disc: WarehouseReviewItem['disc'], filters: FilterState) {
  if (filters.setId && disc.setId !== filters.setId) return false
  if (filters.slot && String(disc.slot) !== filters.slot) return false
  if (filters.mainStat && disc.mainStat !== filters.mainStat) return false
  if (filters.level && String(disc.level) !== filters.level) return false
  return true
}

/** Filters the current projection only; never derives a new retention decision. */
export function matchesWarehouseDiscFilters(item: WarehouseReviewItem, filters: FilterState) {
  if (filters.action !== 'all' && item.action !== filters.action) return false
  if (
    filters.action === 'cleanup' &&
    filters.cleanupGroup &&
    item.cleanupGroup !== filters.cleanupGroup
  )
    return false
  if (!matchesDiscFacts(item.disc, filters)) return false
  if (filters.fit && !item.compatibleAgentIds.includes(filters.fit)) return false
  if (
    !matchesBoolean(
      filters.referenced,
      hasStatus(item, 'active_plan_reference') ||
        hasStatus(item, 'saved_plan_reference') ||
        hasStatus(item, 'selected_portfolio_reference'),
    )
  )
    return false
  return true
}
