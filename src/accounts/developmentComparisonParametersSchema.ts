import { z } from 'zod'

const recordedProgress = z.number().int().min(0).max(6).nullable()
export const developmentDirectionSelectionSchema = z
  .object({
    directionId: z.string().trim().min(1),
    conditionState: z.enum(['met', 'not_met', 'unknown']),
    team: z
      .object({
        memberIds: z.tuple([z.string().min(1), z.string().min(1), z.string().min(1)]),
        mindscapeById: z.record(z.string(), recordedProgress),
        potentialById: z.record(z.string(), recordedProgress),
      })
      .strict()
      .optional(),
  })
  .strict()

export type DevelopmentDirectionSelection = z.infer<typeof developmentDirectionSelectionSchema>

const setId = z.string().regex(/^set-[a-z0-9-]{1,72}$/)
export const warehouseFitSchema = z
  .object({
    idleOnly: z.boolean(),
    sets: z
      .tuple([setId, setId])
      .refine(([four, two]) => four !== two)
      .optional(),
    goal: z.enum(['ready', 'graduation']),
  })
  .strict()
export type WarehouseFit = z.infer<typeof warehouseFitSchema>

/** The existing personal comparison snapshot; old snapshots need no new fields. */
export const developmentComparisonParametersSchema = z.object({
  wEngine: z
    .object({
      engineId: z.string().min(1),
      level: z.number().int().min(0).max(60),
      ascension: z.number().int().min(0).max(5).optional(),
      refinement: z.number().int().min(1).max(5),
    })
    .optional(),
  potential: z.number().int().min(0).max(6).optional(),
  independentDirection: developmentDirectionSelectionSchema.optional(),
  warehouseFit: warehouseFitSchema.optional(),
})

/** Validate each explicit scenario while preserving the rank keys for the solver's range check. */
export function parseDevelopmentParametersByRank(
  parameters?: Record<
    number,
    import('../decision/developmentValueBenchmark').DevelopmentComparisonParameters
  >,
) {
  return Object.fromEntries(
    Object.entries(parameters ?? {}).map(([rank, value]) => [
      rank,
      developmentComparisonParametersSchema.parse(value),
    ]),
  )
}
