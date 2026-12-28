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

// Optional multi-2pc candidate pool for 4+2 (when sets has 1 primary 4pc) or extra 2pc sets.
export const secondarySetIdsSchema = z
  .array(setId)
  .min(2)
  .max(12)
  .refine((ids) => new Set(ids).size === ids.length)
export type SecondarySetIds = z.infer<typeof secondarySetIdsSchema>

export const slot4MainStatKeys = [
  'hp_percent',
  'atk_percent',
  'def_percent',
  'crit_rate',
  'crit_dmg',
  'anomaly_proficiency',
] as const
export const slot5MainStatKeys = [
  'hp_percent',
  'atk_percent',
  'def_percent',
  'pen_ratio',
  'physical_dmg',
  'fire_dmg',
  'ice_dmg',
  'electric_dmg',
  'wind_dmg',
  'ether_dmg',
] as const
export const slot6MainStatKeys = [
  'hp_percent',
  'atk_percent',
  'def_percent',
  'anomaly_mastery',
  'impact',
  'energy_regen',
] as const

const uniqueList = <T extends readonly [string, ...string[]]>(values: T) =>
  z
    .array(z.enum(values))
    .min(1)
    .max(values.length)
    .refine((items) => new Set(items).size === items.length)

export const customMainStatsSchema = z
  .object({
    '4': uniqueList(slot4MainStatKeys).optional(),
    '5': uniqueList(slot5MainStatKeys).optional(),
    '6': uniqueList(slot6MainStatKeys).optional(),
  })
  .strict()
  .refine((value) => Boolean(value['4']?.length || value['5']?.length || value['6']?.length))
export type CustomMainStats = z.infer<typeof customMainStatsSchema>

const agentKey = z.string().regex(/^agent-[a-z0-9-]{1,80}$/)
export const teamDiscFitSchema = z
  .object({
    idleOnly: z.boolean(),
    byAgent: z
      .record(agentKey, discSetSelectionSchema)
      .refine((entries) => Object.keys(entries).length <= 3),
    secondarySetIdsByAgent: z
      .record(agentKey, secondarySetIdsSchema)
      .refine((entries) => Object.keys(entries).length <= 3)
      .optional(),
    mainStatsByAgent: z
      .record(agentKey, customMainStatsSchema)
      .refine((entries) => Object.keys(entries).length <= 3)
      .optional(),
  })
  .strict()
  .refine((value) =>
    Object.entries(value.secondarySetIdsByAgent ?? {}).every(([agentId, secondary]) => {
      const sets = value.byAgent[agentId]
      return sets?.length === 1 && !secondary.includes(sets[0])
    }),
  )
export type TeamDiscFit = z.infer<typeof teamDiscFitSchema>

// Optional filter on this personal comparison only. Values use the out-of-combat
// panel's units (e.g. 75 for 75% CRIT Rate), never a combat buff or team target.
export const panelMinimumSchema = z
  .object({
    stat: z.enum(['hp', 'atk', 'critRate', 'anomalyProficiency']),
    value: z.number().finite().positive().max(999999),
  })
  .strict()
  .refine(({ stat, value }) =>
    stat === 'critRate' ? value <= 999.9 && Number.isInteger(value * 10) : Number.isInteger(value),
  )
export type PanelMinimum = z.infer<typeof panelMinimumSchema>

export const warehouseFitSchema = z
  .object({
    idleOnly: z.boolean(),
    sets: discSetSelectionSchema.optional(),
    secondarySetIds: secondarySetIdsSchema.optional(),
    mainStats: customMainStatsSchema.optional(),
    panelMinimum: panelMinimumSchema.optional(),
    goal: z.enum(['ready', 'graduation']),
  })
  .strict()
  .refine(
    (value) =>
      !value.secondarySetIds ||
      (value.sets?.length === 1 && !value.secondarySetIds.includes(value.sets[0])),
  )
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
