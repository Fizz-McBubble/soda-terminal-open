import { useMarkReviewRows } from './useMarkReviewRows'
import { WarehouseMarkReadiness } from './WarehouseMarkReadiness'
import { WarehouseMarkReviewRows } from './WarehouseMarkReviewRows'
import { useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { ListChecks, LockKeyhole, LockOpen, Trash2, X } from 'lucide-react'
import { useI18n } from '../i18n'
import {
  gameMarkGroups,
  type MarkDirection,
  type MarkRow,
  type MarkScope,
} from './warehouseGameMarkModel'
import { quickConfig } from './warehouseMarkOrder'
import type { checkMarkScan, loadMarkReview } from './warehouseMarkScan'
import { MarkSetupLink, WarehouseMarkConfirmation } from './WarehouseMarkConfirmation'
import type { MarkSelection } from './warehouseMarkTask'
export type Scope = MarkScope & { accountId: string; targetIdentity?: string }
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

export function WarehouseGameMarkReview({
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
        : gameMarkGroups({ discs, actions, analyzed, filters, marks }, review?.unreviewed),
    [discs, actions, analyzed, filters, marks, review],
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
  const attempted = useRef(false)
  const [removed, setRemoved] = useState<MarkRow[]>()
  const [confirmation, setConfirmation] = useState<MarkSelection | null>(null)
  const reviewNote = useRef<HTMLDivElement>(null)
  const step = confirmation ? 'confirm' : report ? 'manual' : 'select'
  const previousStep = useRef(step)
  useLayoutEffect(() => {
    if (previousStep.current !== step && !dialog.current?.contains(document.activeElement))
      reviewNote.current?.focus({ preventScroll: true })
    previousStep.current = step
  }, [step])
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
  async function reconcile(active: () => boolean, invalidated = false) {
    setBusy(true)
    try {
      const { refreshMarkReview } = await import('./warehouseMarkScan')
      const next = await refreshMarkReview(accountId, discs, targetIdentity)
      if (!active()) return
      if (!next) {
        setConfirmation(null)
        setMarks(new Map())
        setLists(blockedLists('changed'))
        return
      }
      if (
        !invalidated &&
        next.positionSource === review?.positionSource &&
        next.unreviewed.size === review.unreviewed.size &&
        [...next.unreviewed].every((facts) => review.unreviewed.has(facts)) &&
        next.sourceIdentity === review?.sourceIdentity &&
        discs.every((d) => marks?.get(d.id) === next.marks?.get(d.id))
      )
        return
      const nextGroups = gameMarkGroups(
        { discs, actions, analyzed, filters, marks: next.marks },
        next.unreviewed,
      )
      const skipped: MarkRow[] = []
      const retain = (key: MarkDirection) => {
        const kept = emptyChecklist()
        for (const row of nextGroups[key]) {
          if (!lists[key].selected.has(row.disc.id)) continue
          if (row.reason) skipped.push(row)
          else kept.selected.add(row.disc.id)
        }
        return kept
      }
      setConfirmation(null)
      const kept = { keep: retain('keep'), cleanup: retain('cleanup') }
      setRemoved(skipped)
      setReview(next)
      setMarks(next.marks)
      setLists(kept)
    } catch {
      if (active()) {
        setConfirmation(null)
        setMarks(new Map())
        setLists(blockedLists('unavailable'))
      }
    } finally {
      if (active()) setBusy(false)
    }
  }
  const refresh = useEffectEvent(async (active: () => boolean) => {
    // Never dismiss a running operation or its receipt on focus.
    if (!review || busy || blocked || taskRef.current || (confirmation && attempted.current)) return
    if (manual || review.positionSource === 'estimated' || total || report) await reconcile(active)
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
      if (result.state === 'scanChanged' || (result.state === 'changed' && review)) {
        await reconcile(() => !!dialog.current, true)
      } else update({ report: result })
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
          checking={busy}
          onAttempt={() => {
            attempted.current = true
          }}
          onInvalidated={() => reconcile(() => !!dialog.current, true)}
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
          <div className="warehouse-marks__note" ref={reviewNote} tabIndex={-1} role="status">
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
              <WarehouseMarkReadiness
                review={review}
                marks={marks}
                removed={removed}
                skipParts={skipParts}
                skipped={rows.length - eligible.length}
              />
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
                <WarehouseMarkReviewRows
                  rows={list}
                  busy={busy}
                  readOnly={isStaleLockedTab}
                  checked={report ? seen : selected}
                  reviewing={Boolean(report)}
                  estimated={report?.state === 'checked' && report.estimated}
                  kindByDiscId={activeTab === 'keep' ? kindByDiscId : undefined}
                  onChange={(ids) => update(report ? { seen: ids } : { selected: ids })}
                />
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
                    <MarkSetupLink forOrder={review?.positionSource !== 'mismatch'} />
                  ) : (
                    <button
                      type="button"
                      className="button button--primary"
                      disabled={!total || busy}
                      onClick={() => {
                        attempted.current = false
                        setConfirmation({
                          keep: selectedFor('keep'),
                          cleanup: selectedFor('cleanup'),
                        })
                      }}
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
