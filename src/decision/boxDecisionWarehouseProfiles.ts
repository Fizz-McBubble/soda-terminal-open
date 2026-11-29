import { boxDecisionProfileTemplates } from './boxDecisionProfileTemplates'
import { getCandidateWarehouseProfiles } from './boxDirectEvaluation'

export function getBoxDecisionWarehouseProfiles(agentIds: string[], availableSetIds: string[]) {
  return agentIds.flatMap((id) => {
    if (!Object.hasOwn(boxDecisionProfileTemplates, id))
      return getCandidateWarehouseProfiles([id], availableSetIds)
    const template = boxDecisionProfileTemplates[id]
    if (!template) return []
    const profile = structuredClone(template.profile)
    if (template.openSecondary !== null)
      profile.setPlans = [
        {
          pattern: '4+2',
          primarySets: [template.openSecondary],
          secondarySets: availableSetIds.filter((id) => id !== template.openSecondary),
        },
      ]
    return [profile]
  })
}
