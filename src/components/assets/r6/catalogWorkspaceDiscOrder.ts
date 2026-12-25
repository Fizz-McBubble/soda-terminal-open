import { publicDiscSetOrder } from '../../../application/publicDiscSetOrder'
import { publicStatOrder } from '../../../application/publicCandidateLabels'
import {
  compareDiscCatalogOrder,
  compareDiscGameOrder,
  compareDiscLevelOrder,
  quickReadGameOrder,
  splitQuickReadHistory,
  type DiscSortMode,
} from '../../../domain/discOrdering'
import type { DiscItem } from './types'

// The shared catalog already orders sets by their sourced release version/date.
const discSetOrder = new Map(publicDiscSetOrder.map((set, index) => [set, index]))
const discMainStatOrder = new Map(publicStatOrder.map((stat, index) => [stat, index]))

export function sortDiscs(
  discs: DiscItem[],
  discSortMode: Exclude<DiscSortMode, 'development'>,
): DiscItem[] {
  if (discSortMode === 'game') {
    const sample = discs.find((d) => d.rarity === 'S')
    const batch = sample?.importBatchId
    const capturedAt = sample?.importSource?.capturedAt
    const groups =
      batch && capturedAt && discs.some((d) => d.importBatchId !== batch)
        ? splitQuickReadHistory(discs, batch, capturedAt)
        : undefined
    const ordered = quickReadGameOrder(groups?.current ?? discs, (d) => ({
      ...d,
      setId: d.set.stableId,
      equipped: Boolean(d.equippedAgent),
    }))
    if (ordered) return groups ? ordered.concat(groups.retained) : ordered
  }
  return [...discs].sort((left, right) => {
    const leftKey = {
      id: left.stableId,
      setId: left.set.stableId,
      slot: left.slot,
      mainStat: left.mainStatKey ?? left.mainStat,
      level: left.level,
      importBatchId: left.importBatchId,
      importSource: left.importSource,
    }
    const rightKey = {
      id: right.stableId,
      setId: right.set.stableId,
      slot: right.slot,
      mainStat: right.mainStatKey ?? right.mainStat,
      level: right.level,
      importBatchId: right.importBatchId,
      importSource: right.importSource,
    }
    const context = { setOrder: discSetOrder, mainStatOrder: discMainStatOrder }
    return discSortMode === 'game'
      ? compareDiscGameOrder(leftKey, rightKey, context)
      : discSortMode === 'level'
        ? compareDiscLevelOrder(leftKey, rightKey, context)
        : compareDiscCatalogOrder(leftKey, rightKey, context)
  })
}
