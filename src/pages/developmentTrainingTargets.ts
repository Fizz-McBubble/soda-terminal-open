import type { RosterAgent } from '../assault/types'
import { suggestedTrainingLevel } from '../application/developmentTrainingReference'
import { selectDevelopmentSkillTargets } from '../application/developmentSkillTargetSelection'
import type { DevelopmentWorkbenchEquipmentDecision } from '../application/publicDevelopmentWorkbenchPresentation'
import { resolveSkillInvestmentMaterialBudget } from '../calculation/skillInvestmentMaterialBudget'
import { resolveSkillInvestmentMindscapeBonus } from '../decision/skillInvestmentProjection'
import type { GoldenWorkbenchData } from '../features/agentDevelopmentGolden/types'

// Initial load and the period between a committed edit and the panel refresh
// must use the same effective goals and the same paid upgrade rows.
export function developmentTrainingTargets(
  agent: RosterAgent,
  recommendation: Pick<
    DevelopmentWorkbenchEquipmentDecision['skillRecommendation'],
    'skills' | 'priorityGroups'
  >,
  potentialReference: GoldenWorkbenchData['graduation']['potentialSkillReference'],
  potential = agent.potentialImage,
) {
  const { skills, priorityGroups } = recommendation
  const targets = selectDevelopmentSkillTargets({
    potential,
    mindscape: agent.mindscape,
    skills,
    potentialReference,
  }).skills
  const bonus = resolveSkillInvestmentMindscapeBonus(agent.mindscape)
  return {
    skills: skills.map((skill, index) => ({
      ...skill,
      materialBudget: resolveSkillInvestmentMaterialBudget({
        agentId: agent.agentId,
        skill: skill.key,
        currentLevel: agent.skillLevels[skill.key],
        targetLevel: suggestedTrainingLevel(targets[index], agent.mindscape),
        effectiveLevelBonus: bonus,
      }),
    })),
    skillPriority: skills.filter((skill) => skill.priority).map((skill) => skill.label),
    skillPriorityGroups: priorityGroups.map((group) =>
      group.map((key) => skills.find((skill) => skill.key === key)?.label ?? key),
    ),
  }
}
