import {
  teamDiscFitSchema,
  type CustomMainStats,
  type SecondarySetIds,
  type TeamDiscFit,
  type WarehouseFit,
} from '../accounts/developmentComparisonParametersSchema'
import type { CoreWarehouse } from '../accounts/coreFlow'
import type { CandidateSetPlan } from '../gameDataPacks/candidateSetPlans'
import { discSetTarget } from '../accounts/discSetTarget'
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
  if (!fit?.idleOnly && !fit?.sets && !fit?.mainStats) return warehouse
  const worn = fit.idleOnly ? equippedDiscIds(warehouse) : new Set<string>()
  const allowedSets = fit.sets
    ? fit.sets.length === 1
      ? fit.secondarySetIds?.length
        ? new Set([fit.sets[0], ...fit.secondarySetIds])
        : null
      : new Set(fit.sets)
    : null
  return {
    ...warehouse,
    discs: warehouse.discs.filter((disc) => {
      if (worn.has(disc.id)) return false
      if (allowedSets && !allowedSets.has(disc.setId)) return false
      if (fit.mainStats && (disc.slot === 4 || disc.slot === 5 || disc.slot === 6)) {
        const allowed = fit.mainStats[String(disc.slot) as '4' | '5' | '6']
        if (allowed?.length && !allowed.includes(disc.mainStat as never)) return false
      }
      return true
    }),
  }
}

export function specifiedPair(
  sets: WarehouseFit['sets'],
  secondarySetIds?: SecondarySetIds,
): CandidateSetPlan | undefined {
  if (!sets) return
  const target = discSetTarget(sets, secondarySetIds)
  if (!target) throw new Error('请选择不同的驱动盘套装。')
  return target
}

export function matchesCustomMainStats(
  loadout: { discs: readonly { disc: { slot: number; mainStat: string } }[] } | undefined,
  mainStats?: CustomMainStats,
) {
  if (!mainStats) return true
  if (!loadout || loadout.discs.length !== 6) return false
  return loadout.discs.every(({ disc }) => {
    if (disc.slot !== 4 && disc.slot !== 5 && disc.slot !== 6) return true
    const allowed = mainStats[String(disc.slot) as '4' | '5' | '6']
    return !allowed?.length || allowed.includes(disc.mainStat as never)
  })
}

// A player-selected combination scopes this search only. Never replace the
// published guide, claim its conditional effects, or change the saved baseline.
export function bindPair(
  source: AgentIndependentBuildIntent,
  pair?: CandidateSetPlan,
  mainStats?: CustomMainStats,
) {
  if (!pair && !mainStats) return source
  const { fingerprint: previous, ...intent } = source
  const next = {
    ...intent,
    recommendations: forCustomFit(intent.recommendations, pair, mainStats),
  }
  const fingerprint = computeBuildIntentFingerprint(next)
  return fingerprint === previous ? source : { ...next, fingerprint }
}
function forCustomFit(
  source: BuildIntentRecommendation[],
  pair?: CandidateSetPlan,
  mainStats?: CustomMainStats,
) {
  return source.map((rec) => {
    if (!rec.constraint) return rec
    let next = pair ? candidateRecommendationForSetPlan(rec, pair) : rec
    if (pair) {
      next = {
        ...next,
        constraint: {
          ...next.constraint!,
          setIds: [...pair.primarySetIds, ...pair.secondarySetIds],
        },
      }
    }
    if (mainStats) {
      next = {
        ...next,
        constraint: {
          ...next.constraint!,
          mainStats: {
            ...next.constraint!.mainStats,
            ...(mainStats['4']?.length ? { '4': [...mainStats['4']] } : {}),
            ...(mainStats['5']?.length ? { '5': [...mainStats['5']] } : {}),
            ...(mainStats['6']?.length ? { '6': [...mainStats['6']] } : {}),
          },
        },
      }
    }
    return next
  })
}
export function matchesSpecifiedPair(
  plan: CandidateWarehousePlan,
  pair?: CandidateSetPlan,
  mainStats?: CustomMainStats,
) {
  const loadout = plan.loadouts[0]
  if (loadout?.discs.length !== 6) return false
  if (pair && !candidateLoadoutMatchesSetPlan(loadout, pair)) return false
  if (mainStats && !matchesCustomMainStats(loadout, mainStats)) return false
  return true
}

/** A team can share an inventory policy, but a set or main-stat choice belongs to one wearer. */
export function bindTeamDiscFit(
  source: TeamJointBuildIntent,
  warehouse: CoreWarehouse,
  input?: TeamDiscFit,
) {
  if (!input) return source
  const { idleOnly, byAgent, secondarySetIdsByAgent, mainStatsByAgent } =
    teamDiscFitSchema.parse(input)
  const customAgentIds = new Set([
    ...Object.keys(byAgent),
    ...Object.keys(secondarySetIdsByAgent ?? {}),
    ...Object.keys(mainStatsByAgent ?? {}),
  ])
  if (!idleOnly && !customAgentIds.size) return source
  if (![...customAgentIds].every((id) => source.agentIds.includes(id)))
    throw new Error('套装或主词条条件与当前队伍不符。')
  const { fingerprint: previous, ...intent } = source
  const excluded = new Set(intent.constraints.excludedDiscIds)
  if (idleOnly) for (const id of equippedDiscIds(warehouse)) excluded.add(id)
  const next = {
    ...intent,
    exactTeam: {
      ...intent.exactTeam,
      ...(customAgentIds.size ? { customDiscSets: true as const } : {}),
    },
    constraints: { ...intent.constraints, excludedDiscIds: [...excluded].sort() },
    recommendations: intent.recommendations.map((rec) => {
      const plan = specifiedPair(byAgent[rec.agentId], secondarySetIdsByAgent?.[rec.agentId])
      const customMain = mainStatsByAgent?.[rec.agentId]
      return plan || customMain ? forCustomFit([rec], plan, customMain)[0]! : rec
    }),
  }
  const fingerprint = computeBuildIntentFingerprint(next)
  return fingerprint === previous ? source : { ...next, fingerprint }
}
