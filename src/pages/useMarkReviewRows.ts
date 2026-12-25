import { useMemo } from 'react'

import {
  createMarkFilterLookup,
  markScanGridPosition,
  gameMarkGroups,
  type MarkDirection,
  type MarkScope,
} from './warehouseGameMarkModel'

import type { checkMarkScan } from './warehouseMarkScan'

type Report = Awaited<ReturnType<typeof checkMarkScan>> | { state: 'unavailable' }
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
  const skipBreakdown = useMemo(() => {
    let marked = 0
    let protectedCount = 0
    let reserve = 0
    let other = 0
    for (const row of rows) {
      if (!row.reason) continue
      if (row.reason === 'marked') marked++
      else if (row.reason === 'protected') protectedCount++
      else if (row.reason === 'reserve') reserve++
      else other++
    }
    return { marked, protectedCount, reserve, other }
  }, [rows])
  const skipParts = useMemo(() => {
    const isEn = locale === 'en'
    const parts: string[] = []
    if (skipBreakdown.marked > 0)
      parts.push(
        isEn ? `already marked ${skipBreakdown.marked}` : `游戏已标 ${skipBreakdown.marked}`,
      )
    if (skipBreakdown.protectedCount > 0)
      parts.push(
        isEn
          ? `protected ${skipBreakdown.protectedCount}`
          : `已受保护 ${skipBreakdown.protectedCount}`,
      )
    if (skipBreakdown.reserve > 0)
      parts.push(
        isEn
          ? `last-copy fallback ${skipBreakdown.reserve}`
          : `4–6 号位最后 1 件留底 ${skipBreakdown.reserve}`,
      )
    if (skipBreakdown.other > 0)
      parts.push(
        isEn
          ? `duplicate / needs review ${skipBreakdown.other}`
          : `同盘/待复核 ${skipBreakdown.other}`,
      )
    return parts
  }, [locale, skipBreakdown])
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
