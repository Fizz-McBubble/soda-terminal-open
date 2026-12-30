import {
  LoopbackAccessDenied,
  loopbackMessage,
  observeLoopbackAccess,
} from '../scanner/loopbackAccess'
import { diagnosticFromMarkReceipt, type MarkDiagnosticReport } from '../scanner/diagnostics'
import {
  beginFeedbackAttempt,
  queueMarkFeedback,
  retryMarkFeedback,
  useFeedbackDelivery,
} from '../scanner/automaticFeedback'
import { discPositionProblem } from './discPositionIssue'
import { ScannerWindowModeGuidance } from './ScannerPrepareChecklist.guidance'
import { memo, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { LockKeyhole, Trash2 } from 'lucide-react'
import { useI18n } from '../i18n'
import type { DriveDisc } from '../domain/schemas'
import type { ReviewedGameMark } from '../domain/discGameMark'
import { readableSetName } from './warehouseFactLabels'
import { WarehouseMarkDiscStats } from './WarehouseMarkReviewRows'
import type { MarkProgress, MarkSelection } from './warehouseMarkTask'

const markIssues = [
  'offline',
  'occupied',
  'update',
  'changed',
  'scanChanged',
  'noScan',
  'incomplete',
  'notUnique',
  'unavailable',
  'stopped',
] as const
type Props = {
  accountId: string
  targetIdentity?: string
  sourceIdentity?: string
  discs: readonly DriveDisc[]
  marks?: ReadonlyMap<string, ReviewedGameMark>
  selected: MarkSelection
  taskRef: RefObject<AbortController | null>
  checking?: boolean
  onAttempt?: () => void
  onInvalidated?: () => Promise<void>
  onBack: () => void
  onClose: () => void
}

export function MarkSetupLink({ forOrder = false }: { forOrder?: boolean }) {
  const { t, locale } = useI18n()
  return (
    <a
      className="button button--secondary"
      href={`/system/scanner?lang=${locale === 'en' ? 'en' : 'zh-CN'}${forOrder ? '&guide=mark-order' : ''}`}
      target="_blank"
      rel="noopener noreferrer"
    >
      {t('warehouse.marks.setupLink')}
    </a>
  )
}

export function WarehouseMarkConfirmation({
  accountId,
  targetIdentity,
  sourceIdentity,
  discs,
  marks,
  selected,
  taskRef,
  checking,
  onAttempt,
  onInvalidated,
  onBack,
  onClose,
}: Props) {
  const { t, locale } = useI18n()
  const [status, setStatus] = useState<
    (Omit<MarkProgress, 'phase'> & { phase: MarkProgress['phase'] | 'preparing' }) | null
  >(null)
  const [issue, setIssue] = useState<(typeof markIssues)[number] | 'browserBlocked' | null>(null)
  const [feedback, setFeedback] = useState<MarkDiagnosticReport | null>(null)
  const delivery = useFeedbackDelivery(feedback)
  const total = selected.keep.length + selected.cleanup.length
  const phase = issue ?? status?.phase
  const running =
    phase === 'preparing' || phase === 'scanning' || phase === 'matching' || phase === 'applying'
  const canRecheck = phase === 'stopped' || (!issue && phase === 'changed')
  const needsSetup = issue === 'offline' || issue === 'update'
  const finished =
    phase !== null &&
    phase !== undefined &&
    !running &&
    phase !== 'browserBlocked' &&
    phase !== 'offline' &&
    phase !== 'occupied' &&
    phase !== 'update'
  const totals = useRef<HTMLDivElement>(null)
  const note = useRef<HTMLDivElement>(null)
  const step = running ? 'running' : (phase ?? 'confirm')
  useLayoutEffect(() => {
    // Keep Enter/Space on read-only content when footer actions change. Do
    // not interrupt someone reading the list on every progress update.
    if (step === 'confirm') totals.current?.focus({ preventScroll: true })
    else if (document.activeElement === document.body || document.activeElement === totals.current)
      note.current?.focus({ preventScroll: true })
  }, [step])
  useEffect(() => {
    void observeLoopbackAccess()
    return () => taskRef.current?.abort()
  }, [taskRef])
  async function submit() {
    if (checking || taskRef.current || finished) return
    const feedbackAttempt = beginFeedbackAttempt()
    onAttempt?.()
    const handle = new AbortController()
    taskRef.current = handle
    setIssue(null)
    setFeedback(null)
    setStatus({ phase: 'preparing', locked: 0, discarded: 0, total })
    let invalidated = false
    try {
      const [{ runMarkTask }, { checkMarkScan }] = await Promise.all([
        import('./warehouseMarkTask'),
        import('./warehouseMarkScan'),
      ])
      handle.signal.throwIfAborted()
      const terminal = await runMarkTask(
        selected,
        async () => {
          // Recheck account and plan use before a game task can start.
          const check = await checkMarkScan(
            accountId,
            discs,
            [...selected.keep, ...selected.cleanup],
            marks,
            targetIdentity,
            sourceIdentity,
          ).catch(() => {
            throw Error('unavailable')
          })
          if (check.state !== 'checked') {
            invalidated = check.state === 'scanChanged' || check.state === 'changed'
            throw Error(check.state)
          }
          if (!check.ordered) throw Error('notUnique')
          return check.warehouseTotal !== undefined
            ? { discs: check.ordered, warehouseTotal: check.warehouseTotal }
            : check.ordered
        },
        setStatus,
        handle.signal,
      )
      // Never create a result from progress, a preflight error, or a dropped request.
      if (terminal && taskRef.current === handle && !handle.signal.aborted) {
        try {
          const report = diagnosticFromMarkReceipt(terminal.receipt, terminal.version)
          if (feedbackAttempt && report) {
            setFeedback(report)
            queueMarkFeedback(feedbackAttempt, report)
          }
        } catch {
          // Diagnostics cannot change a completed in-game action or ask the player to retry it.
        }
      }
    } catch (error) {
      // Only a rejected preflight can return directly to selection. An
      // attempted game write must keep its receipt and never auto-retry.
      if (invalidated && onInvalidated && !handle.signal.aborted) {
        await onInvalidated()
        return
      }
      const code = error instanceof Error ? error.message : ''
      setIssue(
        handle.signal.aborted
          ? 'stopped'
          : error instanceof LoopbackAccessDenied
            ? 'browserBlocked'
            : (markIssues.find((issue) => issue === code) ?? 'stopped'),
      )
    } finally {
      taskRef.current = null
    }
  }
  const counts = { lock: status?.locked ?? 0, discard: status?.discarded ?? 0 }
  return (
    <>
      <div className="warehouse-marks__totals" ref={totals} tabIndex={-1}>
        {t('warehouse.marks.before', {
          lock: selected.keep.length,
          discard: selected.cleanup.length,
        })}
      </div>
      <div
        className="warehouse-marks__note"
        ref={note}
        tabIndex={-1}
        role="status"
        aria-live="polite"
      >
        {phase ? (
          <>
            <strong>
              {phase === 'browserBlocked'
                ? loopbackMessage(locale === 'en')
                : (phase === 'applying' &&
                    status?.topRow &&
                    t('warehouse.marks.viewport', { row: status.topRow })) ||
                  (phase === 'changed' &&
                    !issue &&
                    discPositionProblem(status?.issue, locale === 'en')) ||
                  t(
                    phase === 'changed' && issue === null
                      ? 'warehouse.marks.confirmChanged'
                      : (('warehouse.marks.' + phase) as `warehouse.marks.${typeof phase}`),
                  )}
            </strong>
            {running && phase !== 'preparing' && <p>{t('warehouse.marks.during')}</p>}
            {phase === 'done' && (
              <p>
                {t('warehouse.marks.result', {
                  ...counts,
                  skip: total - counts.lock - counts.discard,
                })}
              </p>
            )}
            {(phase === 'applying' ||
              phase === 'stopped' ||
              (phase === 'changed' && counts.lock + counts.discard > 0)) && (
              <p>
                {phase === 'applying' && status?.visited !== undefined && (
                  <>{t('warehouse.marks.progress', { count: status.visited, total })} · </>
                )}
                {t('warehouse.marks.partial', counts)}
              </p>
            )}
            {phase === 'done' && <p>{t('warehouse.marks.readAgain')}</p>}
            {feedback && delivery && (
              <p className="warehouse-marks__feedback">
                {delivery.receivedAt
                  ? t('warehouse.marks.feedbackSent', { id: feedback.reportId })
                  : delivery.pending
                    ? t('warehouse.marks.feedbackSending')
                    : t('warehouse.marks.feedbackUnconfirmed')}
                {delivery.unconfirmed && (
                  <button
                    type="button"
                    className="button button--quiet"
                    onClick={() => retryMarkFeedback(feedback)}
                  >
                    {locale === 'en' ? 'Resend report only' : '仅重发反馈'}
                  </button>
                )}
              </p>
            )}
          </>
        ) : (
          <>
            {t('warehouse.marks.risk')}
            <p>
              {t('warehouse.marks.setup')} <ScannerWindowModeGuidance />
            </p>
          </>
        )}
      </div>
      <MarkTargets selected={selected} />
      <div key={step} className="warehouse-marks__foot" data-recovery={needsSetup}>
        {running ? (
          <button
            type="button"
            className="button button--secondary"
            onClick={() => taskRef.current?.abort()}
          >
            {t('warehouse.marks.stop')}
          </button>
        ) : canRecheck ? (
          <>
            <button type="button" className="button button--secondary" onClick={onClose}>
              {t('warehouse.marks.finish')}
            </button>
            <button type="button" className="button button--primary" onClick={onBack}>
              {t('warehouse.marks.reviewSelection')}
            </button>
          </>
        ) : finished ? (
          <button type="button" className="button button--primary" onClick={onClose}>
            {t('warehouse.marks.finish')}
          </button>
        ) : (
          <>
            <button type="button" className="button button--secondary" onClick={onBack}>
              {t('warehouse.marks.back')}
            </button>
            {needsSetup && (
              <>
                <MarkSetupLink />
                <button
                  className="button button--secondary"
                  type="button"
                  onClick={() => {
                    window.location.href =
                      'soda-terminal-scanner://open?origin=' +
                      encodeURIComponent(window.location.origin)
                    setIssue(null)
                    setStatus(null)
                  }}
                >
                  {t('warehouse.marks.open')}
                </button>
                <button
                  className="button button--primary"
                  type="button"
                  onClick={() => void submit()}
                >
                  {t('warehouse.marks.retryApply')}
                </button>
              </>
            )}
            {!needsSetup && (
              <button
                type="button"
                className="button button--primary"
                disabled={checking}
                onClick={() => void submit()}
              >
                {t(
                  phase === 'browserBlocked'
                    ? 'warehouse.marks.retryApply'
                    : 'warehouse.marks.confirm',
                )}
              </button>
            )}
          </>
        )}
      </div>
    </>
  )
}

const MarkTargets = memo(function MarkTargets({ selected }: Pick<Props, 'selected'>) {
  const { t } = useI18n()
  return (
    <div className="warehouse-marks__list">
      {(['keep', 'cleanup'] as const).flatMap((key) =>
        selected[key].map((d) => (
          <div className="warehouse-marks__row" key={d.id}>
            {key === 'keep' ? <LockKeyhole size={16} /> : <Trash2 size={16} />}
            <span className="warehouse-marks__details">
              <strong>
                {t('warehouse.marks.slot', { set: readableSetName(d.setId), slot: d.slot })} · +
                {d.level}
              </strong>
              <WarehouseMarkDiscStats disc={d} />
            </span>
            <b>
              {t(key === 'keep' ? 'warehouse.marks.markLocked' : 'warehouse.marks.markDiscard')}
            </b>
          </div>
        )),
      )}
    </div>
  )
})
