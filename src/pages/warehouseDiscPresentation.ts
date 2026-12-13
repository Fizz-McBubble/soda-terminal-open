import {
  warehouseActionLabels,
  type WarehouseActionItem,
  type WarehouseActionKind,
  type WarehouseActionStatus,
} from '../application/warehouseActionContract'
import type { DriveDisc } from '../domain/schemas'
import { getAppLocale, translate } from '../i18n'
import { statLabel } from './warehouseFactLabels'
import { formatRecordedDiscStatValue } from './discStatPresentation'
import type { DiscSortMode } from '../domain/discOrdering'

export type FilterState = {
  action: 'all' | WarehouseActionKind
  cleanupGroup?: import('./warehouseCleanupReview').CleanupGroup
  setId: string
  slot: string
  mainStat: string
  fit: string
  level: string
  referenced: 'all' | 'yes' | 'no'
  sort: DiscSortMode | 'cleanup'
}

export const initialFilters: FilterState = {
  action: 'all',
  setId: '',
  slot: '',
  mainStat: '',
  fit: '',
  level: '',
  referenced: 'all',
  sort: 'game',
}
export const actionKinds: WarehouseActionKind[] = ['keep', 'enhance', 'cleanup']
export const statusLabels: Partial<Record<WarehouseActionStatus, string>> = {
  currently_equipped: '已使用',
  active_plan_reference: '当前方案',
  saved_plan_reference: '方案使用中',
  selected_portfolio_reference: '队伍使用中',
  better_alternative: '有替代盘',
  needs_review: '待确认',
  stale: '旧结果',
}

const statusLabelsEn: Partial<Record<WarehouseActionStatus, string>> = {
  currently_equipped: 'Equipped',
  active_plan_reference: 'Active Plan',
  saved_plan_reference: 'In Saved Plan',
  selected_portfolio_reference: 'In Squad',
  better_alternative: 'Better Alternative',
  needs_review: 'Needs Review',
  stale: 'Stale',
}

export function substatLine(disc: DriveDisc) {
  return substatLines(disc).join(' · ')
}
export function substatLines(disc: DriveDisc) {
  return disc.subStats.map(
    (item) => `${statLabel(item.stat)} ${formatRecordedDiscStatValue(item.stat, item.value)}`,
  )
}
export function hasStatus(item: WarehouseActionItem, status: WarehouseActionStatus) {
  return item.statuses.includes(status)
}
export function matchesBoolean(value: 'all' | 'yes' | 'no', actual: boolean) {
  return value === 'all' || actual === (value === 'yes')
}
export function statusText(item: WarehouseActionItem) {
  const labels = getAppLocale() === 'en' ? statusLabelsEn : statusLabels
  return item.statuses
    .filter((status) =>
      [
        'currently_equipped',
        'active_plan_reference',
        'saved_plan_reference',
        'selected_portfolio_reference',
      ].includes(status),
    )
    .map((status) => labels[status])
    .filter((label): label is string => Boolean(label))
}
export function warehouseActionStrengthLabel(item: WarehouseActionItem) {
  const locale = getAppLocale()
  if (locale === 'zh-CN') return warehouseActionLabels[item.action]
  const key = {
    keep: 'warehouse.action.keep',
    enhance: 'warehouse.action.enhance',
    cleanup: 'warehouse.action.cleanup',
  }[item.action] as
    | 'warehouse.action.keep'
    | 'warehouse.action.enhance'
    | 'warehouse.action.cleanup'
  return translate(key, undefined, locale)
}
