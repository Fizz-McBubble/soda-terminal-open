import type { AgentSummary } from './types'

export function trainingSkillRank(
  skill: { key?: string; label: string; priority: boolean },
  groups?: readonly (readonly string[])[],
) {
  if (!groups?.length) return skill.priority ? 0 : 1
  const rank = groups.findIndex(
    (group) =>
      group.includes(skill.label) || (skill.key !== undefined && group.includes(skill.key)),
  )
  return rank === -1 ? groups.length : rank
}

// A transparent account workflow order, not a damage gain or material-cost estimate.
// Keep ties in the existing directory order and never treat missing levels as gaps.
export function compareTrainingPriority(left: AgentSummary, right: AgentSummary) {
  return (
    Number(right.favorite) - Number(left.favorite) ||
    Number(Boolean(right.trainingContext?.inSavedTeam)) -
      Number(Boolean(left.trainingContext?.inSavedTeam)) ||
    Number(Boolean(right.trainingContext?.hasPrioritySkillGap)) -
      Number(Boolean(left.trainingContext?.hasPrioritySkillGap))
  )
}

export function trainingReason(agent: AgentSummary) {
  const context = agent.favorite
    ? '你已收藏这位角色'
    : agent.trainingContext?.inSavedTeam
      ? '已保存队伍的成员'
      : ''
  const isComplete = agent.skillStatus === 'complete'
  const isUnknown = agent.skillStatus === 'unknown'
  const isTargetUnknown = agent.skillStatus === 'target-unknown'
  const isNoTarget = agent.skillStatus === 'no-target'
  const gap = isComplete
    ? '技能已达到目标等级'
    : isUnknown
      ? '技能等级待录入'
      : isTargetUnknown
        ? '部分技能目标待确认'
        : isNoTarget
          ? '暂无特定升级推荐'
          : agent.trainingContext?.hasPrioritySkillGap
            ? '关键技能尚未练到目标'
            : '还有技能可补齐'
  return context ? `${context}，${gap}。` : `${gap}。`
}
