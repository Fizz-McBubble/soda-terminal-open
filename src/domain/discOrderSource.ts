import { z } from 'zod'
import { driveDiscImportSourceSchema, driveDiscSchema } from './schemas'

// Navigation metadata belongs to the account snapshot. Calculation inputs
// and disc identities deliberately have no dependency on game positions.
export const orderedDiscImportSourceSchema = driveDiscImportSourceSchema.extend({
  equippedAtRead: z.boolean().optional(),
  scanSequence: z.number().int().min(1).max(3000).optional(),
})
export type OrderedDiscImportSource = z.infer<typeof orderedDiscImportSourceSchema>
export const storedDiscSchema = driveDiscSchema.extend({
  importSource: orderedDiscImportSourceSchema.optional(),
})

export function sameOrderSource(a?: OrderedDiscImportSource, b?: OrderedDiscImportSource) {
  return a?.equippedAtRead === b?.equippedAtRead && a?.scanSequence === b?.scanSequence
}
