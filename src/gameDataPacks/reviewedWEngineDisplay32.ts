import legacyDisplay from './data/current-wengine-display.3.1.json'
import reviewedDisplay32 from './data/reviewed-wengine-display.3.2.json'
import reviewedDisplay33 from './data/reviewed-wengine-display.3.3.json'
import reviewedDisplay34 from './data/reviewed-wengine-display.3.4.json'

/** Text-only projection; each catalog retains its own version and source identity. */
export const reviewedWEngineDisplay32 = reviewedDisplay32
export type WEngineDisplayEntry = (typeof legacyDisplay.items)[number]
export const currentWEngineDisplayEntries: readonly WEngineDisplayEntry[] = [
  ...legacyDisplay.items,
  ...reviewedDisplay32.items,
  ...reviewedDisplay33.items,
  ...reviewedDisplay34.items,
]
const byId = new Map<string, WEngineDisplayEntry>([
  ...legacyDisplay.items.map((item) => [item.stableId, item] as const),
  ...reviewedDisplay32.items.map((item) => [item.stableId, item] as const),
  ...reviewedDisplay33.items.map((item) => [item.stableId, item] as const),
  ...reviewedDisplay34.items.map((item) => [item.stableId, item] as const),
])

export function getReviewedWEngineDisplay(stableId: string): WEngineDisplayEntry | undefined {
  return byId.get(stableId)
}
