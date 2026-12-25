import type { DiscSetSelection, SecondarySetIds } from './developmentComparisonParametersSchema'
import { currentDriveDiscRecommendationCatalog } from '../gameDataPacks/currentDriveDiscRecommendationCatalog'
import type { CandidateSetPlan } from '../gameDataPacks/candidateSetPlans'

const all = new Set(currentDriveDiscRecommendationCatalog.map((set) => set.id))

// The same ordered selection travels through both solvers, saves, training and retention.
// A single id fixes four pieces. An automatic pair still needs two matching pieces.
// An optional secondarySetIds list scopes the 2pc candidate pool for 4+2.
export function discSetTarget(
  sets: readonly string[],
  secondarySetIds?: readonly string[],
): CandidateSetPlan | undefined {
  if (
    !sets.length ||
    sets.length > 3 ||
    new Set(sets).size !== sets.length ||
    sets.some((id) => !all.has(id))
  )
    return
  if (sets.length === 3) {
    if (secondarySetIds?.length) return
    return { pattern: '2+2+2', primarySetIds: [...sets], secondarySetIds: [] }
  }
  if (secondarySetIds?.length) {
    if (
      sets.length !== 1 ||
      secondarySetIds.length < 2 ||
      new Set(secondarySetIds).size !== secondarySetIds.length ||
      secondarySetIds.some((id) => !all.has(id) || id === sets[0])
    )
      return
    return {
      pattern: '4+2',
      primarySetIds: [sets[0]!],
      secondarySetIds: [...secondarySetIds],
    }
  }
  return {
    pattern: '4+2',
    primarySetIds: [sets[0]!],
    secondarySetIds: sets[1] ? [sets[1]] : [...all].filter((id) => id !== sets[0]),
  }
}

export function discSetPatterns(sets: DiscSetSelection, secondarySetIds?: SecondarySetIds) {
  if (sets.length === 3) return [sets.map((entityId) => ({ entityId, count: 2 }))]
  if (sets.length === 2)
    return [
      [
        { entityId: sets[0], count: 4 },
        { entityId: sets[1], count: 2 },
      ],
    ]
  const plan = discSetTarget(sets, secondarySetIds)
  if (!plan) return []
  return plan.secondarySetIds.map((entityId) => [
    { entityId: sets[0], count: 4 },
    { entityId, count: 2 },
  ])
}
