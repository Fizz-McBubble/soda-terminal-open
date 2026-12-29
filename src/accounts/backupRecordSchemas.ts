import { z } from 'zod'
import { accountIdSchema } from './types'
import { statKeySchema } from '../domain/schemas'

export const accountScopeShape = {
  scopedId: z.string().min(1),
  accountId: accountIdSchema,
  sourceLegacyId: z.string().min(1).nullable(),
  migratedAt: z.string().datetime().nullable(),
}

export const optimizationResultSchema = z.object({
  scopedId: z.string().min(1),
  accountId: accountIdSchema,
  id: z.string().min(1),
  result: z.unknown(),
  createdAt: z.string().datetime(),
  sourceLegacyId: z.string().min(1).nullable(),
})

export const candidateWarehouseSchema = z.object({
  inventoryTransition: z.literal(true).optional(),
  scope: z.enum(['agent', 'team', 'portfolio']),
  totalScore: z.number(),
  loadouts: z.array(
    z.object({
      agentId: z.string().min(1),
      reviewedDiscAlternative: z
        .object({ id: z.string().min(1), sourceHash: z.string().regex(/^fnv1a-[0-9a-f]{8}$/u) })
        .strict()
        .optional(),
      totalScore: z.number(),
      discIds: z.array(z.string().min(1)),
      discScores: z
        .array(
          z
            .object({
              discId: z.string().min(1),
              factHash: z.string().regex(/^sha256:[0-9a-f]{64}$/u),
              score: z.number().finite(),
              effectiveStatKeys: z.array(statKeySchema).max(4).optional(),
            })
            .strict(),
        )
        .max(6)
        .optional(),
      effectiveRolls: z.number(),
      setPattern: z.enum(['4+2', '2+2+2', 'scattered']),
      degraded: z.boolean(),
    }),
  ),
  boundary: z.string(),
  panelObjectiveNote: z.string().optional(),
})
