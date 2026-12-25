import { z } from 'zod'
import { driveDiscImportSourceSchema, driveDiscSchema } from './schemas'

// Navigation metadata belongs to the account snapshot. Calculation inputs
// and disc identities deliberately have no dependency on game positions.
export const observedDetailPanelSchema = driveDiscImportSourceSchema.shape.detailPanel
  .unwrap()
  .extend({ scanOrderBlocked: z.literal(true).optional() })
  .optional()

export const orderedDiscImportSourceSchema = driveDiscImportSourceSchema.extend({
  detailPanel: observedDetailPanelSchema,
  equippedAtRead: z.boolean().optional(),
  scanSequence: z.number().int().min(1).max(3000).optional(),
})
export type OrderedDiscImportSource = z.infer<typeof orderedDiscImportSourceSchema>
export const storedDiscSchema = driveDiscSchema.extend({
  importSource: orderedDiscImportSourceSchema.optional(),
})

export function sameOrderSource(a?: OrderedDiscImportSource, b?: OrderedDiscImportSource) {
  return (
    a?.detailPanel?.scanOrderBlocked === b?.detailPanel?.scanOrderBlocked &&
    a?.equippedAtRead === b?.equippedAtRead &&
    a?.scanSequence === b?.scanSequence
  )
}
