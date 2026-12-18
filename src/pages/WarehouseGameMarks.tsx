import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { ListChecks, LockKeyhole, LockOpen, Trash2, X } from 'lucide-react'
import { useI18n } from '../i18n'
import { VisualEntityImage } from '../components/VisualEntityImage'
import { readableSetName, statLabel } from './warehouseFactLabels'
import { displayDiscMainValue } from './publicDiscFacts'
import { formatRecordedDiscStatValue } from './discStatPresentation'
import {
  createMarkFilterLookup,
  markScanGridPosition,
  gameMarkGroups,
  type MarkDirection,
  type MarkScope,
} from './warehouseGameMarkModel'
import { quickConfig } from './warehouseMarkOrder'
import type { checkMarkScan } from './warehouseMarkScan'
import { WarehouseMarkConfirmation } from './WarehouseMarkConfirmation'
import type { MarkSelection } from './warehouseMarkTask'
import '../styles/warehouse-game-marks.css'

type Scope = MarkScope & { accountId: string }
type Report = Awaited<ReturnType<typeof checkMarkScan>> | { state: 'unavailable' }

function emptyChecklist() {
  return { selected: new Set<string>(), seen: new Set<string>(), report: null as Report | null }
}

export function WarehouseGameMarks(props: Scope) {
  const { t } = useI18n()
  const [snapshot, setSnapshot] = useState<Scope | null>(null)
  const open =
    snapshot?.accountId === props.accountId &&
    snapshot.actions === props.actions &&
    snapshot.discs === props.discs &&
    snapshot.analyzed === props.analyzed
  return (
    <>
      <button
        type="button"
        className="button button--secondary warehouse-marks-trigger"
        aria-haspopup="dialog"
        onClick={() => setSnapshot(props)}
      >
        <ListChecks size={17} aria-hidden />
        {t('warehouse.marks.title')}
      </button>
      {open && <Review {...props} onClose={() => setSnapshot(null)} />}
    </>
  )
}

function Review({
  accountId,
  discs,
  actions,
  analyzed,
  filters,
  marks: initialMarks,
  onClose,
}: Scope & { onClose: () => void }) {
  const { t, locale } = useI18n()
  const dialog = useRef<HTMLDialogElement>(null)
  const [marks, setMarks] = useState<MarkScope['marks'] | null>(initialMarks ?? null)
  const groups = useMemo(
    () =>
      marks === null
        ? { keep: [], cleanup: [], staleLocked: [] }
        : gameMarkGroups({ discs, actions, analyzed, filters, marks }),
    [discs, actions, analyzed, filters, marks],
  )
  type MarkTab = MarkDirection | 'staleLocked'
  const [tab, setDirection] = useState<MarkTab>()
  const activeTab: MarkTab =
    tab === 'staleLocked' && groups.staleLocked.length > 0
      ? 'staleLocked'
      : tab === 'keep' || tab === 'cleanup'
        ? tab
        : filters.action === 'cleanup' ||
            (!groups.keep.some((r) => !r.reason) && groups.cleanup.some((r) => !r.reason))
          ? 'cleanup'
          : 'keep'
  const direction: MarkDirection = activeTab === 'staleLocked' ? 'cleanup' : activeTab
  const isStaleLockedTab = activeTab === 'staleLocked'
  // Each tab has its own local checklist. Closing or changing account discards both.
  const [lists, setLists] = useState(() => ({ keep: emptyChecklist(), cleanup: emptyChecklist() }))
  useEffect(() => {
    if (initialMarks) return
    let active = true
    void import('./warehouseMarkScan')
      .then(({ loadGameMarks }) => loadGameMarks(accountId, discs))
      .then((observed) => {
        if (active) setMarks(observed)
      })
      .catch(() => {
        if (!active) return
        setMarks(new Map())
        setLists((old) => ({
          keep: { ...old.keep, report: { state: 'unavailable' } },
          cleanup: { ...old.cleanup, report: { state: 'unavailable' } },
        }))
      })
    return () => {
      active = false
    }
  }, [accountId, discs, initialMarks])
  const { selected, seen, report } = lists[direction]
  function update(patch: Partial<ReturnType<typeof emptyChecklist>>) {
    setLists((old) => ({ ...old, [direction]: { ...old[direction], ...patch } }))
  }
  const viewport = useRef<HTMLDivElement>(null)
  const offsets = useRef<Record<MarkTab, number>>({ keep: 0, cleanup: 0, staleLocked: 0 })
  useLayoutEffect(() => {
    if (viewport.current) viewport.current.scrollTop = offsets.current[activeTab]
  }, [activeTab])
  const lookup = useMemo(() => createMarkFilterLookup(discs), [discs])
  const [busy, setBusy] = useState(false)
  const taskRef = useRef<AbortController | null>(null)
  const [confirmation, setConfirmation] = useState<MarkSelection | null>(null)
  const selectedFor = (key: MarkDirection) =>
    groups[key]
      .filter((row) => !row.reason && lists[key].selected.has(row.disc.id))
      .map((row) => row.disc)
  const total = lists.keep.selected.size + lists.cleanup.selected.size
  function close() {
    if (taskRef.current) {
      taskRef.current.abort()
      return
    }
    onClose()
  }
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
  const skipped = rows.filter((row) => row.reason && row.reason !== 'reserve').length
  const skipParts = useMemo(() => {
    const isEn = locale === 'en'
    const parts: string[] = []
    if (skipBreakdown.marked > 0)
      parts.push(isEn ? `already marked ${skipBreakdown.marked}` : `游戏已标 ${skipBreakdown.marked}`)
    if (skipBreakdown.protectedCount > 0)
      parts.push(
        isEn
          ? `equipped / in plans ${skipBreakdown.protectedCount}`
          : `已穿戴/方案占用 ${skipBreakdown.protectedCount}`,
      )
    if (skipBreakdown.reserve > 0)
      parts.push(
        isEn ? `last-copy fallback ${skipBreakdown.reserve}` : `4–6 号位最后 1 件留底 ${skipBreakdown.reserve}`,
      )
    if (skipBreakdown.other > 0)
      parts.push(
        isEn ? `duplicate / needs review ${skipBreakdown.other}` : `同盘/待复核 ${skipBreakdown.other}`,
      )
    return parts
  }, [locale, skipBreakdown])
  const chosen = useMemo(
    () => eligible.filter((row) => selected.has(row.disc.id)).map((row) => row.disc),
    [eligible, selected],
  )
  const blocked = report?.state === 'changed' || report?.state === 'unavailable'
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
  useLayoutEffect(() => {
    const el = dialog.current!
    if (typeof el.showModal === 'function') el.showModal()
    else el.open = true
    return () => el.close?.()
  }, [])
  const check = async () => {
    update({ seen: new Set() })
    setBusy(true)
    try {
      const { checkMarkScan } = await import('./warehouseMarkScan')
      const result = await checkMarkScan(accountId, discs, chosen, marks ?? undefined)
      update({ report: result })
    } catch {
      update({ report: { state: 'unavailable' } })
    } finally {
      setBusy(false)
    }
  }
  return (
    <dialog
      ref={dialog}
      className="warehouse-marks"
      aria-labelledby="warehouse-marks-heading"
      onCancel={(event) => {
        event.preventDefault()
        close()
      }}
      onClick={(event) => {
        if (
          event.target === event.currentTarget &&
          event.clientX < event.currentTarget.getBoundingClientRect().left
        )
          close()
      }}
    >
      <div className="warehouse-marks__head">
        <h2 id="warehouse-marks-heading">
          <ListChecks size={20} />
          {t('warehouse.marks.title')}
        </h2>
        <button
          className="button button--secondary"
          aria-label={t('warehouse.marks.close')}
          type="button"
          onClick={close}
        >
          <X size={16} />
        </button>
      </div>
      {confirmation ? (
        <WarehouseMarkConfirmation
          accountId={accountId}
          discs={discs}
          marks={marks ?? undefined}
          selected={confirmation}
          taskRef={taskRef}
          onClose={onClose}
          onBack={() => setConfirmation(null)}
        />
      ) : (
        <>
          <div className="warehouse-marks__tabs">
            {(['keep', 'cleanup'] as const).map((key) => (
              <button
                type="button"
                key={key}
                className={
                  key === activeTab ? 'button button--primary' : 'button button--secondary'
                }
                disabled={marks === null || busy || blocked}
                aria-pressed={key === activeTab}
                onClick={() => {
                  if (key === activeTab) return
                  offsets.current[activeTab] = viewport.current?.scrollTop ?? 0
                  setDirection(key)
                }}
              >
                {key === 'keep' ? <LockKeyhole size={15} /> : <Trash2 size={15} />}
                {t(key === 'keep' ? 'warehouse.marks.keep' : 'warehouse.marks.cleanup')} ·{' '}
                {groups[key].filter((row) => !row.reason).length}
              </button>
            ))}
            {groups.staleLocked.length > 0 && (
              <button
                type="button"
                className={
                  isStaleLockedTab ? 'button button--primary' : 'button button--secondary'
                }
                disabled={marks === null || busy || blocked}
                aria-pressed={isStaleLockedTab}
                onClick={() => {
                  if (isStaleLockedTab) return
                  offsets.current[activeTab] = viewport.current?.scrollTop ?? 0
                  setDirection('staleLocked')
                }}
              >
                <LockOpen size={15} />
                {t('warehouse.marks.staleLockedTab')} · {groups.staleLocked.length}
              </button>
            )}
          </div>
          <div className="warehouse-marks__note" role="status">
            {isStaleLockedTab ? (
              <p>{t('warehouse.marks.staleLockedNote')}</p>
            ) : report?.state === 'checked' ? (
              <>
                <strong>
                  {t(
                    report.config === quickConfig
                      ? 'warehouse.marks.quickChecked'
                      : 'warehouse.marks.checked',
                    {
                      date: new Date(report.capturedAt).toLocaleString(locale, {
                        dateStyle: 'short',
                        timeStyle: 'short',
                      }),
                      matched,
                      total: chosen.length,
                    },
                  )}
                </strong>
              </>
            ) : report ? (
              t(
                (
                  {
                    unavailable: 'warehouse.marks.unavailable',
                    noScan: 'warehouse.marks.noScan',
                    changed: 'warehouse.marks.changed',
                    incomplete: 'warehouse.marks.incomplete',
                  } as const
                )[report.state],
              )
            ) : (
              <>
                {t(marks ? 'warehouse.marks.readOnly' : 'warehouse.marks.intro')}
                {direction === 'cleanup' && rows.some((r) => r.reason === 'reserve') && (
                  <p>
                    {t('warehouse.marks.reserve', {
                      count: rows.filter((r) => r.reason === 'reserve').length,
                    })}
                  </p>
                )}
                {skipped > 0 && <p>{t('warehouse.marks.summary', { count: skipped })}</p>}
                {skipParts.length > 0 && (
                  <p>
                    {locale === 'en'
                      ? `Alignment breakdown (${rows.length} analyzed → ${eligible.length} eligible): ${skipParts.join(' · ')}.`
                      : `口径对照（本组分析 ${rows.length} 张 → 可补标 ${eligible.length} 张）：${skipParts.join(' · ')}。`}
                  </p>
                )}
              </>
            )}
            {report && !blocked && reviewable > 0 && (
              <>
                <p>
                  {t(
                    list.some((row) => row.position)
                      ? 'warehouse.marks.hint'
                      : 'warehouse.marks.find',
                  )}
                </p>
                <p>{t('warehouse.marks.manual')}</p>
              </>
            )}
          </div>
          <div
            ref={viewport}
            key={activeTab + (isStaleLockedTab ? '' : (report?.state ?? ''))}
            className="warehouse-marks__list"
          >
            {(!blocked || isStaleLockedTab) &&
              (!list.length ? (
                <p>{t(marks === null ? 'warehouse.marks.checking' : 'warehouse.marks.empty')}</p>
              ) : (
                list.map(({ disc, sequence, reason, position, filter }) => {
                  const name = readableSetName(disc.setId)
                  const checked = report ? seen : selected
                  const kind = activeTab === 'keep' ? kindByDiscId.get(disc.id) : undefined
                  return (
                    <label
                      key={disc.id}
                      className="warehouse-marks__row"
                      data-selected={!isStaleLockedTab && !report && selected.has(disc.id)}
                      data-seen={Boolean(!isStaleLockedTab && report && seen.has(disc.id))}
                    >
                      {!isStaleLockedTab && !reason && (
                        <input
                          type="checkbox"
                          checked={checked.has(disc.id)}
                          disabled={busy}
                          onChange={(event) => {
                            const copy = new Set(checked)
                            if (event.target.checked) copy.add(disc.id)
                            else copy.delete(disc.id)
                            update(report ? { seen: copy } : { selected: copy })
                          }}
                        />
                      )}
                      <VisualEntityImage
                        className="warehouse-marks__icon"
                        entityId={disc.setId}
                        entityType="drive_disc_set"
                        name={name}
                        slotId="drive-disc-set.icon"
                        consumer="warehouse.action-list"
                      />
                      <span className="warehouse-marks__details">
                        {sequence && (
                          <span className="warehouse-marks__location">
                            <b>
                              {t(
                                report?.state === 'checked' && report.config === quickConfig
                                  ? 'warehouse.marks.quickLocation'
                                  : 'warehouse.marks.location',
                                { index: sequence },
                              )}
                            </b>
                            {position && <span>{t('warehouse.marks.position', position)}</span>}
                          </span>
                        )}
                        <strong>
                          {t('warehouse.marks.slot', { set: name, slot: disc.slot })} · +
                          {disc.level}
                          {kind && (
                            <span className="warehouse-marks__kind" data-kind={kind}>
                              {t(
                                kind === 'embryo'
                                  ? 'warehouse.marks.kindEmbryo'
                                  : 'warehouse.marks.kindKeep',
                              )}
                            </span>
                          )}
                        </strong>
                        <span>
                          {statLabel(disc.mainStat)} {displayDiscMainValue(disc)}
                        </span>
                        <span className="warehouse-marks__stats">
                          {disc.subStats.map((sub) => (
                            <span key={sub.stat}>
                              {statLabel(sub.stat)}{' '}
                              {formatRecordedDiscStatValue(sub.stat, sub.value)}
                            </span>
                          ))}
                        </span>
                        {filter && !!filter.stats.length && (
                          <b>
                            {t('warehouse.marks.subfilter', {
                              names: filter.stats.map((s) => statLabel(s)).join(' · '),
                              count: filter.stats.length,
                            })}
                          </b>
                        )}
                        {filter && filter.count > 1 && (
                          <em>{t('warehouse.marks.shared', { total: filter.count })}</em>
                        )}
                        {reason && (
                          <em>
                            {t(
                              (
                                {
                                  duplicate: 'warehouse.marks.duplicate',
                                  review: 'warehouse.marks.review',
                                  missing: 'warehouse.marks.missing',
                                } as const
                              )[reason],
                            )}
                          </em>
                        )}
                      </span>
                    </label>
                  )
                })
              ))}
          </div>
          <div className="warehouse-marks__foot">
            {isStaleLockedTab ? (
              <>
                <span role="status">
                  {t('warehouse.marks.staleLockedTab')} · {groups.staleLocked.length}
                </span>
                <button type="button" className="button button--secondary" onClick={close}>
                  {t('warehouse.marks.close')}
                </button>
              </>
            ) : !report && eligible.length > 1 ? (
              <label className="warehouse-marks__all">
                <input
                  type="checkbox"
                  disabled={busy}
                  checked={chosen.length === eligible.length}
                  ref={(node) => {
                    if (node)
                      node.indeterminate = chosen.length > 0 && chosen.length < eligible.length
                  }}
                  onChange={(event) =>
                    update({
                      selected: new Set(event.target.checked ? eligible.map((r) => r.disc.id) : []),
                    })
                  }
                />
                {t('warehouse.marks.selectAll')}
                <span role="status">
                  {lists.keep.selected.size > 0 && lists.cleanup.selected.size > 0
                    ? locale === 'en'
                      ? `Lock ${lists.keep.selected.size} · Discard ${lists.cleanup.selected.size}`
                      : `锁定 ${lists.keep.selected.size} · 弃置 ${lists.cleanup.selected.size}`
                    : `${chosen.length} / ${eligible.length}`}
                </span>
              </label>
            ) : (
              <span role="status">
                {report && !blocked
                  ? t('warehouse.marks.progress', { count: seen.size, total: reviewable })
                  : t('warehouse.marks.selection', { count: chosen.length })}
              </span>
            )}
            {!isStaleLockedTab && (blocked ? (
              <button type="button" className="button button--secondary" onClick={onClose}>
                {t('warehouse.marks.close')}
              </button>
            ) : report ? (
              <button
                type="button"
                className="button button--secondary"
                onClick={() => update({ report: null })}
              >
                {t('warehouse.marks.back')}
              </button>
            ) : (
              <>
                <button
                  type="button"
                  className="button button--secondary"
                  disabled={!chosen.length || busy}
                  onClick={() => void check()}
                >
                  {t(busy ? 'warehouse.marks.checking' : 'warehouse.marks.check')}
                </button>
                <button
                  type="button"
                  className="button button--primary"
                  disabled={!total || busy}
                  onClick={() =>
                    setConfirmation({ keep: selectedFor('keep'), cleanup: selectedFor('cleanup') })
                  }
                >
                  {t('warehouse.marks.apply', { count: total })}
                </button>
              </>
            ))}
          </div>
        </>
      )}
    </dialog>
  )
}
