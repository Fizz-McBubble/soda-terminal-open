import { useState } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { activeReleaseOfficialEventUrl } from '../../gameDataPacks/active/currentReleaseIdentities'
import type { ScheduledAgent } from './scheduledAgents'
import {
  getTrainingSource,
  moves,
  materialLabels,
  shortfall,
  trainingBudget,
  type TrainingTargets,
} from './trainingBudget'

const skillNames = {
  basic: ['普攻', 'Basic'],
  dodge: ['闪避', 'Dodge'],
  assist: ['支援', 'Assist'],
  special: ['特殊技', 'Special'],
  chain: ['连携技', 'Chain'],
}
const coreNames = ['—', 'A', 'B', 'C', 'D', 'E', 'F']

export function ScheduledTraining({ agent, en }: { agent: ScheduledAgent; en: boolean }) {
  const data = getTrainingSource(agent)
  const [targets, setTargets] = useState<TrainingTargets>({
    cap: 60,
    core: 6,
    skills: { basic: 1, dodge: 1, assist: 1, special: 1, chain: 1 },
  })
  const [stock, setStock] = useState<Record<string, string>>({})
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
          ? 'Checked ' +
            data.reviewedOn +
            '. Inputs apply to this estimate and never change your account.'
          : '核对于 ' + data.reviewedOn + '。填写内容仅用于本次预估，不改动账户。'}
      </footer>
    </div>
  )
}
