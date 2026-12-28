import { useMemo } from 'react'

import {
  createMarkFilterLookup,
  markScanGridPosition,
  gameMarkGroups,
  type MarkDirection,
  type MarkRow,
  type MarkScope,
} from './warehouseGameMarkModel'

import type { checkMarkScan } from './warehouseMarkScan'

type Report = Awaited<ReturnType<typeof checkMarkScan>> | { state: 'unavailable' }
export function markSkipParts(rows: readonly MarkRow[], locale: string) {
  const counts = { marked: 0, protected: 0, reserve: 0, duplicate: 0, uncertain: 0, review: 0 }
  for (const { reason } of rows) if (reason) counts[reason]++
  const labels =
    locale === 'en'
      ? {
          marked: 'already marked',
          protected: 'protected',
          reserve: 'last copy',
          duplicate: 'identical panels',
          uncertain: 'unverified marks',
          review: 'needs review',
        }
      : {
          marked: '游戏已标',
          protected: '已受保护',
          reserve: '4–6 号位最后 1 件留底',
          duplicate: '同盘无法区分',
          uncertain: '标记未核实',
          review: '待复核',
        }
  return (Object.keys(counts) as Array<keyof typeof counts>)
    .filter((key) => counts[key] > 0)
    .map((key) => `${labels[key]} ${counts[key]}`)
}
export function useMarkReviewRows({
  discs,
  groups,
  direction,
  selected,
  report,
  isStaleLockedTab,
  locale,
}: {
  discs: MarkScope['discs']
  groups: ReturnType<typeof gameMarkGroups>
  direction: MarkDirection
  selected: ReadonlySet<string>
  report: Report | null
  isStaleLockedTab: boolean
  locale: string
}) {
  const lookup = useMemo(() => createMarkFilterLookup(discs), [discs])
  const rows = groups[direction]
  const eligible = useMemo(() => rows.filter((row) => !row.reason), [rows])
  const skipParts = useMemo(() => markSkipParts(rows, locale), [locale, rows])
  const chosen = useMemo(
    () => eligible.filter((row) => selected.has(row.disc.id)).map((row) => row.disc),
    [eligible, selected],
  )
  const blocked =
    report?.state === 'changed' ||
    report?.state === 'scanChanged' ||
    report?.state === 'unavailable'
  const matched =
    report?.state === 'checked' ? report.rows.filter((row) => row.sequence !== undefined).length : 0
  const kindByDiscId = useMemo(
    () => new Map(groups.keep.map((row) => [row.disc.id, row.kind])),
    [groups.keep],
  )
  const list = useMemo(() => {
    if (isStaleLockedTab) {
      return groups.staleLocked.map(({ disc }) => ({
        disc,
        reason: undefined,
        sequence: undefined,
        position: undefined,
        filter: lookup(disc),
      }))
    }
    if (blocked) return []
    const entries =
      report?.state === 'checked'
        ? report.rows
        : (report ? chosen : eligible.map((row) => row.disc)).map((disc) => ({
            disc,
            sequence: undefined,
            reason: undefined,
          }))
    return entries.map(({ disc, reason, sequence }) => ({
      disc,
      reason,
      sequence,
      position:
        sequence && report?.state === 'checked'
          ? markScanGridPosition(sequence, report.config)
          : undefined,
      filter: report && !reason ? lookup(disc) : null,
    }))
  }, [blocked, chosen, eligible, groups.staleLocked, isStaleLockedTab, lookup, report])
  const reviewable = report?.state === 'checked' ? matched : list.length
  return { rows, eligible, skipParts, chosen, blocked, matched, kindByDiscId, list, reviewable }
}
