import type { TargetTeamEquipmentParameterSelection as Selection } from '../application/calculationQueryContract'
import type { FitDraft } from '../features/agentDevelopmentGolden/warehouseFitDraft'

export function editMemberDiscFit(selection: Selection, agentId: string, fit: FitDraft): Selection {
  const sets = fit.sets
  const byAgent = { ...selection.discFit?.byAgent }
  if (sets) byAgent[agentId] = sets
  else delete byAgent[agentId]
  const secondarySetIdsByAgent = { ...selection.discFit?.secondarySetIdsByAgent }
  if (fit.secondarySetIds?.length && sets?.length === 1)
    secondarySetIdsByAgent[agentId] = fit.secondarySetIds
  else delete secondarySetIdsByAgent[agentId]
  const mainStatsByAgent = { ...selection.discFit?.mainStatsByAgent }
  if (fit.mainStats) mainStatsByAgent[agentId] = fit.mainStats
  else delete mainStatsByAgent[agentId]
  const hasSecondary = Object.keys(secondarySetIdsByAgent).length > 0
  const hasMainStats = Object.keys(mainStatsByAgent).length > 0
  const discFit =
    fit.idleOnly || Object.keys(byAgent).length || hasSecondary || hasMainStats
      ? {
          byAgent,
          idleOnly: fit.idleOnly,
          ...(hasSecondary ? { secondarySetIdsByAgent } : {}),
          ...(hasMainStats ? { mainStatsByAgent } : {}),
        }
      : undefined
  return { ...selection, discFit }
}
