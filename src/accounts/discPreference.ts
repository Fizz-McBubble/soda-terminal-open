import { z } from 'zod'
import {
  customMainStatsSchema,
  discSetSelectionSchema,
  secondarySetIdsSchema,
  type TeamDiscFit,
  type WarehouseFit,
} from './developmentComparisonParametersSchema'
import { discSetTarget } from './discSetTarget'

// Keep the compact tuple for existing backups. Account preferences never carry
// transient inventory scope or a comparison goal.
const customPreference = z
  .object({
    sets: discSetSelectionSchema.optional(),
    secondarySetIds: secondarySetIdsSchema.optional(),
    mainStats: customMainStatsSchema.optional(),
  })
  .strict()
  .refine(
    (v) =>
      Boolean(v.mainStats || v.secondarySetIds) &&
      (v.sets ? !!discSetTarget(v.sets, v.secondarySetIds) : !v.secondarySetIds),
  )
export const discGoalSchema = z.union([discSetSelectionSchema, customPreference])
export type DiscGoal = z.infer<typeof discGoalSchema>
export type DiscPreference = Pick<WarehouseFit, 'sets' | 'secondarySetIds' | 'mainStats'>

export function preferenceOf(goal?: DiscGoal): DiscPreference {
  return Array.isArray(goal) ? { sets: goal } : (goal ?? {})
}

export function discGoal({
  sets,
  secondarySetIds,
  mainStats,
}: DiscPreference): DiscGoal | undefined {
  if (sets && !discSetTarget(sets, secondarySetIds)) return
  if (!mainStats && !secondarySetIds) return sets
  const result = customPreference.safeParse({
    ...(sets && { sets }),
    ...(secondarySetIds && { secondarySetIds }),
    ...(mainStats && { mainStats }),
  })
  return result.success ? result.data : undefined
}

export function memberPreference(fit: TeamDiscFit | undefined, agentId: string): DiscPreference {
  return {
    sets: fit?.byAgent[agentId],
    secondarySetIds: fit?.secondarySetIdsByAgent?.[agentId],
    mainStats: fit?.mainStatsByAgent?.[agentId],
  }
}

// The first set in 4+2 has a distinct role. The order of alternatives has none.
export function preferenceKey({ sets, secondarySetIds, mainStats }: DiscPreference) {
  return JSON.stringify([
    sets?.length === 3 ? [...sets].sort() : sets,
    secondarySetIds?.slice().sort(),
    ...(['4', '5', '6'] as const).map((slot) => mainStats?.[slot]?.slice().sort()),
  ])
}
