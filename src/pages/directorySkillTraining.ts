import { firstTrainingGroup } from '../application/buildReadiness'
import { suggestedTrainingLevel } from '../application/developmentTrainingReference'
import { trainingSkillRank } from '../features/agentDevelopmentGolden/trainingOrder'
import type { AgentSkillTrainingStatus } from '../features/agentDevelopmentGolden/types'
import { presentationTargetLevel } from '../features/agentDevelopmentGolden/agentDevelopmentWorkbenchPresentation'
import type { DevelopmentDirectoryDecision } from '../application/publicDevelopmentDirectoryContract'
import type { RosterAgent } from '../assault/types'

export function projectDirectorySkillTraining(input: {
  agent: Pick<RosterAgent, 'skillLevels'> & Partial<Pick<RosterAgent, 'mindscape'>>
  decision?: DevelopmentDirectoryDecision
  ready?: boolean
}): {
  status: AgentSkillTrainingStatus
  nextTrainingSteps: string[]
  hasPrioritySkillGap: boolean
} {
  const all = input.decision?.skills ?? []
  const groups = input.decision?.skillPriorityGroups
  // Identify the priority group before projecting levels, exactly as in the workbench.
  const focus = firstTrainingGroup(all, groups)
  const skills = (input.ready ? [...focus] : all).map((skill) => ({
    ...skill,
    inFocus: focus.has(skill),
    targetLevel: suggestedTrainingLevel(skill, input.agent.mindscape),
  }))
  const targeted = skills.filter((skill) => skill.targetLevel !== null)
  if (!targeted.length)
    return { status: 'no-target', nextTrainingSteps: [], hasPrioritySkillGap: false }
  const knownGaps = targeted
    .filter((skill) => {
      const current = input.agent.skillLevels[skill.key]
      return current !== null && current !== undefined && current < skill.targetLevel!
    })
    .sort((left, right) => trainingSkillRank(left, groups) - trainingSkillRank(right, groups))
  const hasUnknown = targeted.some((skill) => {
    const current = input.agent.skillLevels[skill.key]
    return current === null || current === undefined
  })
  return {
    hasPrioritySkillGap: knownGaps.some((skill) => skill.inFocus),
    status: hasUnknown
      ? 'unknown'
      : skills.some((skill) => skill.targetLevel === null)
        ? 'target-unknown'
        : knownGaps.length
          ? 'has-gaps'
          : 'complete',
    nextTrainingSteps: knownGaps.map(
      (skill) =>
        `${skill.label} ${input.agent.skillLevels[skill.key]} → ${
          skill.targetType === 'minimum_reference'
            ? `≥${skill.minimumReference ?? skill.targetLevel}`
            : skill.recommended
              ? presentationTargetLevel(skill.recommended)
              : String(skill.targetLevel)
        }级`,
    ),
  }
}
