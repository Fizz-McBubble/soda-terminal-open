import { contentHash } from '../application/contentHash'
import { selectedBuildGoal } from '../components/useBuildGoal'
import type { DevelopmentCandidateAlternativesQuery } from '../application/calculationQueryContract'
import type { DevelopmentComparisonData } from './developmentComparisonSnapshot'

// One shared search can yield a different number of legal builds after a
// refresh. Seed it once, then verify the issued conditions at every new rank.
export function uniformWarehouseSeed(snapshot: DevelopmentComparisonData) {
  const prior = snapshot.candidateParametersByRank
  const first = prior?.[1]
  const fit = first?.warehouseFit
  if (!fit || !Object.values(prior ?? {}).every((row) => contentHash(row) === contentHash(first)))
    return
  return { ...first, warehouseFit: { ...fit, goal: selectedBuildGoal(snapshot.agentId) } }
}

/** Rebind identical physical plans first. Parameter scenarios may generate a new
 * six-disc plan, so retain an unmatched scenario in an unclaimed rank for a new solve. */
export function rebindComparisonParameters(
  previous: DevelopmentComparisonData,
  result: DevelopmentComparisonData,
) {
  if (previous.accountId !== result.accountId || previous.agentId !== result.agentId) return {}
  const rebound: {
    -readonly [Rank in keyof NonNullable<
      DevelopmentCandidateAlternativesQuery['candidateParametersByRank']
    >]: NonNullable<DevelopmentCandidateAlternativesQuery['candidateParametersByRank']>[Rank]
  } = {}
  const unmatched: Array<
    [
      number,
      NonNullable<DevelopmentCandidateAlternativesQuery['candidateParametersByRank']>[number],
    ]
  > = []
  for (const [oldRank, selection] of Object.entries(previous.candidateParametersByRank ?? {})) {
    const oldDiscs = previous.candidates[Number(oldRank) - 1]?.loadouts[0]?.discs
    const previousIds = oldDiscs
      ? JSON.stringify(oldDiscs.map((choice) => choice.disc.id).toSorted())
      : null
    if (!previousIds) continue
    const nextRank =
      result.candidates.findIndex(
        (plan, index) =>
          !rebound[index + 1] &&
          JSON.stringify(plan.loadouts[0]?.discs.map((choice) => choice.disc.id).toSorted()) ===
            previousIds,
      ) + 1
    if (nextRank) rebound[nextRank] = selection
    else unmatched.push([Number(oldRank), selection])
  }
  for (const [oldRank, selection] of unmatched) {
    const rank =
      oldRank <= result.candidates.length && !rebound[oldRank]
        ? oldRank
        : result.candidates.findIndex((_, index) => !rebound[index + 1]) + 1
    if (rank) rebound[rank] = selection
  }
  return rebound
}
