import {
  compareDiscCatalogOrder,
  compareDiscGameOrder,
  compareDiscLevelOrder,
  quickReadDisplayOrder,
} from '../domain/discOrdering'
import { useEffect, useMemo, useRef, useState, useLayoutEffect, type KeyboardEvent } from 'react'
import type { RosterAgent } from '../assault/types'
import type { DriveDisc } from '../domain/schemas'
import { useRevealLinkedDisc } from './useWarehouseRowHeight'
import { matchesDiscFacts } from './warehouseDiscFilters'
import type { FilterState } from './warehouseDiscPresentation'
import { substatLines } from './warehouseDiscPresentation'
import { readableSetName, statLabel } from './warehouseFactLabels'
import { warehouseActionWindowSize } from './warehouseActionListConfig'
import { defaultWarehouseActionListOrder } from './warehouseActionListJoin'
import type { AccountPlanningDraft } from '../accounts/types'
import { resolvePlanningDiscReferences } from '../accounts/planningDiscReferences'
import { warehousePlanReferences } from '../application/warehousePlanReferences'
import { WarehouseSavedUsagePopover } from './WarehouseActionDrawerDetails'
import { savedUsageReferences } from './WarehouseActionDrawerDetails.helpers'
import { useI18n } from '../i18n'
import { WarehouseDiscListHeader, type WarehouseDiscFilterResult } from './WarehouseDiscListHeader'

/** Account facts only. No action item or provisional retention decision is created. */
export function WarehousePendingDiscList({
  listRef,
  discs,
  agents,
  filters,
  filterResult,
  selectedId,
  drafts,
  activePlanIds,
  incomingId,
  selectDisc,
  rowHeight: rowHeightProp,
  onFocusDisc,
  initialScrollTop = 0,
  onScrollTop,
}: {
  listRef: (element: HTMLElement | null) => void
  discs: DriveDisc[]
  agents?: readonly Pick<RosterAgent, 'equippedDiscIds'>[]
  filters: FilterState
  filterResult?: WarehouseDiscFilterResult
  selectedId: string | null
  drafts?: readonly AccountPlanningDraft[]
  activePlanIds?: readonly string[]
  incomingId: string | null
  selectDisc: (id: string) => void
  rowHeight?: number
  onFocusDisc?: (id: string) => void
  initialScrollTop?: number
  onScrollTop?: (value: number) => void
}) {
  const { t } = useI18n()
  const hasDiscs = discs.length > 0
  useEffect(() => {
    if (hasDiscs) void import('./WarehouseActionDrawer').catch(() => undefined)
  }, [hasDiscs])
  const [scrollTop, setScrollTop] = useState(initialScrollTop)
  const initialPosition = useRef(initialScrollTop)
  const [activeIndex, setActiveIndex] = useState(0)
  const body = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (body.current) body.current.scrollTop = initialPosition.current
  }, [])
  const rememberPosition = (value: number) => {
    setScrollTop(value)
    onScrollTop?.(value)
  }
  const pendingFocus = useRef<number | null>(null)
  const rows = useMemo(() => {
    const visible = discs.filter((disc) => matchesDiscFacts(disc, filters))
    if (filters.sort === 'game' && agents) {
      const equipped = new Set(agents.flatMap((a) => a.equippedDiscIds ?? []))
      const ordered = quickReadDisplayOrder(visible, (d) => ({
        ...d,
        equipped: equipped.has(d.id),
      }))
      if (ordered) return ordered
    }
    return visible.sort((a, b) =>
      filters.sort === 'level'
        ? compareDiscLevelOrder(a, b, defaultWarehouseActionListOrder)
        : filters.sort === 'catalog'
          ? compareDiscCatalogOrder(a, b, defaultWarehouseActionListOrder)
          : compareDiscGameOrder(a, b, defaultWarehouseActionListOrder),
    )
  }, [agents, discs, filters])
  const rowHeight = rowHeightProp ?? 72
  const first = Math.max(
    0,
    Math.min(
      Math.floor(scrollTop / rowHeight) - 4,
      Math.max(0, rows.length - warehouseActionWindowSize),
    ),
  )
  const windowed = rows.slice(first, first + warehouseActionWindowSize)
  const selectedIndex = rows.findIndex((disc) => disc.id === selectedId)
  const selected = rows[selectedIndex] ?? rows[0]
  useRevealLinkedDisc(
    body,
    incomingId,
    selectedId === incomingId ? selectedIndex : -1,
    rowHeight,
    rememberPosition,
  )
  const savedUses =
    selected && drafts?.length
      ? savedUsageReferences(
          warehousePlanReferences(
            drafts.filter((draft) =>
              resolvePlanningDiscReferences(draft).referenceIds.includes(selected.id),
            ),
            activePlanIds ?? [],
          ),
          [],
        )
      : []
  const tabStop =
    activeIndex >= first && activeIndex < first + windowed.length ? activeIndex : first
  useLayoutEffect(() => {
    const target = pendingFocus.current
    if (target === null) return
    const row = body.current?.querySelector<HTMLButtonElement>(`[data-row-index="${target}"]`)
    if (row) {
      row.focus({ preventScroll: true })
      pendingFocus.current = null
    }
  }, [first, activeIndex])
  function keyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const target =
      event.key === 'ArrowDown'
        ? index + 1
        : event.key === 'ArrowUp'
          ? index - 1
          : event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? rows.length - 1
              : null
    if (target === null) return
    event.preventDefault()
    const next = Math.max(0, Math.min(target, rows.length - 1))
    pendingFocus.current = next
    setActiveIndex(next)
    if (body.current) {
      const top = next * rowHeight
      if (
        top < body.current.scrollTop ||
        top + rowHeight > body.current.scrollTop + body.current.clientHeight
      ) {
        body.current.scrollTop = top
        rememberPosition(top)
      }
    }
  }
  return (
    <div className="warehouse-action-workspace warehouse-pending-workspace">
      <section
        ref={listRef}
        className="warehouse-action-list warehouse-pending-list"
        aria-label={t('warehouse.pending.listAria')}
      >
        <WarehouseDiscListHeader
          pending
          count={rows.length}
          filterResult={filterResult}
          selectedId={selected?.id}
        />
        <div
          className="warehouse-action-list__body"
          ref={body}
          onScroll={(event) => rememberPosition(event.currentTarget.scrollTop)}
        >
          {rows.length ? (
            <div
              className="warehouse-action-list__spacer"
              style={{ height: rows.length * rowHeight }}
            >
              <div
                className="warehouse-action-list__window"
                style={{ transform: `translateY(${first * rowHeight}px)` }}
              >
                {windowed.map((disc, offset) => (
                  <button
                    className={`warehouse-pending-row${selected?.id === disc.id ? ' is-selected' : ''}`}
                    key={disc.id}
                    data-row-index={first + offset}
                    tabIndex={tabStop === first + offset ? 0 : -1}
                    type="button"
                    aria-pressed={selected?.id === disc.id}
                    aria-label={t('warehouse.pending.rowAria', {
                      index: first + offset + 1,
                      total: rows.length,
                      set: readableSetName(disc.setId),
                      slot: disc.slot,
                    })}
                    onFocus={() => {
                      setActiveIndex(first + offset)
                      onFocusDisc?.(disc.id)
                    }}
                    onKeyDown={(event) => keyDown(event, first + offset)}
                    onClick={() => selectDisc(disc.id)}
                  >
                    <span>
                      <strong>{readableSetName(disc.setId)}</strong>
                      <small>
                        {t('warehouse.list.slotAndLevel', { slot: disc.slot, level: disc.level })}
                      </small>
                    </span>
                    <span>
                      <strong>{statLabel(disc.mainStat)}</strong>
                      <small>{substatLines(disc).join(' · ')}</small>
                    </span>
                    <em>{t('warehouse.action.pending')}</em>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="warehouse-action-list__empty">{t('warehouse.list.emptyFiltered')}</div>
          )}
        </div>
      </section>
      <aside className="warehouse-action-drawer warehouse-pending-detail">
        {selected ? (
          <>
            <h2 id="warehouse-action-drawer-title" tabIndex={-1}>
              {t('warehouse.pending.drawerTitle', {
                set: readableSetName(selected.setId),
                slot: selected.slot,
              })}
            </h2>
            <p>
              {t('warehouse.pending.drawerMeta', {
                level: selected.level,
                stat: statLabel(selected.mainStat),
              })}
            </p>
            <ul>
              {substatLines(selected).map((line, index) => (
                <li key={index}>{line}</li>
              ))}
            </ul>
            <WarehouseSavedUsagePopover references={savedUses} />
            <p>{t('warehouse.pending.drawerNote')}</p>
          </>
        ) : (
          <p>{t('warehouse.pending.empty')}</p>
        )}
      </aside>
    </div>
  )
}
