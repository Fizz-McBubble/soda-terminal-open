import type { RosterAgent } from '../assault/types'
import type { CoreWarehouse } from '../accounts/coreFlow'
import { buildReadinessTargets, readinessPanelForMetrics } from '../application/buildReadiness'
import { developmentBuildContext } from '../application/developmentBuildContext'
import { getPlayerBuildTargetPanel } from '../gameDataPacks/currentPlayerDevelopmentGuidance33'
import { getCurrentBuildTargetPanel } from '../gameDataPacks/currentBuildAuthority'
import type { CandidateWarehousePlan } from '../optimizer/candidateWarehouseSolver'
import { createAgentDevelopmentPanelProjection } from '../pages/agentDevelopmentPanelProjection'
import { scoreGraduationPanelTargets } from './graduationPanelTargets'
import type { DevelopmentComparisonParameters } from './developmentValueBenchmark'

export function personalCandidatePanel(
  agent: RosterAgent,
  plan: CandidateWarehousePlan,
  parameters?: DevelopmentComparisonParameters,
) {
  const discs = plan.loadouts[0]?.discs.map((x) => x.disc) ?? []
  const engine = parameters?.wEngine
  return createAgentDevelopmentPanelProjection({
    agent: { ...agent, potentialImage: parameters?.potential ?? agent.potentialImage },
    discs,
    candidateDiscIds: discs.map((d) => d.id),
    planWEngine: engine ? { ...engine, id: engine.engineId } : undefined,
  }).result
}

// A guide checkpoint is a soft ordering within the same personal comparison.
// Stop rewarding excess at the chosen line. Actual damage and build-specific
// secondary priorities decide ties. A missing panel never becomes a zero.
export function personalGoalOrder(
  warehouse: CoreWarehouse,
  agentId: string,
  parameters?: DevelopmentComparisonParameters,
) {
  const goal = parameters?.warehouseFit?.goal
  const agent = warehouse.roster.agents.find((a) => a.agentId === agentId)
  if (!goal || !agent?.owned) return
  const engine = parameters.wEngine
  const context = {
    ...developmentBuildContext(agent),
    memberIds: parameters.independentDirection?.team?.memberIds,
  }
  const panel = engine
    ? getPlayerBuildTargetPanel(agentId, {
        ...context,
        engineId: engine.engineId,
        engineRefinement: engine.refinement,
      })
    : getCurrentBuildTargetPanel(agentId, context)
  if (!panel?.value || panel.status === 'missing' || 'cultivationReference' in Object(panel.value))
    return
  const checkpoints = buildReadinessTargets(agentId, panel)
  const cache = new Map<CandidateWarehousePlan, number | null>()
  function score(plan: CandidateWarehousePlan) {
    if (cache.has(plan)) return cache.get(plan)
    const sheet = personalCandidatePanel(agent!, plan, parameters)
    const end =
      sheet.status === 'ok' ? scoreGraduationPanelTargets(sheet.values, panel?.value) : null
    const ready =
      goal === 'ready' && end ? readinessPanelForMetrics(end.metrics, checkpoints) : null
    const value = (ready ? scoreGraduationPanelTargets(sheet.values, ready) : end)?.score ?? null
    cache.set(plan, value)
    return value
  }
  return (a: CandidateWarehousePlan, b: CandidateWarehousePlan) => {
    const x = score(a),
      y = score(b)
    return x == null || y == null ? 0 : y - x
  }
}
