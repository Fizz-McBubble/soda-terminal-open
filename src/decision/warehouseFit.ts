import type { WarehouseFit } from '../accounts/developmentComparisonParametersSchema'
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
} from './buildIntent'

// Restrict every search, including exchanges and equivalence classes. The original
// warehouse remains the authority for equipped comparisons and saved references.
export function matchingInventory(warehouse: CoreWarehouse, fit?: WarehouseFit) {
  if (!fit?.idleOnly && !fit?.sets) return warehouse
  const worn = new Set(
    fit.idleOnly ? warehouse.roster.agents.flatMap((a) => a.equippedDiscIds ?? []) : [],
  )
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
    sets[0] === sets[1] ||
    !sets.every((id) => currentDriveDiscRecommendationCatalog.some((set) => set.id === id))
  )
    throw new Error('请选择两种不同的驱动盘套装。')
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
