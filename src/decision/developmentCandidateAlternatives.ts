import { personalCandidatePanel } from './personalGoalOrder'
import { refineDevelopmentCandidates } from './developmentCandidateRefinement'
import { developmentCandidateEventObjective32 } from './developmentCandidateEventObjective32'
import { matchingInventory, specifiedPair, bindPair, matchesSpecifiedPair } from './warehouseFit'
import { candidateLoadoutMatchesSetPlan } from '../optimizer/candidateWarehouseAlternativeRanking'
import type { DevelopmentSearchDiagnostics } from './developmentSearchDiagnostics'
import type { DynamicObjectiveSearchStatus } from '../optimizer/dynamicObjectiveSearch'
import {
  createDevelopmentValueBenchmarkEvaluator,
  type DevelopmentValueBenchmarkEvaluator,
} from './developmentValueBenchmark'
import type { CurrentPlanningScenarioSelection32 } from '../application/publicPlanningScenarioContract'
import { searchDevelopmentDynamicCandidates } from './developmentDynamicSearch'
import {
  rankDevelopmentCandidates,
  type DevelopmentCandidateRanking,
  type DevelopmentCandidateRankingScope,
} from './developmentCandidateRanking'
import type { CoreWarehouse } from '../accounts/coreFlow'
import type { DriveDisc } from '../domain/schemas'
import type { DevelopmentComparisonParameters } from './developmentValueBenchmark'
import { candidatePanelInputForAgent } from '../optimizer/optimizeAccountBuildsPanelInput'
import {
  solveCandidateAgentAlternatives,
  solveCandidateWarehouse,
  type CandidateWarehousePlan,
} from '../optimizer/independentCandidateWarehouseSolver'
import {
  compileAgentBuildIntent,
  optimizerOptionsFromBuildIntent,
  type AgentIndependentBuildIntent,
} from './buildIntent'

export type DevelopmentCandidateSearch = {
  rankingMethod:
    | 'dynamic_objective'
    | 'source_and_local_refinement'
    | 'prepared_anomaly_settlement'
    | 'comparison_groups'
    | 'parameter_bound_unranked'
  rankingScopes?: DevelopmentCandidateRankingScope[]
  /** Per-candidate comparison group and actual sort basis; absent on older snapshots.
   * In candidateSearchByRank, candidateRank is rebound to the selected outer rank. */
  candidateRanking?: DevelopmentCandidateRanking
  /** Evidence from this search only; does not promote an incomplete objective. */
  diagnostics?: DevelopmentSearchDiagnostics
  status: 'not_run' | DynamicObjectiveSearchStatus
  nodes: number
  evaluations: number
  exactWithinDeclaredModel: boolean
  productionGameAccuracyCertified: false
}

export type DevelopmentCandidateAlternativesProjection =
  | {
      status: 'ready'
      baseline: DriveDisc[]
      candidates: CandidateWarehousePlan[]
      buildIntent: AgentIndependentBuildIntent
      gaps: string[]
      candidateSearch?: DevelopmentCandidateSearch
    }
  | {
      status: 'unavailable'
      baseline: []
      candidates: []
      buildIntent: AgentIndependentBuildIntent
      gaps: string[]
      candidateSearch?: DevelopmentCandidateSearch
    }

type DevelopmentCandidateAlternativesInput = {
  warehouse: CoreWarehouse
  developmentPriorityAgentIds: string[]
}

/** Read-only candidate comparison; candidate discs are not reserved before saving. */
export function projectDevelopmentCandidateAlternatives(
  input: DevelopmentCandidateAlternativesInput,
  agentId: string,
  parameters?: DevelopmentComparisonParameters,
  scenarioSelection?: CurrentPlanningScenarioSelection32,
  eventConditionDeclaration?: import('../calculation/reviewedTemplateEventConditions32').ReviewedTemplateEventConditionDeclaration32,
  evaluator: DevelopmentValueBenchmarkEvaluator = createDevelopmentValueBenchmarkEvaluator(),
): DevelopmentCandidateAlternativesProjection {
  const agent = input.warehouse.roster.agents.find((item) => item.agentId === agentId)
  const route = parameters?.independentDirection?.team
  if (
    route &&
    !route.memberIds.every((id) => {
      const member = input.warehouse.roster.agents.find((row) => row.agentId === id)
      return (
        member?.owned &&
        (member.mindscape ?? null) === route.mindscapeById[id] &&
        (member.potentialImage ?? null) === route.potentialById[id]
      )
    })
  )
    throw new Error('这套配装的阵容或养成条件已变化，请返回代理人养成重新选择。')
  const panelInput = candidatePanelInputForAgent(
    agent && parameters
      ? {
          ...agent,
          potentialImage: parameters.potential ?? agent.potentialImage,
          wEngineDetails: parameters.wEngine
            ? {
                id: parameters.wEngine.engineId,
                name: parameters.wEngine.engineId,
                level: parameters.wEngine.level,
                ascension: parameters.wEngine.ascension,
                refinement: parameters.wEngine.refinement,
              }
            : agent.wEngineDetails,
        }
      : agent,
  )
  const eventObjective = developmentCandidateEventObjective32({
    agent,
    panelInput,
    scenarioSelection,
    eventConditionDeclaration,
  })
  const compiled = compileAgentBuildIntent({
    agentId,
    independentDirection: parameters?.independentDirection,
    developmentPriorityAgentIds: input.developmentPriorityAgentIds,
    ...(panelInput
      ? {
          optimizerOptions: {
            panelInputsByAgent: { [agentId]: panelInput },
            ...(eventObjective
              ? {
                  effectiveCritObjectivesByAgent: { [agentId]: eventObjective },
                }
              : {}),
          },
        }
      : {}),
  })
  const fit = parameters?.warehouseFit
  const pair = specifiedPair(fit?.sets, fit?.secondarySetIds)
  const customMainStats = fit?.mainStats
  const hasCustomFit = Boolean(pair || customMainStats || fit?.panelMinimum)
  const buildIntent = hasCustomFit ? bindPair(compiled, pair, customMainStats) : compiled
  if (!agent?.owned)
    return {
      status: 'unavailable',
      baseline: [],
      candidates: [],
      buildIntent,
      gaps: ['请先将该代理人标记为已拥有。'],
    }

  const baselineIds = agent.equippedDiscIds ?? []
  const baseline = input.warehouse.discs
    .filter((disc) => baselineIds.includes(disc.id))
    .toSorted((left, right) => left.slot - right.slot)
  const warehouse = matchingInventory(input.warehouse, fit)
  let candidates = solveCandidateAgentAlternatives(
    warehouse.discs,
    agentId,
    10,
    optimizerOptionsFromBuildIntent(buildIntent),
    buildIntent.recommendations,
  )
  const initialPairs = hasCustomFit
    ? candidates.filter((plan) => matchesSpecifiedPair(plan, pair, customMainStats))
    : []
  candidates = refineDevelopmentCandidates({
    evaluator,
    scenarioSelection,
    eventConditionDeclaration,
    warehouse,
    agentId,
    candidates,
    buildIntent,
    parameters,
  })
  const dynamic = searchDevelopmentDynamicCandidates({
    evaluator,
    scenarioSelection,
    eventConditionDeclaration,
    warehouse,
    agentId,
    candidates,
    buildIntent,
    parameters,
  })
  candidates = dynamic.candidates
  if (hasCustomFit) {
    const seen = new Set<string>()
    candidates = [...candidates, ...initialPairs]
      .filter((plan) => {
        if (!matchesSpecifiedPair(plan, pair, customMainStats)) return false
        const key = JSON.stringify(plan.loadouts[0]!.discs.map((row) => row.disc.id).sort())
        if (seen.has(key)) return false
        seen.add(key)
        return true
      })
      .slice(0, fit?.panelMinimum ? undefined : 10)
  }
  if (route) {
    const guide = buildIntent.recommendations[0]?.constraint
    candidates = candidates.filter((candidate) => {
      const loadout = candidate.loadouts[0]
      return (
        loadout?.discs.length === 6 &&
        guide?.setPlans?.some((plan) => candidateLoadoutMatchesSetPlan(loadout, plan)) &&
        loadout.discs.every(({ disc }) => {
          if (disc.slot !== 4 && disc.slot !== 5 && disc.slot !== 6) return true
          const allowed = guide.mainStats[disc.slot]
          return !allowed?.length || allowed.includes(disc.mainStat)
        })
      )
    })
  }
  // Check the actual six discs, not the guide or a combat approximation.
  // Preserve the initial legal alternatives when refinement favours another stat.
  const minimum = fit?.panelMinimum
  if (minimum && candidates.length) {
    let unknown = false
    candidates = candidates
      .filter((plan) => {
        const panel = personalCandidatePanel(agent, plan, parameters)
        const current = panel.values[minimum.stat]
        if (panel.status !== 'ok' || !Number.isFinite(current)) {
          unknown = true
          return false
        }
        return current + 1e-8 >= minimum.value
      })
      .slice(0, 10)
    if (!candidates.length)
      return {
        status: 'unavailable',
        baseline: [],
        candidates: [],
        buildIntent,
        gaps: [
          unknown
            ? '部分方案的局外面板无法核实，请先检查角色和音擎资料。'
            : '本次候选未达到面板下限。可以放宽选盘条件再试。',
        ],
      }
  }
  const preparedSearch =
    'preparedAnomalySearch' in dynamic ? dynamic.preparedAnomalySearch : undefined
  const preparedCandidateRanking =
    !hasCustomFit && !route && 'preparedCandidateRanking' in dynamic
      ? dynamic.preparedCandidateRanking
      : undefined
  const rankingSource = hasCustomFit
    ? ('source_and_local_refinement' as const)
    : preparedSearch
      ? ('prepared_anomaly_settlement' as const)
      : dynamic.rankingApplied
        ? ('dynamic_objective' as const)
        : ('source_and_local_refinement' as const)
  const ranked = rankDevelopmentCandidates({
    ...input,
    evaluator,
    agentId,
    candidates,
    buildIntent,
    parameters,
    scenarioSelection,
    eventConditionDeclaration,
    rankingSource,
    preparedCandidateRanking,
  })
  candidates = ranked.candidates
  const trace = preparedSearch ?? dynamic.search
  const candidateSearch: DevelopmentCandidateSearch = {
    rankingMethod:
      rankingSource === 'prepared_anomaly_settlement'
        ? ranked.candidateRanking.entries.some((entry) => entry.comparable)
          ? 'prepared_anomaly_settlement'
          : 'parameter_bound_unranked'
        : ranked.rankingScopes.length
          ? 'comparison_groups'
          : dynamic.rankingApplied
            ? 'dynamic_objective'
            : 'source_and_local_refinement',
    ...(rankingSource !== 'prepared_anomaly_settlement' && ranked.rankingScopes.length
      ? { rankingScopes: ranked.rankingScopes }
      : {}),
    candidateRanking: ranked.candidateRanking,
    diagnostics: dynamic.diagnostics,
    status: trace?.status ?? 'not_run',
    nodes: trace?.nodes ?? 0,
    evaluations: trace?.evaluations ?? 0,
    exactWithinDeclaredModel: !hasCustomFit && (trace?.exactWithinDeclaredModel ?? false),
    productionGameAccuracyCertified: false,
  }
  if (!candidates.length) {
    const diagnostic = solveCandidateWarehouse(
      warehouse.discs,
      [agentId],
      'agent',
      optimizerOptionsFromBuildIntent(buildIntent),
      buildIntent.recommendations,
    )
    const poolLabel = fit?.idleOnly ? '闲置盘' : '仓库'
    return {
      status: 'unavailable',
      candidateSearch,
      baseline: [],
      candidates: [],
      buildIntent,
      gaps: pair
        ? [poolLabel + '凑不齐指定的 ' + pair.pattern + (customMainStats ? ' 与主词条' : '') + '。']
        : customMainStats
          ? [poolLabel + '凑不齐指定的主词条。']
          : fit?.idleOnly
            ? ['闲置盘凑不齐六个号位。']
            : route
              ? ['仓库暂时凑不齐此路线要求的六张驱动盘，请核对套装与主词条。']
              : diagnostic.gaps.length
                ? diagnostic.gaps
                : ['仓库中暂未找到符合建议的完整六盘配装。'],
    }
  }
  return {
    status: 'ready',
    candidateSearch,
    baseline,
    candidates,
    buildIntent,
    gaps: candidates.flatMap((candidate) => candidate.gaps),
  }
}
