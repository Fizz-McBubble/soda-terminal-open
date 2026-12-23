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
// One ID fixes four pieces with an automatic pair. Two mean 4+2, three mean 2+2+2.
export const discSetSelectionSchema = z
  .union([z.tuple([setId]), z.tuple([setId, setId]), z.tuple([setId, setId, setId])])
  .refine((ids) => new Set(ids).size === ids.length)
export type DiscSetSelection = z.infer<typeof discSetSelectionSchema>
export const teamDiscFitSchema = z
  .object({
    idleOnly: z.boolean(),
    byAgent: z
      .record(z.string().regex(/^agent-[a-z0-9-]{1,80}$/), discSetSelectionSchema)
      .refine((entries) => Object.keys(entries).length <= 3),
  })
  .strict()
export type TeamDiscFit = z.infer<typeof teamDiscFitSchema>

export const warehouseFitSchema = z
  .object({
    idleOnly: z.boolean(),
    sets: discSetSelectionSchema.optional(),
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
