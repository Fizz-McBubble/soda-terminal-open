import { z } from 'zod'

// Only a positive observation of the current format can mean “clear”. The old
// locked boolean, ZOD defaults and absent fields never participate in this check.
export const discGameMarkSchema = z.enum(['clear', 'locked', 'discarded', 'unknown'])
export type DiscGameMark = z.infer<typeof discGameMarkSchema>
export type ReviewedGameMark = DiscGameMark | 'changed'

export function reconcileGameMark(quick?: DiscGameMark, scan?: DiscGameMark): ReviewedGameMark {
  if (quick === undefined) return scan ?? 'unknown'
  if (scan === undefined) return quick
  if (quick === 'unknown' || scan === 'unknown') return 'unknown'
  return scan === quick ? scan : 'changed'
}
