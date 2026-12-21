import {
  teamDiscFitSchema,
  type TeamDiscFit,
  type WarehouseFit,
} from '../accounts/developmentComparisonParametersSchema'
import type { CoreWarehouse } from '../accounts/coreFlow'
import type { CandidateSetPlan } from '../gameDataPacks/candidateSetPlans'
import { currentDriveDiscRecommendationCatalog } from '../gameDataPacks/currentDriveDiscRecommendationCatalog'
import {
  candidateRecommendationForSetPlan,
  type CandidateWarehousePlan,
} from '../optimizer/independentCandidateWarehouseSolver'
import { candidateLoadoutMatchesSetPlan } from '../optimizer/candidateWarehouseAlternativeRanking'
import {
  computeBuildIntentFingerprint,
  type AgentIndependentBuildIntent,
  type BuildIntentRecommendation,
  type TeamJointBuildIntent,
} from './buildIntent'

// Restrict every search, including exchanges and equivalence classes. The original
// warehouse remains the authority for equipped comparisons and saved references.
export function equippedDiscIds(warehouse: CoreWarehouse) {
  return new Set([
    ...(warehouse.reservedWearerDiscIds ?? []),
    ...warehouse.roster.agents.flatMap((a) => a.equippedDiscIds ?? []),
  ])
}
export function matchingInventory(warehouse: CoreWarehouse, fit?: WarehouseFit) {
  if (!fit?.idleOnly && !fit?.sets) return warehouse
  const worn = fit.idleOnly ? equippedDiscIds(warehouse) : new Set<string>()
  return {
    ...warehouse,
    discs: warehouse.discs.filter(
      (disc) => !worn.has(disc.id) && (!fit.sets || fit.sets.includes(disc.setId)),
    ),
  }
}

export function specifiedPair(sets: WarehouseFit['sets']): CandidateSetPlan | undefined {
  if (!sets) return
  if (
    new Set(sets).size !== sets.length ||
    !sets.every((id) => currentDriveDiscRecommendationCatalog.some((set) => set.id === id))
  )
    throw new Error('请选择不同的驱动盘套装。')
  if (sets.length === 3) return { pattern: '2+2+2', primarySetIds: [...sets], secondarySetIds: [] }
  return { pattern: '4+2', primarySetIds: [sets[0]], secondarySetIds: [sets[1]] }
}

// A player-selected combination scopes this search only. Never replace the
// published guide, claim its conditional effects, or change the saved baseline.
export function bindPair(source: AgentIndependentBuildIntent, pair: CandidateSetPlan) {
  const { fingerprint: previous, ...intent } = source
  const next = { ...intent, recommendations: forSpecifiedPair(intent.recommendations, pair) }
  const fingerprint = computeBuildIntentFingerprint(next)
  return fingerprint === previous ? source : { ...next, fingerprint }
}
function forSpecifiedPair(source: BuildIntentRecommendation[], pair: CandidateSetPlan) {
  return source.map((rec) => {
    if (!rec.constraint) return rec
    const narrowed = candidateRecommendationForSetPlan(rec, pair)
    return {
      ...narrowed,
      constraint: {
        ...narrowed.constraint!,
        setIds: [...pair.primarySetIds, ...pair.secondarySetIds],
      },
    }
  })
}
export function matchesSpecifiedPair(plan: CandidateWarehousePlan, pair: CandidateSetPlan) {
  const loadout = plan.loadouts[0]
  return loadout?.discs.length === 6 && candidateLoadoutMatchesSetPlan(loadout, pair)
}

/** A team can share an inventory policy, but a set choice belongs to one wearer. */
export function bindTeamDiscFit(
  source: TeamJointBuildIntent,
  warehouse: CoreWarehouse,
  input?: TeamDiscFit,
) {
  if (!input) return source
  const { idleOnly, byAgent } = teamDiscFitSchema.parse(input)
  const ids = Object.keys(byAgent)
  if (!idleOnly && !ids.length) return source
  if (!ids.every((id) => source.agentIds.includes(id))) throw new Error('套装与当前队伍不符。')
  const { fingerprint: previous, ...intent } = source
  const excluded = new Set(intent.constraints.excludedDiscIds)
  if (idleOnly) for (const id of equippedDiscIds(warehouse)) excluded.add(id)
  const next = {
    ...intent,
    exactTeam: { ...intent.exactTeam, ...(ids.length ? { customDiscSets: true as const } : {}) },
    constraints: { ...intent.constraints, excludedDiscIds: [...excluded].sort() },
    recommendations: intent.recommendations.map((rec) => {
      const plan = specifiedPair(byAgent[rec.agentId])
      return plan ? forSpecifiedPair([rec], plan)[0]! : rec
    }),
  }
  const fingerprint = computeBuildIntentFingerprint(next)
  return fingerprint === previous ? source : { ...next, fingerprint }
}
