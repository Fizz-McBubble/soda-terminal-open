import { PreviewCostChanges } from './PreviewCostChanges'
import { useState, type ReactNode } from 'react'
import { catalog, conditionLabels } from '../backupReader/savedConditions'
import { scheduledAgents } from './scheduledAgents'
import { coreNames, materialLabels, moves, skillNames } from './trainingBudget'
import type { SavedPreview } from './previewValues'

export function PreviousPlans({
  plans,
  en,
  teamLink,
}: {
  plans: SavedPreview[]
  en: boolean
  teamLink?: (agentIds: string[]) => ReactNode
}) {
  const { name, conditions } = conditionLabels(en ? 'en' : 'zh-CN')
  const [expanded, setExpanded] = useState(false)
  const [selection, choose] = useState('')
  const options = plans.map((row) => {
    const { version, phase, agentId, plan } = row
    const item = catalog.get(agentId)
    const upcoming = item ? null : scheduledAgents().find((a) => a.stableId === agentId)
    const title = item
      ? name(agentId)
      : upcoming
        ? en
          ? upcoming.englishName
          : upcoming.displayName
        : en
          ? 'Schedule unavailable'
          : '排期待核对'
    const phaseLabel = phase === 'phase_i' ? (en ? 'Phase 1' : '上半') : en ? 'Phase 2' : '下半'
    return {
      row,
      key: [version, phase, agentId].join(':'),
      label: title + ' · ' + version + ' ' + phaseLabel,
      title,
      agentId,
      item,
      plan,
    }
  })
  const current = options.find((option) => option.key === selection) ?? options[0]
  if (!current) return null
  const { agentId, title, item, plan } = current
  const { targets, team } = plan
  const owned = Object.entries(plan.stock).filter(([, n]) => n.trim())
  const multiple = options.length > 1
  const releasedTeam =
    item && team.members.every((m) => catalog.get(m.agentId)?.entityType === 'agent')
  const link = releasedTeam && teamLink?.(team.members.map((member) => member.agentId))
  return (
    <details className="previous-preview" onToggle={(e) => setExpanded(e.currentTarget.open)}>
      <summary>
        <strong>
          {en ? 'Saved previews' : '历史预案'}
          {multiple && ' (' + options.length + ')'}
        </strong>{' '}
        · {current.label}
      </summary>
      <div>
        {multiple && (
          <select
            aria-label={en ? 'View saved preview' : '查看历史预案'}
            value={current.key}
            onChange={(e) => choose(e.target.value)}
          >
            {options.map((option) => (
              <option key={option.key} value={option.key}>
                {option.label}
              </option>
            ))}
          </select>
        )}
        <div className="previous-preview__facts" key={current.key}>
          <div>
            <p>
              {item
                ? en
                  ? 'Released · Original training targets'
                  : '已实装 · 原养成目标'
                : en
                  ? 'Schedule changed. This is a read-only snapshot.'
                  : '原排期已变更，仅供回看。'}
            </p>
            <strong>
              Lv. {targets.cap} · {en ? 'Core' : '核心技'} {coreNames[targets.core]}
            </strong>
            <p className="previous-preview__items">
              {moves.map((key) => (
                <span key={key}>
                  {skillNames[key][en ? 1 : 0]} {targets.skills[key]}
                </span>
              ))}
            </p>
            {owned.length > 0 && (
              <>
                <strong>{en ? 'Stock when saved' : '保存时库存'}</strong>
                <p className="previous-preview__items">
                  {owned.map(([id, value]) => (
                    <span key={id}>
                      {id === 'xp'
                        ? en
                          ? 'Agent EXP'
                          : '代理人经验'
                        : materialLabels[id]?.[en ? 1 : 0]}{' '}
                      {value}
                    </span>
                  ))}
                </p>
              </>
            )}
            {expanded && item && (
              <PreviewCostChanges key={JSON.stringify(current.row)} row={current.row} en={en} />
            )}
          </div>
          <div>
            <strong>
              {team.idleOnly
                ? en
                  ? 'Idle discs only'
                  : '只用闲置盘'
                : en
                  ? 'All discs'
                  : '全部盘'}
            </strong>
            {team.members.map(
              (m) =>
                m.agentId && (
                  <div key={m.agentId} className="previous-preview__member">
                    <strong>
                      {m.agentId === agentId
                        ? title
                        : catalog.has(m.agentId)
                          ? name(m.agentId)
                          : en
                            ? 'Former teammate'
                            : '原队友'}
                    </strong>
                    {m.engine && (
                      <span>
                        {' '}
                        ·{' '}
                        {catalog.has(m.engine.engineId)
                          ? name(m.engine.engineId)
                          : en
                            ? 'Unknown W-Engine'
                            : '音擎待核对'}
                      </span>
                    )}
                    {m.preference &&
                      conditions(m.preference).map(({ label, value }) => (
                        <div key={label}>
                          {label} · {value}
                        </div>
                      ))}
                  </div>
                ),
            )}
          </div>
        </div>
        <p>
          {link ||
            (releasedTeam
              ? en
                ? 'Once you own all three, open this team in Team Loadouts on desktop to review changes.'
                : '集齐三人后，在电脑端「队伍配装」打开这支队伍，即可核对有变化的条件。'
              : en
                ? 'Read only. No equipment or saved builds were changed.'
                : '仅供回看，未占用装备或改动正式方案。')}
        </p>
      </div>
    </details>
  )
}
