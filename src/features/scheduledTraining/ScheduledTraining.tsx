import { resolvePreviewDefaults } from './previewValues'
import { useMemo, useState, useRef, type ComponentType } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import type { Assets } from '../backupReader/localAssets'
import type { TrialProps } from './TeamTrial'
import {
  blankPlan,
  loadPreview,
  previewRevision,
  readPreview,
  savePreview,
  type SavedPreview,
  type ScheduledPlan,
  type TrialPlacement,
} from './scheduledPlan'
import { ArrowUpRight } from 'lucide-react'
import { activeReleaseOfficialEventUrl } from '../../gameDataPacks/active/currentReleaseIdentities'
import type { ScheduledAgent } from './scheduledAgents'
import {
  getTrainingSource,
  moves,
  coreNames,
  skillNames,
  materialLabels,
  shortfall,
  trainingBudget,
  type TrainingTargets,
} from './trainingBudget'

export type TrainingProps = {
  agent: ScheduledAgent
  en: boolean
  backup?: Assets
  accountId?: string | null
  team?: boolean
  visible?: boolean
  Trial?: ComponentType<TrialProps> | null
  trialError?: boolean
  changeTeam?: (team: boolean) => void
}

export function ScheduledTraining({
  agent,
  en,
  backup,
  accountId = null,
  team = false,
  visible = true,
  Trial,
  trialError,
  changeTeam,
}: TrainingProps) {
  const live = useLiveQuery(async () => {
    if (!accountId || backup) return null
    try {
      return await loadPreview(accountId, agent)
    } catch {
      return 'invalid' as const
    }
  }, [accountId, agent.stableId, agent.version, agent.phase, backup])
  const file = useMemo(
    () => (backup ? readPreview(agent, backup.preferences ?? []) : null),
    [agent, backup],
  )
  const saved = backup ? file : accountId ? live : null
  const base = saved === 'invalid' ? null : (saved ?? null)
  const [edit, setEdit] = useState<{ original: SavedPreview | null; plan: ScheduledPlan } | null>(
    null,
  )
  const [state, setState] = useState<'idle' | 'saving' | 'saved' | 'error' | 'conflict'>('idle')
  const lastTrial = useRef<{ choices: ScheduledPlan['team']; placements: TrialPlacement[] } | null>(
    null,
  )
  const initial = useMemo(() => blankPlan(agent), [agent])
  const previous = edit ? edit.original : base
  const restored = useMemo(() => (base ? resolvePreviewDefaults(base) : initial), [base, initial])
  const plan = edit?.plan ?? restored
  const conflict =
    state === 'conflict' || (edit && JSON.stringify(edit.original) !== JSON.stringify(base))
  const sourceChanged = previous && previewRevision(agent) !== previous.source
  const canSave = accountId && !backup && saved !== 'invalid' && !!getTrainingSource(agent)
  const invalid = Object.values(plan.stock).some((v) => shortfall(0, v) === 'invalid')
  const pending = state === 'saving'
  const update = (next: ScheduledPlan) => {
    if (pending) return
    setEdit({ original: previous, plan: next })
    setState('idle')
  }
  async function save() {
    if (!accountId || !canSave || pending || invalid || conflict) return
    setState('saving')
    try {
      await savePreview(
        accountId,
        agent,
        previous,
        plan,
        lastTrial.current?.choices === plan.team
          ? lastTrial.current.placements
          : plan.team === restored.team
            ? (previous?.placements ?? [])
            : [],
      )
      setEdit(null)
      setState('saved')
    } catch (e) {
      setState(
        e instanceof Error && ['preview_account_changed', 'preview_changed'].includes(e.message)
          ? 'conflict'
          : 'error',
      )
    }
  }
  if (accountId && !backup && saved === undefined)
    return (
      <div className="scheduled-training__wait" role="status">
        {en ? 'Opening preview…' : '正在打开前瞻…'}
      </div>
    )
  const message =
    saved === 'invalid'
      ? en
        ? 'The saved preview could not be read. It has been preserved.'
        : '原预案暂时无法读取，已保留，当前仅预览。'
      : conflict
        ? en
          ? 'The account or plan changed. Your edits have not replaced it.'
          : '账户或预案已更新，当前修改未覆盖原记录。'
        : state === 'error'
          ? en
            ? 'Could not save. Your edits are still here.'
            : '未能保存，当前修改仍在。'
          : sourceChanged
            ? en
              ? 'Source updated. Review costs and gear against the new data.'
              : '预载资料已更新，请复核材料和选盘条件。'
            : state === 'saved'
              ? en
                ? 'Preview saved locally. Equipped gear is unchanged.'
                : '已保存本机预案，装备保持不变。'
              : backup && base
                ? en
                  ? 'Saved preview from this backup · Read only'
                  : '已读取备份中的预案 · 仅预览'
                : invalid && canSave
                  ? en
                    ? 'Enter whole numbers for stock before saving.'
                    : '已有数量需填非负整数或留空，才能保存。'
                  : ''
  return (
    <>
      {(accountId || backup) && (
        <div className="scheduled-sections" role="group" aria-label={en ? 'Preview' : '前瞻'}>
          <button type="button" aria-pressed={!team} onClick={() => changeTeam?.(false)}>
            {en ? 'Materials' : '材料预估'}
          </button>
          <button type="button" aria-pressed={team} onClick={() => changeTeam?.(true)}>
            {en ? 'Team' : '队伍试配'}
          </button>
          {canSave &&
            (conflict ? (
              <button
                type="button"
                className="scheduled-save"
                onClick={() => {
                  setEdit(null)
                  setState('idle')
                  lastTrial.current = null
                }}
              >
                {en ? 'Reload saved' : '重读已存预案'}
              </button>
            ) : (
              <button
                type="button"
                className="scheduled-save"
                disabled={pending || invalid}
                onClick={save}
              >
                {pending
                  ? en
                    ? 'Saving…'
                    : '保存中…'
                  : base
                    ? en
                      ? 'Update plan'
                      : '更新预案'
                    : en
                      ? 'Save plan'
                      : '保存预案'}
              </button>
            ))}
        </div>
      )}
      {message && (
        <p className="scheduled-note" role="status">
          {message}
        </p>
      )}
      <div hidden={team} className="scheduled-section" inert={pending}>
        <MaterialEstimate en={en} agent={agent} plan={plan} update={update} />
      </div>
      {team && (
        <div className="scheduled-section" inert={pending}>
          {Trial ? (
            <Trial
              en={en}
              agent={agent}
              active={visible}
              accountId={accountId}
              backup={backup}
              choices={plan.team}
              update={(next) => update({ ...plan, team: next })}
              previous={previous?.placements}
              snapshotRef={lastTrial}
            />
          ) : (
            <div role="status" className="scheduled-training__wait">
              {trialError ? (
                <button className="button" type="button" onClick={() => changeTeam?.(true)}>
                  {en ? 'Retry' : '重试'}
                </button>
              ) : en ? (
                'Checking inventory…'
              ) : (
                '正在核对仓库…'
              )}
            </div>
          )}
        </div>
      )}
    </>
  )
}
function MaterialEstimate({
  agent,
  en,
  plan,
  update,
}: TrainingProps & { plan: ScheduledPlan; update: (plan: ScheduledPlan) => void }) {
  const data = getTrainingSource(agent)
  const { targets, stock } = plan
  const setTargets = (next: TrainingTargets) => update({ ...plan, targets: next })
  const setStock = (next: ScheduledPlan['stock']) => update({ ...plan, stock: next })
  const budget = data && trainingBudget(data, targets)
  const fmt = (n: number) => n.toLocaleString(en ? 'en-US' : 'zh-CN')
  if (!budget || !data)
    return (
      <p role="status" className="scheduled-training__wait">
        {en
          ? 'The material list is being checked. Estimates are unavailable.'
          : '正在核对材料，暂不显示预估数量。'}
      </p>
    )
  const rows = [{ itemId: 'xp', quantity: budget.xp }, ...budget.totals]
  return (
    <div className="scheduled-training__body">
      <div className="scheduled-training__source">
        <span>{en ? 'Pre-download data · Subject to change' : '预载资料 · 实装前可能调整'}</span>
        <a href={activeReleaseOfficialEventUrl} target="_blank" rel="noreferrer">
          {en ? 'Announcement' : '官方预告'}
          <ArrowUpRight size={13} aria-hidden="true" />
        </a>
      </div>
      <fieldset className="scheduled-training__targets">
        <legend>{en ? 'From a new Agent' : '从新获得的角色开始'}</legend>
        <label>
          {en ? 'Level' : '等级'}
          <select
            value={targets.cap}
            onChange={(e) => setTargets({ ...targets, cap: Number(e.target.value) })}
          >
            {[10, 20, 30, 40, 50, 60].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <label>
          {en ? 'Core' : '核心技'}
          <select
            value={targets.core}
            onChange={(e) => setTargets({ ...targets, core: Number(e.target.value) })}
          >
            {coreNames.map((name, i) => (
              <option key={name} value={i}>
                {name}
              </option>
            ))}
          </select>
        </label>
        {moves.map((key) => (
          <label key={key}>
            {skillNames[key][en ? 1 : 0]}
            <select
              value={targets.skills[key]}
              onChange={(e) =>
                setTargets({
                  ...targets,
                  skills: { ...targets.skills, [key]: Number(e.target.value) },
                })
              }
            >
              {Array.from({ length: 12 }, (_, i) => (
                <option key={i + 1} value={i + 1}>
                  {i + 1}
                </option>
              ))}
            </select>
          </label>
        ))}
      </fieldset>
      <p>
        {en
          ? 'Costs are added independently. Skill levels exclude Mindscape bonuses.'
          : '各项可分开备料。技能按基础等级计算，不含影画赠级。'}
      </p>
      <table>
        <caption>
          {en
            ? 'Enter what you have to see what’s missing. Blank means unknown.'
            : '填入已有数量查看缺口，留空只看需求。'}
        </caption>
        <thead>
          <tr>
            <th scope="col">{en ? 'Material' : '材料'}</th>
            <th scope="col">{en ? 'Need' : '需求'}</th>
            <th scope="col">{en ? 'Owned' : '已有'}</th>
            <th scope="col">{en ? 'Missing' : '还差'}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ itemId, quantity }) => {
            const label =
              itemId === 'xp'
                ? en
                  ? 'Agent EXP'
                  : '代理人经验'
                : materialLabels[itemId]![en ? 1 : 0]
            const value = stock[itemId] ?? ''
            const diff = shortfall(quantity, value)
            return (
              <tr key={itemId}>
                <th scope="row">{label}</th>
                <td>{fmt(quantity)}</td>
                <td>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={15}
                    autoComplete="off"
                    aria-label={(en ? 'Owned · ' : '已有 · ') + label}
                    aria-invalid={diff === 'invalid'}
                    value={value}
                    placeholder="—"
                    onChange={(e) => setStock({ ...stock, [itemId]: e.target.value })}
                  />
                </td>
                <td className={diff === 0 ? 'is-enough' : ''}>
                  {diff === 'invalid'
                    ? en
                      ? 'Invalid'
                      : '需整数'
                    : diff === null
                      ? '—'
                      : diff === 0
                        ? en
                          ? 'Ready'
                          : '已备齐'
                        : fmt(diff)}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
      <footer>
        {en
          ? 'Checked ' + data.reviewedOn + '. This estimate does not affect live training.'
          : '核对于 ' + data.reviewedOn + '。预估不会改变正式养成计划。'}
      </footer>
    </div>
  )
}
