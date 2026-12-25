import { useId, useMemo, useRef, useState } from 'react'
import type { CoreWarehouse } from '../../accounts/coreWarehouse'
import { activeAccountKey } from '../../accounts/accountSelectionDiagnostic'
import type {
  TargetTeamEquipmentParameterSelection as Selection,
  TargetTeamWarehouseFitQueryResult as Fit,
} from '../../application/calculationQueryContract'
import { database } from '../../db/databaseCore'
import { useAppLocale } from '../../i18n/useAppLocale'
import { discFitUnavailableMessage } from '../../pages/teamEquipmentSelectionFeedback'
import { conditionLabels } from '../backupReader/savedConditions'
import { confirmsPreview, matchReleasedTeam, type MatchedPreview } from './matchReleasedTeam'
import { previewPreferences } from './previewKey'
import { previousPreviews } from './previewValues'
import { usePreviousPreviews } from './usePreviousPreviews'
import './teamPreview.css'

type Props = {
  warehouse: CoreWarehouse
  fit: Fit
  disabled: boolean
  confirm: (selection: Selection, accept: (result: Fit) => boolean) => Promise<void>
}
export function TeamPreview(props: Props) {
  const { warehouse, fit } = props
  const plans = usePreviousPreviews(warehouse.accountId ?? undefined)
  const matches = useMemo(
    () =>
      plans.flatMap((plan) => {
        const match = matchReleasedTeam(plan, warehouse, fit)
        return match ? [match] : []
      }),
    [plans, warehouse, fit],
  )
  if (!matches.length) return null
  return (
    <Review
      {...props}
      matches={matches}
      key={JSON.stringify([
        warehouse.accountId,
        fit.candidateId,
        fit.fingerprint,
        matches.map((m) => m.row),
      ])}
    />
  )
}

function Review({
  matches,
  warehouse,
  fit,
  disabled,
  confirm,
}: Props & { matches: MatchedPreview[] }) {
  const [index, choose] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const dialog = useRef<HTMLDialogElement>(null)
  const heading = useId()
  const locale = useAppLocale()
  const en = locale === 'en'
  const { name, conditions } = conditionLabels(locale)
  const match = matches[index]!
  const row = match.row
  const label = ({ row }: MatchedPreview) =>
    [
      name(row.agentId),
      row.version,
      row.phase === 'phase_i' ? (en ? 'I' : '上半') : en ? 'II' : '下半',
    ].join(' · ')
  const describe = (value: Parameters<typeof conditions>[0]) => {
    const rows = conditions(value)
    if (!rows.length) return en ? 'Automatic' : '自动匹配'
    return rows.map(({ label, value }, i) => (
      <span key={label}>
        {i > 0 && ' / '}
        <span className="team-preview__condition">
          {label} {value}
        </span>
      </span>
    ))
  }
  const idle = (on?: boolean) =>
    on ? (en ? 'Idle discs only' : '仅闲置盘') : en ? 'All discs' : '全部盘'
  const engine = (e: Selection['wEngines'][number]) =>
    name(e.engineId) +
    ' · Lv. ' +
    (e.level ?? 60) +
    ' · ' +
    (en ? 'P' + e.refinement : e.refinement + ' 阶')
  async function apply() {
    const id = warehouse.accountId
    if (!id || disabled || busy) return
    setBusy(true)
    setError('')
    try {
      const current = await database.transaction(
        'r',
        database.settings,
        database.accountPreferences,
        database.accounts,
        async () => {
          if (
            (await database.settings.get(activeAccountKey))?.value !== id ||
            (await database.accounts.get(id))?.status !== 'active'
          )
            return false
          const rows = previousPreviews(await previewPreferences(id, database))
          return rows.some((r) => JSON.stringify(r) === JSON.stringify(row))
        },
      )
      if (!current || !dialog.current?.open) throw new Error('changed')
      await confirm(
        match.next,
        (result) =>
          !!dialog.current?.open &&
          result.candidateId === fit.candidateId &&
          confirmsPreview(match, result, warehouse),
      )
      dialog.current?.close()
    } catch (e) {
      setError(
        e instanceof Error && e.message === 'disc_fit_unavailable'
          ? discFitUnavailableMessage()
          : en
            ? 'Could not verify this team. Analyze it again. Previous build kept.'
            : '未能核对当前队伍，请重新分析。原方案已保留。',
      )
    } finally {
      setBusy(false)
    }
  }
  return (
    <>
      <button
        className="button button--secondary"
        type="button"
        disabled={disabled || busy}
        aria-haspopup="dialog"
        onClick={() => {
          setError('')
          dialog.current?.showModal()
        }}
      >
        {en ? 'Review preview' : '沿用预案'}
      </button>
      <dialog
        ref={dialog}
        aria-labelledby={heading}
        className="team-preview"
        onCancel={(evt) => {
          if (busy) evt.preventDefault()
        }}
      >
        <header>
          <h2 id={heading}>{en ? 'Review this team' : '核对队伍预案'}</h2>
          {matches.length === 1 ? (
            <span>{label(match)}</span>
          ) : (
            <select
              value={index}
              aria-label={en ? 'Saved previews' : '历史预案'}
              onChange={(e) => {
                choose(Number(e.target.value))
                setError('')
              }}
              disabled={busy}
            >
              {matches.map((m, i) => (
                <option key={label(m)} value={i}>
                  {label(m)}
                </option>
              ))}
            </select>
          )}
        </header>
        <section>
          <p>
            {en
              ? 'Recalculate 18 slots from your current inventory. Save the result separately to keep it.'
              : '按当前仓库重新匹配 18 个盘位。结果确认后，可在队伍页另行保存。'}
          </p>
          {!!match.current.discFit?.idleOnly !== !!match.next.discFit?.idleOnly && (
            <strong>
              {idle(match.current.discFit?.idleOnly)} → {idle(match.next.discFit?.idleOnly)}
            </strong>
          )}
          {match.changes.map((c) => {
            const unavailable = match.enginesSkipped.includes(c.agentId)
            return c.changed || c.selected || unavailable ? (
              <div className="team-preview__row" key={c.agentId}>
                <strong>{name(c.agentId)}</strong>
                {c.changed && (
                  <div>
                    <span>{describe(c.before)}</span> → {describe(c.desired)}
                  </div>
                )}
                {c.selected && c.previousEngine && (
                  <div>
                    <span>{engine(c.previousEngine)}</span> → {engine(c.selected)}
                  </div>
                )}
                {unavailable && (
                  <div>
                    {en
                      ? 'The original W-Engine is unavailable for this build. Keep the current selection.'
                      : '原音擎副本或型号当前不可用，保留现方案音擎。'}
                  </div>
                )}
              </div>
            ) : null
          })}
          {match.changes.some((c) => c.selected) && (
            <p>
              {en
                ? 'Only model, level and refinement are used. No copies will be moved.'
                : '音擎仅沿用型号、等级与阶数，不移动实物。'}
            </p>
          )}
          {error && <p role="alert">{error}</p>}
        </section>
        <footer>
          <button
            type="button"
            className="button button--secondary"
            disabled={busy}
            onClick={() => dialog.current?.close()}
          >
            {en ? 'Cancel' : '取消'}
          </button>
          <button
            type="button"
            className="button button--primary"
            disabled={busy || disabled}
            onClick={() => void apply()}
          >
            {busy
              ? en
                ? 'Matching…'
                : '匹配中…'
              : en
                ? 'Apply and recalculate'
                : '按预案重新配装'}
          </button>
        </footer>
      </dialog>
    </>
  )
}
