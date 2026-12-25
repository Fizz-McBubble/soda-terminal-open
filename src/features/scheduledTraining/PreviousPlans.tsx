import { useState } from 'react'
import { catalog, conditionLabels } from '../backupReader/savedConditions'
import { scheduledAgents } from './scheduledAgents'
import { coreNames, materialLabels, moves, skillNames } from './trainingBudget'
import type { SavedPreview } from './previewValues'

export function PreviousPlans({ plans, en }: { plans: SavedPreview[]; en: boolean }) {
  const { name, conditions } = conditionLabels(en ? 'en' : 'zh-CN')
  const [selection, choose] = useState('')
  const options = plans.map(({ version, phase, agentId, plan }) => {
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
  return (
    <details className="previous-preview">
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
                  ? 'Released. Check the current guide before using this plan.'
                  : '已实装。请按当前养成资料复核这份预案。'
                : en
                  ? 'Schedule changed. This is a read-only snapshot.'
                  : '原排期已变更，仅供回看。'}
            </p>
            <strong>
              Lv. {targets.cap} · {en ? 'Core' : '核心技'} {coreNames[targets.core]}
            </strong>
            <p>
              {moves
                .map((key) => skillNames[key][en ? 1 : 0] + ' ' + targets.skills[key])
                .join(' · ')}
            </p>
            {owned.length > 0 && (
              <p>
                {en ? 'Stock when saved' : '保存时库存'} ·{' '}
                {owned
                  .map(
                    ([id, v]) =>
                      (id === 'xp'
                        ? en
                          ? 'Agent EXP'
                          : '代理人经验'
                        : materialLabels[id]?.[en ? 1 : 0]) +
                      ' ' +
                      v,
                  )
                  .join(' · ')}
              </p>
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
          {en
            ? 'Read only. No equipment or saved builds were changed.'
            : '仅供回看，未占用装备或改动正式方案。'}
        </p>
      </div>
    </details>
  )
}
