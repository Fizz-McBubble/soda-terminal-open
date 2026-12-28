import { useState } from 'react'
import { Bookmark, Layers } from 'lucide-react'
import { saveDiscSetGoal } from '../../accounts/discSetGoal'
import { ExplanationPopover } from '../../components/ExplanationPopover'
import { VisualEntityImage } from '../../components/VisualEntityImage'
import { useEntityLocalization } from '../../i18n/entityDictionary'
import { useAppLocale } from '../../i18n/useAppLocale'
import { currentDriveDiscRecommendationCatalog as sets } from '../../gameDataPacks/currentDriveDiscRecommendationCatalog'
import {
  panelMinimumSchema,
  type PanelMinimum,
  type DiscSetSelection,
} from '../../accounts/developmentComparisonParametersSchema'
import { discTwoPieceGroups } from './discTwoPieceGroups'
import { WarehouseFitMainStats } from './WarehouseFitMainStats'
import { discGoal, preferenceKey, preferenceOf, type DiscGoal } from '../../accounts/discPreference'
import { fitChanged, type FitDraft } from './warehouseFitDraft'
import './WarehouseFitControls.css'

import { minimumLabels, minimumText, type FitTab } from './personalFitFeedback'
type MinimumStat = PanelMinimum['stat']
const minimumStats = Object.keys(minimumLabels) as MinimumStat[]

export function WarehouseFitControls({
  value,
  change,
  disabled,
  team = false,
  agentId,
  goal,
  collection,
  onEditing,
  preferredTab,
}: {
  value: FitDraft
  change: (draft: FitDraft) => void
  disabled: boolean
  team?: boolean
  agentId?: string
  collection?: DiscGoal
  goal?: { accountId: string; agentId: string; target?: DiscGoal }
  preferredTab?: FitTab
  onEditing?: (incomplete: boolean) => void
}) {
  const en = useAppLocale() === 'en'
  const { driveDiscSetName } = useEntityLocalization()
  const [open, setOpen] = useState(false)
  const [revision, close] = useState(0)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(false)
  const target = discGoal(value)
  const pinned = !!goal?.target && preferenceKey(value) === preferenceKey(preferenceOf(goal.target))
  const clear = pinned || !target
  const goalLabel = en
    ? clear
      ? 'Remove collection target'
      : 'Keep discs for this setup'
    : clear
      ? '取消留盘目标'
      : '将这套设为留盘目标'
  const title = en ? 'Disc preferences' : '选盘条件'
  const setSummary =
    value.sets?.length === 3
      ? '2+2+2'
      : value.secondarySetIds?.length
        ? en
          ? '4+2 (' + value.secondarySetIds.length + ' options)'
          : '4+2（' + value.secondarySetIds.length + '选一）'
        : value.sets?.length === 2
          ? '4+2'
          : value.sets
            ? en
              ? '4 + Auto'
              : '4 + 自动'
            : ''
  const slots = Object.keys(value.mainStats ?? {}).filter(
    (slot) => value.mainStats?.[slot as '4' | '5' | '6']?.length,
  )
  const summary = [
    setSummary,
    value.panelMinimum && minimumText(value.panelMinimum, en),
    slots.length && (en ? 'Main ' : '主词条 ') + slots.join('/'),
    value.idleOnly && (team ? (en ? 'Team idle' : '全队限闲置') : en ? 'Idle only' : '仅闲置'),
  ]
    .filter(Boolean)
    .join(' · ')
  const label = title + ' · ' + (summary || (en ? 'Auto' : '自动'))
  const names = [...(value.sets ?? []), ...(value.secondarySetIds ?? [])].map((id) =>
    driveDiscSetName(id, sets.find((s) => s.id === id)?.name ?? id),
  )
  function commit(draft: FitDraft) {
    setOpen(false)
    close((n) => n + 1)
    onEditing?.(false)
    if (!disabled && fitChanged(draft, value)) change(draft)
  }
  return (
    <div className="warehouse-fit" role="group" aria-label={title}>
      <ExplanationPopover
        variant="button"
        title={title}
        label={label}
        triggerIcon={<Layers size={15} aria-hidden="true" />}
        triggerAriaLabel={[label, ...names].join(' · ')}
        className="disc-set-picker"
        disabled={disabled || saving}
        closeSignal={revision}
        onOpenChange={(visible) => {
          setOpen(visible)
          onEditing?.(visible)
        }}
      >
        {open && (
          <DiscFitEditor
            key={JSON.stringify([agentId, goal?.accountId, value])}
            value={value}
            team={team}
            preferredTab={preferredTab}
            agentId={agentId ?? goal?.agentId}
            collection={collection}
            disabled={disabled}
            commit={commit}
          />
        )}
      </ExplanationPopover>
      {goal && (target || goal.target) && (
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
                goal.target,
                clear ? undefined : target,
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
                : !target
                  ? 'Untrack'
                  : 'Track'
              : pinned
                ? '已留盘'
                : !target
                  ? '取消留盘'
                  : '留盘'}
        </button>
      )}
      {error && <span role="alert">{en ? 'Refresh and retry.' : '请刷新后重试'}</span>}
    </div>
  )
}

function DiscFitEditor({
  value,
  team,
  agentId,
  collection,
  preferredTab,
  disabled,
  commit,
}: {
  value: FitDraft
  team: boolean
  agentId?: string
  collection?: DiscGoal
  preferredTab?: FitTab
  disabled: boolean
  commit: (draft: FitDraft) => void
}) {
  const en = useAppLocale() === 'en'
  const { driveDiscSetName } = useEntityLocalization()
  const [tab, setTab] = useState<FitTab>(
    (!team && (preferredTab ?? (value.panelMinimum && 'minimum'))) ||
      (!value.sets && value.mainStats ? 'main' : 'sets'),
  )
  const [stat, setStat] = useState<MinimumStat>(value.panelMinimum?.stat ?? 'hp')
  const [amount, setAmount] = useState(value.panelMinimum?.value.toString() ?? '')
  const rate = stat === 'critRate'
  const minimum = panelMinimumSchema.safeParse({ stat, value: Number(amount) })
  const invalid = !!amount && (!minimum.success || !/^\d+(\.\d)?$/.test(amount))
  const [idleOnly, setIdle] = useState(value.idleOnly)
  const [mainStats, setMain] = useState(value.mainStats)
  const [triple, setTriple] = useState(value.sets?.length === 3)
  const [ids, setIds] = useState<string[]>(value.sets ?? [])
  const [cursor, focus] = useState(value.sets?.length === 1 ? 1 : 0)
  const [pool, setPool] = useState<string[]>(
    value.secondarySetIds ?? (value.sets?.length === 2 ? [value.sets[1]] : []),
  )
  const names = new Map(sets.map((s) => [s.id, driveDiscSetName(s.id, s.name)]))
  const pairing = !triple && cursor === 1
  const groups = pairing ? discTwoPieceGroups(ids[0]) : []
  const incomplete = triple && [0, 1, 2].some((i) => !ids[i])
  const chosen: DiscSetSelection | undefined = triple
    ? incomplete
      ? undefined
      : [ids[0]!, ids[1]!, ids[2]!]
    : !ids[0]
      ? undefined
      : pool.length === 1
        ? [ids[0], pool[0]!]
        : [ids[0]]
  const draft: FitDraft = {
    idleOnly,
    sets: chosen,
    secondarySetIds: !triple && pool.length > 1 ? pool : undefined,
    mainStats,
    ...(minimum.success && !team ? { panelMinimum: minimum.data } : {}),
  }
  function replace(next?: DiscGoal) {
    const fit = preferenceOf(next)
    setTriple(fit.sets?.length === 3)
    setIds(fit.sets ?? [])
    setPool(fit.secondarySetIds ?? (fit.sets?.length === 2 ? [fit.sets[1]] : []))
    setMain(fit.mainStats)
    focus(0)
  }
  function toggle(ids: string[]) {
    const next = ids.every((id) => pool.includes(id))
      ? pool.filter((id) => !ids.includes(id))
      : [...new Set([...pool, ...ids])]
    if (next.length <= 12) setPool(next)
  }
  function pick(id: string) {
    if (pairing) {
      toggle([id])
      return
    }
    if (!triple) {
      setIds([id])
      setPool(pool.filter((v) => v !== id))
      focus(1)
      return
    }
    const next = [...ids]
    next[cursor] = id
    setIds(next)
    const empty = [0, 1, 2].find((i) => !next[i])
    if (empty !== undefined) focus(empty)
  }
  const tracked = collection && discGoal(preferenceOf(collection))
  return (
    <div className="disc-set-picker__content" lang={en ? 'en' : 'zh-CN'}>
      <div className="disc-set-picker__head">
        <div className="disc-set-picker__modes">
          <button type="button" aria-pressed={tab === 'sets'} onClick={() => setTab('sets')}>
            {en ? 'Sets' : '套装'}
            {ids.length ? ' ✓' : ''}
          </button>
          <button type="button" aria-pressed={tab === 'main'} onClick={() => setTab('main')}>
            {en ? 'Main stats' : '主词条'}
            {mainStats ? ' ✓' : ''}
          </button>
          {!team && (
            <button
              type="button"
              aria-pressed={tab === 'minimum'}
              onClick={() => setTab('minimum')}
            >
              {en ? 'Stat minimum' : '面板下限'}
              {amount ? (invalid ? ' !' : ' ✓') : ''}
            </button>
          )}
        </div>
        {tracked &&
          (incomplete || preferenceKey(preferenceOf(tracked)) !== preferenceKey(draft)) && (
            <button
              type="button"
              className="disc-set-picker__auto"
              onClick={() => replace(tracked)}
            >
              {en ? 'Use personal target' : '沿用个人留盘'}
            </button>
          )}
      </div>
      {tab === 'minimum' ? (
        <div className="disc-fit-minimum">
          <div className="disc-set-picker__modes">
            {minimumStats.map((key) => (
              <button
                type="button"
                key={key}
                aria-pressed={stat === key}
                onClick={() => {
                  if (stat !== key) {
                    setStat(key)
                    setAmount('')
                  }
                }}
              >
                {minimumLabels[key][en ? 1 : 0]}
              </button>
            ))}
          </div>
          <label>
            {minimumLabels[stat][en ? 1 : 0]} ≥
            <input
              type="text"
              inputMode={rate ? 'decimal' : 'numeric'}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              aria-invalid={invalid}
              placeholder={en ? 'No limit' : '不限'}
            />
            {rate ? '%' : ''}
          </label>
          {invalid && (
            <span role="alert">
              {rate
                ? en
                  ? 'Enter 0.1–999.9% with up to one decimal.'
                  : '请输入 0.1 到 999.9，最多一位小数。'
                : en
                  ? 'Enter a whole number from 1 to 999999.'
                  : '请输入 1 到 999999 的整数。'}
            </span>
          )}
          <span>
            {en
              ? 'Filters personal candidates by one out-of-combat stat. Leave blank for no minimum. Does not affect team builds or disc retention.'
              : '按一项局外属性筛选本次个人候选。留空不限，不影响队伍配装和留盘。'}
          </span>
        </div>
      ) : tab === 'main' ? (
        <WarehouseFitMainStats agentId={agentId} value={mainStats} change={setMain} />
      ) : (
        <>
          <div className="disc-set-picker__head">
            <div className="disc-set-picker__modes">
              {[false, true].map((isTriple) => (
                <button
                  type="button"
                  key={String(isTriple)}
                  aria-pressed={isTriple === triple}
                  onClick={() => {
                    if (triple !== isTriple) {
                      setTriple(isTriple)
                      setIds([])
                      setPool([])
                      focus(0)
                    }
                  }}
                >
                  {isTriple ? '2+2+2' : '4+2'}
                </button>
              ))}
            </div>
            <button
              type="button"
              className="disc-set-picker__auto"
              onClick={() => {
                setTriple(false)
                setIds([])
                setPool([])
                focus(0)
              }}
            >
              {en ? 'Auto sets' : '自动选套装'}
            </button>
          </div>
          <div className="disc-set-picker__slots">
            {(triple ? [2, 2, 2] : [4, 2]).map((count, i) => (
              <button
                type="button"
                key={i}
                aria-pressed={cursor === i}
                disabled={!triple && i === 1 && !ids[0]}
                onClick={() => focus(i)}
              >
                <b>{count}×</b>
                <span>
                  {!triple && i === 1
                    ? pool.length > 1
                      ? en
                        ? pool.length + ' options'
                        : pool.length + ' 套任选一套'
                      : (names.get(pool[0] ?? '') ?? (en ? 'Auto' : '自动'))
                    : (names.get(ids[i] ?? '') ?? (en ? 'Select' : '待选'))}
                </span>
              </button>
            ))}
          </div>
          {pairing && (
            <div className="disc-set-picker__two-pc-bar">
              <span>{en ? 'Choose up to 12 alternatives' : '可多选，最多 12 套'}</span>
              <div
                className="disc-set-picker__effect-groups"
                role="group"
                aria-label={en ? '2-piece effect groups' : '同效果 2 件套组'}
              >
                {groups.map((g) => (
                  <button
                    type="button"
                    key={g.key}
                    aria-pressed={g.setIds.every((id) => pool.includes(id))}
                    disabled={new Set([...pool, ...g.setIds]).size > 12}
                    onClick={() => toggle(g.setIds)}
                  >
                    {en ? g.enLabel : g.zhLabel}
                  </button>
                ))}
                {pool.length > 0 && (
                  <button type="button" onClick={() => setPool([])}>
                    {en ? 'Auto pair' : '自动配两件'}
                  </button>
                )}
              </div>
            </div>
          )}
          <div
            className="disc-set-picker__list"
            role="group"
            aria-label={en ? 'Available sets' : '可选套装'}
          >
            {sets.map((set) => {
              const pressed = pairing ? pool.includes(set.id) : ids[cursor] === set.id
              const disabledSet = pairing
                ? set.id === ids[0] || (!pressed && pool.length >= 12)
                : triple && ids.includes(set.id) && !pressed
              return (
                <button
                  type="button"
                  key={set.id}
                  aria-label={names.get(set.id)}
                  aria-pressed={pressed}
                  disabled={disabledSet}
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
              )
            })}
          </div>
        </>
      )}
      <div className="disc-set-picker__head disc-fit-footer">
        <label className="warehouse-fit__idle">
          <input type="checkbox" checked={idleOnly} onChange={(e) => setIdle(e.target.checked)} />
          {team
            ? en
              ? 'Team: unequipped only'
              : '全队只用闲置盘'
            : en
              ? 'Unequipped only'
              : '只用闲置盘'}
        </label>
        <button
          type="button"
          className="disc-set-picker__auto"
          onClick={() => {
            replace()
            setIdle(false)
            setAmount('')
          }}
        >
          {en ? 'Reset all' : '重置全部'}
        </button>
        <button
          type="button"
          className="disc-fit-apply"
          disabled={disabled || incomplete || invalid}
          onClick={() => commit(draft)}
        >
          {invalid
            ? en
              ? 'Check minimum'
              : '请检查下限'
            : incomplete
              ? en
                ? 'Choose 3 sets'
                : '请选满三套'
              : team
                ? en
                  ? 'Apply to team'
                  : '应用到队伍'
                : en
                  ? 'Done'
                  : '完成'}
        </button>
      </div>
    </div>
  )
}
