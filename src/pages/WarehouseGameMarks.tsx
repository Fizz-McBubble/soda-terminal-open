import { useMarkReviewRows } from './useMarkReviewRows'

import { useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { ListChecks, LockKeyhole, LockOpen, Trash2, X } from 'lucide-react'
import { useI18n } from '../i18n'
import { VisualEntityImage } from '../components/VisualEntityImage'
import { readableSetName, statLabel } from './warehouseFactLabels'
import { displayDiscMainValue } from './publicDiscFacts'
import { formatRecordedDiscStatValue } from './discStatPresentation'
import { gameMarkGroups, type MarkDirection, type MarkScope } from './warehouseGameMarkModel'
import { quickConfig } from './warehouseMarkOrder'
import type { checkMarkScan, loadMarkReview } from './warehouseMarkScan'
import { MarkSetupLink, WarehouseMarkConfirmation } from './WarehouseMarkConfirmation'
import type { MarkSelection } from './warehouseMarkTask'
import '../styles/warehouse-game-marks.css'

type Scope = MarkScope & { accountId: string; targetIdentity?: string }
type Report = Awaited<ReturnType<typeof checkMarkScan>> | { state: 'unavailable' }

function blockedLists(state: 'changed' | 'unavailable') {
  return {
    keep: { ...emptyChecklist(), report: { state } },
    cleanup: { ...emptyChecklist(), report: { state } },
  }
}

function emptyChecklist() {
  return { selected: new Set<string>(), seen: new Set<string>(), report: null as Report | null }
}

export function WarehouseGameMarks(props: Scope) {
  const { t } = useI18n()
  const [snapshot, setSnapshot] = useState<Scope | null>(null)
  const open =
    snapshot?.accountId === props.accountId &&
    snapshot.targetIdentity === props.targetIdentity &&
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
  targetIdentity,
  discs,
  actions,
  analyzed,
  filters,
  marks: initialMarks,
  onClose,
}: Scope & { onClose: () => void }) {
  const { t, locale } = useI18n()
  const dialog = useRef<HTMLDialogElement>(null)
  const [review, setReview] = useState<Awaited<ReturnType<typeof loadMarkReview>>>()
  const manual = review?.manual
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
  const { selected, seen, report } = lists[direction]
  function update(patch: Partial<ReturnType<typeof emptyChecklist>>) {
    setLists((old) => ({ ...old, [direction]: { ...old[direction], ...patch } }))
  }
  const viewport = useRef<HTMLDivElement>(null)
  const offsets = useRef(new Map<string, number>())
  const listKey = activeTab + (!isStaleLockedTab && report ? ':review' : '')

  const [busy, setBusy] = useState(false)
  const taskRef = useRef<AbortController | null>(null)
  const [confirmation, setConfirmation] = useState<MarkSelection | null>(null)
  useLayoutEffect(() => {
    if (viewport.current) viewport.current.scrollTop = offsets.current.get(listKey) ?? 0
  }, [listKey, confirmation])
  const selectedFor = (key: MarkDirection) =>
    groups[key]
      .filter((row) => !row.reason && lists[key].selected.has(row.disc.id))
      .map((row) => row.disc)
  const lock = lists.keep.selected.size
  const discard = lists.cleanup.selected.size
  const total = lock + discard
  const otherChosen = direction === 'keep' ? discard : lock
  function close() {
    if (taskRef.current) {
      taskRef.current.abort()
      return
    }
    onClose()
  }
  const { rows, eligible, skipParts, chosen, blocked, matched, kindByDiscId, list, reviewable } =
    useMarkReviewRows({ discs, groups, direction, selected, report, isStaleLockedTab, locale })
  useLayoutEffect(() => {
    const el = dialog.current!
    if (typeof el.showModal === 'function') el.showModal()
    else el.open = true
    return () => el.close?.()
  }, [])
  // Scan & Import opens in another tab. On return only keep previous choices
  // which still qualify in the same group. No scan or mark task starts here.
  const refresh = useEffectEvent(async (active: () => boolean) => {
    if (!manual || busy || blocked || confirmation || taskRef.current) return
    setBusy(true)
    try {
      const { refreshMarkReview } = await import('./warehouseMarkScan')
      const next = await refreshMarkReview(accountId, discs, targetIdentity)
      if (!active()) return
      if (!next) {
        setMarks(new Map())
        setLists(blockedLists('changed'))
        return
      }
      if (
        next.manual === manual &&
        next.sourceIdentity === review?.sourceIdentity &&
        discs.every((d) => marks?.get(d.id) === next.marks?.get(d.id))
      )
        return
      const nextGroups = gameMarkGroups({ discs, actions, analyzed, filters, marks: next.marks })
      const retain = (key: MarkDirection) => ({
        ...emptyChecklist(),
        selected: new Set(
          nextGroups[key]
            .filter((row) => !row.reason && lists[key].selected.has(row.disc.id))
            .map((row) => row.disc.id),
        ),
      })
      setReview(next)
      setMarks(next.marks)
      setLists({ keep: retain('keep'), cleanup: retain('cleanup') })
    } catch {
      if (active()) {
        setMarks(new Map())
        setLists(blockedLists('unavailable'))
      }
    } finally {
      if (active()) setBusy(false)
    }
  })
  useEffect(() => {
    if (initialMarks) return
    let active = true
    void import('./warehouseMarkScan')
      .then(({ loadMarkReview }) => loadMarkReview(accountId, discs))
      .then((observed) => {
        if (!active) return
        setReview(observed)
        setMarks(observed.marks)
      })
      .catch(() => {
        if (!active) return
        setMarks(new Map())
        setLists(blockedLists('unavailable'))
      })
    let checking = false
    const focus = async () => {
      if (checking || document.hidden) return
      checking = true
      try {
        await refresh(() => active)
      } finally {
        checking = false
      }
    }
    document.addEventListener('visibilitychange', focus)
    window.addEventListener('focus', focus)
    return () => {
      document.removeEventListener('visibilitychange', focus)
      window.removeEventListener('focus', focus)
      active = false
    }
  }, [accountId, discs, initialMarks])
  const check = async () => {
    offsets.current.delete(direction + ':review')
    update({ seen: new Set() })
    setBusy(true)
    try {
      const { checkMarkScan } = await import('./warehouseMarkScan')
      const result = await checkMarkScan(
        accountId,
        discs,
        chosen,
        marks ?? undefined,
        targetIdentity,
        review?.sourceIdentity,
      )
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
        if (event.target !== event.currentTarget) return
        const r = event.currentTarget.getBoundingClientRect()
        if (
          event.clientX < r.left ||
          event.clientX > r.right ||
          event.clientY < r.top ||
          event.clientY > r.bottom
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
          targetIdentity={targetIdentity}
          sourceIdentity={review?.sourceIdentity}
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
                className={isStaleLockedTab ? 'button button--primary' : 'button button--secondary'}
                disabled={marks === null || busy || blocked}
                aria-pressed={isStaleLockedTab}
                onClick={() => {
                  if (isStaleLockedTab) return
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
                    report.estimated
                      ? 'warehouse.marks.estimated'
                      : report.config === quickConfig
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
                {report.estimated && <p>{t('warehouse.marks.estimatedHint')}</p>}
              </>
            ) : report ? (
              t(
                (
                  {
                    unavailable: 'warehouse.marks.unavailable',
                    noScan: 'warehouse.marks.noScan',
                    changed: 'warehouse.marks.changed',
                    scanChanged: 'warehouse.marks.scanChanged',
                    incomplete: 'warehouse.marks.incomplete',
                  } as const
                )[report.state],
              )
            ) : (
              <>
                {manual
                  ? t(
                      manual === 'incomplete'
                        ? 'warehouse.marks.incomplete'
                        : 'warehouse.marks.noScan',
                    )
                  : t(marks ? 'warehouse.marks.readOnly' : 'warehouse.marks.intro')}
                {review?.layout && <p>{t('warehouse.marks.layout', review.layout)}</p>}
                {review?.pairedLayout && (
                  <p>{t('warehouse.marks.pairedLayout', review.pairedLayout)}</p>
                )}
                {review?.quickLayout && (
                  <p>{t('warehouse.marks.quickLayout', review.quickLayout)}</p>
                )}
                {skipParts.length > 0 && (
                  <p>
                    {locale === 'en'
                      ? `Skipped ${rows.length - eligible.length} (${skipParts.join(' · ')})`
                      : `跳过 ${rows.length - eligible.length} 张（${skipParts.join(' · ')}）`}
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
            key={listKey}
            onScroll={(event) => offsets.current.set(listKey, event.currentTarget.scrollTop)}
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
                                report?.state === 'checked' && report.estimated
                                  ? 'warehouse.marks.estimatedLocation'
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
          <div className="warehouse-marks__foot" data-selection={!isStaleLockedTab && !report}>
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
                  {otherChosen
                    ? t('warehouse.marks.before', { lock, discard })
                    : `${chosen.length} / ${eligible.length}`}
                </span>
              </label>
            ) : (
              <span role="status">
                {report && !blocked
                  ? t('warehouse.marks.progress', { count: seen.size, total: reviewable })
                  : otherChosen
                    ? t('warehouse.marks.before', { lock, discard })
                    : t('warehouse.marks.selection', { count: chosen.length })}
              </span>
            )}
            {!isStaleLockedTab &&
              (blocked ? (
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
                  {manual ? (
                    <MarkSetupLink />
                  ) : (
                    <button
                      type="button"
                      className="button button--primary"
                      disabled={!total || busy}
                      onClick={() =>
                        setConfirmation({
                          keep: selectedFor('keep'),
                          cleanup: selectedFor('cleanup'),
                        })
                      }
                    >
                      {t('warehouse.marks.apply', { count: total })}
                    </button>
                  )}
                </>
              ))}
          </div>
        </>
      )}
    </dialog>
  )
}
