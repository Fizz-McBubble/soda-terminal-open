import { driveDiscFactIdentity } from '../db/discReplacementFacts'
import { quickReadGameOrder } from '../domain/discOrdering'
import type { DriveDisc } from '../domain/schemas'

export const fullScanConfig = 'zzz-scanner-next-1.0.49-r10c-ppocrv6'
export const quickConfig = 'asset-quick-read'

type Position = { sequence: number; facts: string; reviewed: boolean }

// Only a complete S prefix can be addressed by sequence on the unfiltered
// rarity-sorted grid. A/B count toward the scrollbar, never toward selection.
export function resolveMarkOrder(
  discs: readonly DriveDisc[],
  equipped: ReadonlySet<string>,
  scan?: { config?: string; index: readonly Position[] },
) {
  if (!scan) {
    const ordered = quickReadGameOrder(discs, (d) => ({ ...d, equipped: equipped.has(d.id) }))
    if (!ordered) return
    const index = ordered
      .filter((d) => d.rarity === 'S')
      .map((disc, i) => ({
        facts: driveDiscFactIdentity(disc),
        sequence: i + 1,
        reviewed: true,
      }))
    return { ordered, index, config: quickConfig }
  }

  const { config, index } = scan
  const manual = { config, index, ordered: undefined }
  if (config !== fullScanConfig || !index.length) return manual
  const byPanel = new Map<string, DriveDisc[]>()
  const lower: DriveDisc[] = []
  for (const disc of discs) {
    if (disc.rarity !== 'S') {
      lower.push(disc)
      continue
    }
    const key = driveDiscFactIdentity(disc)
    const group = byPanel.get(key)
    if (group) group.push(disc)
    else byPanel.set(key, [disc])
  }
  if (index.length + lower.length !== discs.length) return manual
  const ordered: DriveDisc[] = []
  for (const entry of index.toSorted((a, b) => a.sequence - b.sequence)) {
    const disc = byPanel.get(entry.facts)?.pop()
    if (!disc || entry.sequence !== ordered.length + 1) return manual
    ordered.push(disc)
  }
  return { ordered: ordered.concat(lower), index, config }
}
