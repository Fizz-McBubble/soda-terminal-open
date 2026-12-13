import { supportsPotentialImage } from '../assault/agentCapabilities'
import { inspectSkillInvestments } from '../decision/accountSkillInvestmentSummary'
import type { DashboardAgent } from './dashboardPresentation'

// Only a complete loadout can require the full skill and potential rules.
export function hasInvestmentGap(agent: DashboardAgent) {
  const { knownGapCount, unknownCount } = inspectSkillInvestments(agent)
  if (knownGapCount > 0 || unknownCount > 0) return true
  if (!supportsPotentialImage(agent.agentId)) return false
  const value = agent.potentialImage
  return typeof value !== 'number' || !Number.isInteger(value) || value < 0 || value > 6
}
