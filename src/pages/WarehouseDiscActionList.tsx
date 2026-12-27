import { cleanupGroupLabel } from './warehouseCleanupReview'
import { useLayoutEffect, useRef, useState, type KeyboardEvent, type RefObject } from 'react'
import { Archive } from 'lucide-react'
import { VisualEntityImage } from '../components/VisualEntityImage'
import type { WarehouseActionItem } from '../application/warehouseActionContract'
import type { DriveDisc } from '../domain/schemas'
import { warehouseDevelopmentAction } from '../application/warehouseDevelopmentPresentation'
import { useI18n } from '../i18n'
import { readablePhysicalDiscLabel, readableSetName, statLabel } from './warehouseFactLabels'
import { projectWarehouseActionListJoin } from './warehouseActionListJoin'
import { WarehouseUsedAgents } from './WarehouseUsedAgents'
import { substatLines, warehouseActionStrengthLabel } from './warehouseDiscPresentation'

export function WarehouseDiscActionList({
  listRef,
  actionList,
  listBodyRef,
  setScrollTop,
  rowHeight,
  firstVisible,
  windowed,
  selectedItem,
  discs,
  selectDisc,
  selectionNotice,
  initialFocusDiscId,
  onInitialFocusConsumed,
}: {
  listRef: (element: HTMLElement | null) => void
  actionList: ReturnType<typeof projectWarehouseActionListJoin>
  listBodyRef: RefObject<HTMLDivElement | null>
  setScrollTop: (value: number) => void
  rowHeight: number
  firstVisible: number
  windowed: ReturnType<typeof projectWarehouseActionListJoin>['rows']
  selectedItem: WarehouseActionItem | null
  discs: readonly DriveDisc[]
  selectDisc: (id: string) => void
  selectionNotice?: string
  initialFocusDiscId?: string | null
  onInitialFocusConsumed?: () => void
}) {
  const { t } = useI18n()
  const [activeIndex, setActiveIndex] = useState(() => {
    if (initialFocusDiscId) {
      const idx = actionList.rows.findIndex((r) => r.disc.id === initialFocusDiscId)
      if (idx >= 0) return idx
    }
    return 0
  })
  const pendingFocusIndex = useRef<number | null>(null)
  const initialFocusAttempted = useRef(false)
  const selectedInWindow = windowed.findIndex((row) => row.disc.id === selectedItem?.disc.id)
  const firstRenderedIndex = firstVisible
  const lastRenderedIndex = firstVisible + windowed.length - 1
  const tabStopIndex =
    activeIndex >= firstRenderedIndex && activeIndex <= lastRenderedIndex
      ? activeIndex
      : firstRenderedIndex

  useLayoutEffect(() => {
    if (initialFocusDiscId && !initialFocusAttempted.current) {
      initialFocusAttempted.current = true
      onInitialFocusConsumed?.()
      const targetIndex = actionList.rows.findIndex((r) => r.disc.id === initialFocusDiscId)
      if (targetIndex >= 0) {
        const active = document.activeElement
        const focusWasLost =
          !active ||
          active === document.body ||
          active === document.documentElement ||
          !active.isConnected
        if (focusWasLost) {
          const row = listBodyRef.current?.querySelector<HTMLButtonElement>(
            `.warehouse-action-row[data-row-index="${targetIndex}"]`,
          )
          if (row) {
            row.focus({ preventScroll: true })
            return
          }
          // The pending list may have focused a disc beyond the first ready
          // window. Render that entity before handing off its keyboard focus.
          const list = listBodyRef.current
          if (list) {
            pendingFocusIndex.current = targetIndex
            list.scrollTop = targetIndex * rowHeight
            setScrollTop(list.scrollTop)
          }
        }
      }
    }
    const index = pendingFocusIndex.current
    if (index === null) return
    const row = listBodyRef.current?.querySelector<HTMLButtonElement>(
      `.warehouse-action-row[data-row-index="${index}"]`,
    )
    if (!row) return
    row.focus({ preventScroll: true })
    pendingFocusIndex.current = null
  }, [
    activeIndex,
    firstVisible,
    listBodyRef,
    windowed,
    initialFocusDiscId,
    onInitialFocusConsumed,
    actionList.rows,
    rowHeight,
    setScrollTop,
  ])

  function moveKeyboardFocus(index: number) {
    const bounded = Math.max(0, Math.min(index, actionList.rows.length - 1))
    if (bounded === activeIndex && pendingFocusIndex.current === null) return
    pendingFocusIndex.current = bounded
    setActiveIndex(bounded)
    const list = listBodyRef.current
    if (!list) return
    const rowTop = bounded * rowHeight
    const rowBottom = rowTop + rowHeight
    if (rowTop < list.scrollTop || rowBottom > list.scrollTop + list.clientHeight) {
      const nextScrollTop = rowTop < list.scrollTop ? rowTop : rowBottom - list.clientHeight
      list.scrollTop = nextScrollTop
      setScrollTop(nextScrollTop)
    }
  }

  function onRowKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const destination =
      event.key === 'ArrowDown'
        ? index + 1
        : event.key === 'ArrowUp'
          ? index - 1
          : event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? actionList.rows.length - 1
              : null
    if (destination === null) return
    event.preventDefault()
    moveKeyboardFocus(destination)
  }

  return (
    <section
      ref={listRef}
      className="warehouse-action-list"
      aria-label={t('warehouse.list.aria')}
      aria-describedby="warehouse-action-list-keyboard-help"
    >
      <p className="visually-hidden" id="warehouse-action-list-keyboard-help">
        {t('warehouse.list.keyboardHelp')}
      </p>
      <div className="warehouse-action-list__header">
        <span className="warehouse-action-list__result">
          <span>{t('warehouse.list.countHeading', { count: actionList.rows.length })}</span>
        </span>
        <span>{t('warehouse.list.colStats')}</span>
        <span>{t('warehouse.list.colUsage')}</span>
        <span>{t('warehouse.list.colAdvice')}</span>
      </div>
      {selectionNotice ? (
        <p className="warehouse-action-list__selection-notice" role="status">
          {selectionNotice}
        </p>
      ) : null}
      {actionList.missingRecords.length ? (
        <section className="warehouse-action-list__missing-records" role="status">
          <strong>
            {t('warehouse.list.missingTitle', { count: actionList.missingRecords.length })}
          </strong>
          <p>{t('warehouse.list.missingBody')}</p>
        </section>
      ) : null}
      <div
        className="warehouse-action-list__body"
        ref={listBodyRef}
        onScroll={(event) => setScrollTop(event.currentTarget.scrollTop)}
      >
        {actionList.rows.length ? (
          <div
            className="warehouse-action-list__spacer"
            style={{ height: actionList.rows.length * rowHeight }}
          >
            {selectedInWindow >= 0 && (
              <span
                className="warehouse-selection-track"
                aria-hidden="true"
                style={{ transform: `translateY(${(firstVisible + selectedInWindow) * 100}%)` }}
              />
            )}
            <div
              className="warehouse-action-list__window"
              style={{ transform: `translateY(${firstVisible * rowHeight}px)` }}
            >
              {windowed.map(({ item, disc }, windowIndex) => {
                const rowIndex = firstVisible + windowIndex
                const stale = item.recommendationState === 'stale'
                const referenced =
                  item.affectedPlans.length > 0 ||
                  item.statuses.some((status) =>
                    [
                      'active_plan_reference',
                      'saved_plan_reference',
                      'selected_portfolio_reference',
                    ].includes(status),
                  )
                const categoryLabel = warehouseActionStrengthLabel(item)
                const actionSummary =
                  item.action === 'cleanup' && item.cleanupGroup
                    ? t(cleanupGroupLabel[item.cleanupGroup])
                    : item.action === 'enhance' && item.developmentAdvice
                      ? warehouseDevelopmentAction(item.developmentAdvice)
                      : null
                return (
                  <button
                    key={item.disc.id}
                    data-row-index={rowIndex}
                    className={`warehouse-action-row warehouse-action-row--${item.action}${stale ? ' is-stale' : ''}${selectedItem?.disc.id === item.disc.id ? ' is-selected' : ''}`}
                    type="button"
                    tabIndex={rowIndex === tabStopIndex ? 0 : -1}
                    aria-pressed={selectedItem?.disc.id === item.disc.id}
                    aria-label={t('warehouse.list.rowAria', {
                      index: rowIndex + 1,
                      total: actionList.rows.length,
                      label: readablePhysicalDiscLabel(disc, discs),
                      status: stale
                        ? t('warehouse.list.rowStaleAria')
                        : [categoryLabel, actionSummary].filter(Boolean).join(' · '),
                    })}
                    aria-describedby={
                      rowIndex === tabStopIndex ? 'warehouse-action-list-keyboard-help' : undefined
                    }
                    onFocus={() => setActiveIndex(rowIndex)}
                    onKeyDown={(event) => onRowKeyDown(event, rowIndex)}
                    onClick={() => {
                      setActiveIndex(rowIndex)
                      selectDisc(item.disc.id)
                    }}
                  >
                    <span className="warehouse-action-row__identity">
                      <VisualEntityImage
                        className="warehouse-action-row__image"
                        entityId={disc.setId}
                        entityType="drive_disc_set"
                        name={readableSetName(disc.setId)}
                        slotId="drive-disc-set.icon"
                        consumer="warehouse.action-list"
                      />
                      <span>
                        <strong>{readableSetName(disc.setId)}</strong>
                        <small>
                          {t('warehouse.list.slotAndLevel', {
                            slot: disc.slot,
                            level: disc.level,
                          })}
                        </small>
                      </span>
                    </span>
                    <span className="warehouse-action-row__stats">
                      <strong>{statLabel(disc.mainStat)}</strong>
                      <span className="warehouse-action-row__substats">
                        {substatLines(disc).map((line, index) => (
                          <small key={index}>{line}</small>
                        ))}
                      </span>
                    </span>
                    <span className="warehouse-action-row__relations">
                      <WarehouseUsedAgents agentIds={item.usageAgentIds} maxVisible={2} />
                      {!item.usageAgentIds.length ? (
                        <small>
                          {referenced
                            ? t('warehouse.list.planReferenced')
                            : t('warehouse.list.unrecordedUsage')}
                        </small>
                      ) : null}
                    </span>
                    <span className="warehouse-action-row__advice">
                      <em
                        className={`warehouse-action-badge warehouse-action-badge--${item.action}`}
                      >
                        {stale ? t('warehouse.list.staleBadge') : categoryLabel}
                      </em>
                      {actionSummary && !stale ? (
                        <small title={actionSummary}>{actionSummary}</small>
                      ) : null}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        ) : (
          <div className="warehouse-action-list__empty">
            <Archive size={26} />
            <p>{t('warehouse.list.emptyFiltered')}</p>
          </div>
        )}
      </div>
    </section>
  )
}
