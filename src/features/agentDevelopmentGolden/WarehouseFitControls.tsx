import { useState, type ReactNode } from 'react'
import { Layers } from 'lucide-react'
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
  onEditing,
}: {
  value: FitDraft
  change: (draft: FitDraft) => void
  disabled: boolean
  team?: boolean
  onEditing?: (incomplete: boolean) => void
}) {
  const en = useI18n().locale === 'en'
  const { driveDiscSetName } = useEntityLocalization()
  const [open, setOpen] = useState(false)
  const [revision, close] = useState(0)
  // A scope change midway through selecting sets belongs to that same edit.
  const [pendingIdle, setPendingIdle] = useState<boolean>()
  const selected = value.sets
  const pattern = selected?.length === 3 ? '2+2+2' : selected ? '4+2' : en ? 'Auto' : '自动'
  const title = en ? 'Drive Disc sets' : '驱动盘套装'
  const names = selected?.map((id) =>
    driveDiscSetName(id, sets.find((s) => s.id === id)?.name ?? id),
  )
  const scope = team && value.idleOnly ? (en ? 'Team idle' : '全队限闲置') : en ? 'Sets' : '套装'
  const label = scope + ' · ' + pattern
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
        disabled={disabled}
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
            onEditing={(incomplete) => {
              if (team && incomplete) setPendingIdle((idle) => idle ?? value.idleOnly)
              onEditing?.(incomplete)
            }}
            teamOption={team ? idleOption : null}
            choose={(next) => commit(fitDraft(pendingIdle ?? value.idleOnly, next))}
          />
        )}
      </ExplanationPopover>
    </div>
  )
}

function DiscSetPicker({
  selected,
  teamOption,
  choose,
  onEditing,
}: {
  teamOption: ReactNode
  selected?: DiscSetSelection
  choose: (sets?: DiscSetSelection) => void
  onEditing?: (incomplete: boolean) => void
}) {
  const en = useI18n().locale === 'en'
  const { driveDiscSetName } = useEntityLocalization()
  const [size, setSize] = useState(selected?.length ?? 2)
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
            <span>{names.get(ids[i] ?? '') ?? (en ? 'Select' : '待选')}</span>
          </button>
        ))}
      </div>
      <div
        className="disc-set-picker__list"
        role="group"
        aria-label={en ? 'Available sets' : '可选套装'}
      >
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
