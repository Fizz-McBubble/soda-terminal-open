import { useState, type ReactNode } from 'react'
import { Bookmark, Layers } from 'lucide-react'
import { saveDiscSetGoal } from '../../accounts/discSetGoal'
import { ExplanationPopover } from '../../components/ExplanationPopover'
import { VisualEntityImage } from '../../components/VisualEntityImage'
import { useEntityLocalization, useI18n } from '../../i18n'
import { currentDriveDiscRecommendationCatalog as sets } from '../../gameDataPacks/currentDriveDiscRecommendationCatalog'
import type { DiscSetSelection } from '../../accounts/developmentComparisonParametersSchema'
import { fitDraft, fitChanged, type FitDraft } from './warehouseFitDraft'
import './WarehouseFitControls.css'

export function WarehouseFitControls({
  value,
  change,
  disabled,
  team = false,
  goal,
  collection,
  onEditing,
}: {
  value: FitDraft
  change: (draft: FitDraft) => void
  disabled: boolean
  team?: boolean
  collection?: DiscSetSelection
  goal?: { accountId: string; agentId: string; sets?: DiscSetSelection }
  onEditing?: (incomplete: boolean) => void
}) {
  const en = useI18n().locale === 'en'
  const { driveDiscSetName } = useEntityLocalization()
  const [open, setOpen] = useState(false)
  const [revision, close] = useState(0)
  // A scope change midway through selecting sets belongs to that same edit.
  const [pendingIdle, setPendingIdle] = useState<boolean>()
  const selected = value.sets
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(false)
  const pinned = !!goal?.sets && selected?.join('|') === goal.sets.join('|')
  const clear = pinned || !selected
  const goalLabel = en
    ? clear
      ? 'Remove collection target'
      : 'Keep discs for this setup'
    : clear
      ? '取消留盘目标'
      : '将这套设为留盘目标'
  const pattern = selected?.length === 3 ? '2+2+2' : selected ? '4+2' : en ? 'Auto' : '自动'
  const title = en ? 'Drive Disc sets' : '驱动盘套装'
  const names = selected?.map((id) =>
    driveDiscSetName(id, sets.find((s) => s.id === id)?.name ?? id),
  )
  const scope = team && value.idleOnly ? (en ? 'Team idle' : '全队限闲置') : en ? 'Sets' : '套装'
  const label = scope + ' · ' + (selected?.length === 1 ? (en ? '4 + Auto' : '4 + 自动') : pattern)
  function commit(draft: FitDraft) {
    setOpen(false)
    setPendingIdle(undefined)
    close((n) => n + 1)
    onEditing?.(false)
    if (fitChanged(draft, value)) change(draft)
  }
  const idleOption = (
    <label className="warehouse-fit__idle">
      <input
        type="checkbox"
        checked={pendingIdle ?? value.idleOnly}
        disabled={disabled}
        onChange={(e) => {
          if (pendingIdle !== undefined) setPendingIdle(e.target.checked)
          else commit({ ...value, idleOnly: e.target.checked })
        }}
      />
      {team
        ? en
          ? 'Team: unequipped only'
          : '全队只用闲置盘'
        : en
          ? 'Unequipped only'
          : '只用闲置盘'}
    </label>
  )
  return (
    <div className="warehouse-fit" role="group" aria-label={en ? 'Disc preferences' : '选盘条件'}>
      {!team && idleOption}
      <ExplanationPopover
        variant="button"
        title={title}
        label={label}
        triggerIcon={<Layers size={15} aria-hidden="true" />}
        triggerAriaLabel={names ? label + ' · ' + names.join(' / ') : label}
        className="disc-set-picker"
        disabled={disabled || saving}
        closeSignal={revision}
        onOpenChange={(visible) => {
          setOpen(visible)
          if (!visible) {
            setPendingIdle(undefined)
            onEditing?.(false)
          }
        }}
      >
        {open && (
          <DiscSetPicker
            selected={selected}
            collection={collection}
            onEditing={(incomplete) => {
              if (team && incomplete) setPendingIdle((idle) => idle ?? value.idleOnly)
              onEditing?.(incomplete)
            }}
            teamOption={team ? idleOption : null}
            choose={(next) => commit(fitDraft(pendingIdle ?? value.idleOnly, next))}
          />
        )}
      </ExplanationPopover>
      {goal && (selected || goal.sets) && (
        <button
          type="button"
          className="button button--quiet disc-set-goal"
          aria-pressed={pinned}
          disabled={disabled || saving || open}
          title={goalLabel}
          aria-label={goalLabel}
          onClick={async () => {
            setError(false)
            setSaving(true)
            try {
              await saveDiscSetGoal(
                goal.accountId,
                goal.agentId,
                goal.sets,
                clear ? undefined : selected,
              )
            } catch {
              setError(true)
            } finally {
              setSaving(false)
            }
          }}
        >
          <Bookmark aria-hidden="true" size={14} fill={pinned ? 'currentColor' : 'none'} />
          {saving
            ? '…'
            : en
              ? pinned
                ? 'Tracked'
                : !selected
                  ? 'Untrack'
                  : 'Track'
              : pinned
                ? '已留盘'
                : !selected
                  ? '取消留盘'
                  : '留盘'}
        </button>
      )}
      {error && <span role="alert">{en ? 'Refresh and retry.' : '请刷新后重试'}</span>}
    </div>
  )
}

function DiscSetPicker({
  selected,
  collection,
  teamOption,
  choose,
  onEditing,
}: {
  teamOption: ReactNode
  collection?: DiscSetSelection
  selected?: DiscSetSelection
  choose: (sets?: DiscSetSelection) => void
  onEditing?: (incomplete: boolean) => void
}) {
  const en = useI18n().locale === 'en'
  const { driveDiscSetName } = useEntityLocalization()
  const [size, setSize] = useState(selected?.length === 3 ? 3 : 2)
  const [ids, setIds] = useState<string[]>(selected ?? [])
  const [cursor, focus] = useState(0)
  const names = new Map(sets.map((s) => [s.id, driveDiscSetName(s.id, s.name)]))
  function pick(id: string) {
    const next = ids.slice()
    next[cursor] = id
    const missing = Array.from({ length: size }, (_, i) => i).find((i) => !next[i])
    if (missing !== undefined) {
      setIds(next)
      focus(missing)
      onEditing?.(true)
    } else if (size === 2) choose([next[0]!, next[1]!])
    else choose([next[0]!, next[1]!, next[2]!])
  }
  return (
    <div className="disc-set-picker__content" lang={en ? 'en' : 'zh-CN'}>
      <div className="disc-set-picker__head">
        <div className="disc-set-picker__modes">
          {([2, 3] as const).map((n) => (
            <button
              key={n}
              type="button"
              aria-pressed={size === n}
              onClick={() => {
                if (n !== size) {
                  setSize(n)
                  setIds([])
                  focus(0)
                  onEditing?.(true)
                }
              }}
            >
              {n === 2 ? '4+2' : '2+2+2'}
            </button>
          ))}
        </div>
        {teamOption}
        <button type="button" className="disc-set-picker__auto" onClick={() => choose()}>
          {en ? 'Auto sets' : '自动选套装'}
        </button>
      </div>
      <div className="disc-set-picker__slots">
        {(size === 2 ? [4, 2] : [2, 2, 2]).map((count, i) => (
          <button type="button" key={i} aria-pressed={cursor === i} onClick={() => focus(i)}>
            <b>{count}×</b>
            <span>
              {names.get(ids[i] ?? '') ??
                (i === 1 && selected?.length === 1 && size === 2 && selected[0] === ids[0]
                  ? en
                    ? 'Auto'
                    : '自动'
                  : en
                    ? 'Select'
                    : '待选')}
            </span>
          </button>
        ))}
      </div>
      <div
        className="disc-set-picker__list"
        role="group"
        aria-label={en ? 'Available sets' : '可选套装'}
      >
        {collection && collection.join('|') !== selected?.join('|') && (
          <button
            type="button"
            className="disc-set-picker__goal"
            onClick={() => choose(collection)}
          >
            <Bookmark size={14} aria-hidden="true" />
            <span>
              {en ? 'Use tracked sets' : '沿用个人留盘'} ·{' '}
              {collection.map((id) => names.get(id)).join(' + ')}
              {collection.length === 1 ? (en ? ' + Auto' : ' + 自动') : ''}
            </span>
          </button>
        )}
        {size === 2 && cursor === 1 && ids[0] && (
          <button
            type="button"
            aria-pressed={selected?.length === 1 && selected[0] === ids[0]}
            onClick={() => choose([ids[0]!])}
          >
            <Layers size={18} aria-hidden="true" />
            <span>{en ? 'Auto pair' : '自动补两件'}</span>
          </button>
        )}
        {sets.map((set) => (
          <button
            type="button"
            key={set.id}
            aria-label={names.get(set.id)}
            aria-pressed={ids.includes(set.id)}
            disabled={ids.includes(set.id) && ids[cursor] !== set.id}
            onClick={() => pick(set.id)}
          >
            <VisualEntityImage
              entityType="drive_disc_set"
              entityId={set.id}
              name={set.name}
              slotId="drive-disc-set.icon"
              consumer="agent-development.workbench"
              compactFallback
            />
            <span>{names.get(set.id)}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
