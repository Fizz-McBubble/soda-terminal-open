import type { OrderedDiscImportSource } from './discOrderSource'
import identities from '../assetQuickRead/catalogIdentityProjection.json'

export type DiscOrderKey = {
  id: string
  setId: string
  slot: number
  mainStat: string
  level: number
  importBatchId?: string
  importSource?: OrderedDiscImportSource
}

export type DiscOrderContext = {
  setOrder?: ReadonlyMap<string, number>
  mainStatOrder?: ReadonlyMap<string, number>
}

export type DiscSortMode = 'game' | 'catalog' | 'level' | 'development'

// Default inventory order observed on the 3.4 PC client. The two sets
// introduced between the original catalog and the descending block keep
// their ascending order. UID breaks ties *within* a slot, never across sets.
const setRank = new Map(
  identities.discs.map(({ id, gameId }) => {
    const n = Number(gameId)
    return [id, n >= 32900 ? -n : n >= 32700 ? n - 32700 : n]
  }),
)

type QuickKey = Pick<
  DiscOrderKey,
  'setId' | 'slot' | 'level' | 'importBatchId' | 'importSource'
> & {
  rarity?: 'S' | 'A' | 'B'
  equipped: boolean
}

// The asset catalog only needs ordering provenance. Do not expose the
// original file, resolution or capture region to display components.
export function discOrderSource(source: OrderedDiscImportSource | undefined) {
  if (!source) return
  const { adapter, sourceId, capturedAt, equippedAtRead, scanSequence } = source
  return {
    adapter,
    sourceId,
    capturedAt,
    equippedAtRead,
    scanSequence,
    ...(source.detailPanel?.scanOrderBlocked
      ? { detailPanel: { scanOrderBlocked: true as const } }
      : {}),
  }
}

const quickBatch = /^asset-quick-read-[a-f0-9]{64}$/
function quickUid(source?: OrderedDiscImportSource) {
  const id = Number(/^asset-quick-read:([1-9]\d{0,9})$/.exec(source?.sourceId ?? '')?.[1])
  return Number.isSafeInteger(id) && id <= 0xffffffff ? id : undefined
}

// Display callers can separate older A/B discs. S discs additionally require
// independent evidence of retention from the importing account.
export function splitQuickReadHistory<
  T extends Pick<QuickKey, 'rarity' | 'importSource' | 'importBatchId'>,
>(discs: readonly T[], batch: string, capturedAt: string, retainedS?: (disc: T) => boolean) {
  if (!quickBatch.test(batch) || !Number.isFinite(Date.parse(capturedAt))) return
  const current: T[] = []
  const retained: T[] = []
  const seen = new Set<number>()
  for (const disc of discs) {
    const source = disc.importSource
    const uid = quickUid(source)
    if (source?.adapter !== 'asset-quick-read' || !uid || seen.has(uid)) return
    seen.add(uid)
    if (disc.importBatchId === batch) {
      if (source.capturedAt !== capturedAt) return
      current.push(disc)
    } else {
      if (
        (disc.rarity !== 'A' &&
          disc.rarity !== 'B' &&
          !(disc.rarity === 'S' && retainedS?.(disc))) ||
        !quickBatch.test(disc.importBatchId ?? '') ||
        !(Date.parse(source.capturedAt ?? '') < Date.parse(capturedAt))
      )
        return
      retained.push(disc)
    }
  }
  return { current, retained }
}

export function quickReadGameOrder<T>(items: readonly T[], describe: (item: T) => QuickKey) {
  if (!items.length) return
  const first = describe(items[0]!)
  const batch = first.importBatchId
  const time = first.importSource?.capturedAt
  if (!batch || !quickBatch.test(batch) || !time || !Number.isFinite(Date.parse(time))) return
  const seen = new Set<number>()
  const positions = new Set<number>()
  let calibrated = true
  const rows = []
  for (const item of items) {
    const d = describe(item)
    const source = d.importSource
    const rank = setRank.get(d.setId)
    const uid = quickUid(source)
    if (
      d.importBatchId !== batch ||
      source?.adapter !== 'asset-quick-read' ||
      source.capturedAt !== time ||
      !d.rarity ||
      rank === undefined ||
      !uid ||
      seen.has(uid)
    )
      return
    seen.add(uid)
    const position = source.scanSequence ?? 0
    if (d.rarity === 'S') {
      if (
        !Number.isSafeInteger(position) ||
        position < 1 ||
        position > 3000 ||
        positions.has(position)
      )
        calibrated = false
      positions.add(position)
    }
    rows.push({
      position,
      item,
      grade: { S: 0, A: 1, B: 2 }[d.rarity],
      rank,
      uid,
      level: d.level,
      slot: d.slot,
      // A local plan or an edited roster must not move an observed game cell.
      equipped: Number(
        typeof source.equippedAtRead === 'boolean' ? source.equippedAtRead : d.equipped,
      ),
    })
  }
  rows.sort(
    (a, b) =>
      a.grade - b.grade ||
      (calibrated && a.grade === 0 ? a.position - b.position : 0) ||
      b.level - a.level ||
      a.rank - b.rank ||
      a.slot - b.slot ||
      b.equipped - a.equipped ||
      b.uid - a.uid,
  )
  return rows.map((row) => row.item)
}

// Display only. A retained batch belongs after the newer capture, but never
// grants a position to a marking request. Validate each capture independently.
export function quickReadDisplayOrder<T>(items: readonly T[], describe: (item: T) => QuickKey) {
  if (!items.length) return
  const batch = describe(items[0]!).importBatchId
  if (items.every((item) => describe(item).importBatchId === batch)) {
    return quickReadGameOrder(items, describe)
  }
  const groups = new Map<string, { time: number; items: T[] }>()
  const times = new Set<number>()
  const seen = new Set<number>()
  for (const item of items) {
    const { importBatchId, importSource } = describe(item)
    const uid = quickUid(importSource)
    if (!importBatchId || !uid || seen.has(uid)) return
    seen.add(uid)
    let group = groups.get(importBatchId)
    if (!group) {
      const time = Date.parse(importSource?.capturedAt ?? '')
      if (!Number.isFinite(time) || times.has(time)) return
      times.add(time)
      group = { time, items: [] }
      groups.set(importBatchId, group)
    }
    group.items.push(item)
  }
  const result: T[] = []
  for (const group of [...groups.values()].sort((a, b) => b.time - a.time)) {
    const ordered = quickReadGameOrder(group.items, describe)
    if (!ordered) return
    result.push(...ordered)
  }
  return result
}

export function scanPosition(disc: DiscOrderKey) {
  if (
    disc.importSource?.adapter !== 'soda-terminal-scan-staging' ||
    disc.importSource.detailPanel?.scanOrderBlocked ||
    !disc.importBatchId
  )
    return null
  // The native R4 identity carries the captured sequence after the image hash.
  // Arbitrary external IDs must not be interpreted as a position in the game.
  const match = /^sha256:[a-f0-9]{64}:(\d+)$/i.exec(disc.importSource.sourceId ?? '')
  const sequence = match ? Number(match[1]) : 0
  if (!Number.isSafeInteger(sequence) || sequence <= 0) return null
  const capturedAt = Date.parse(disc.importSource.capturedAt ?? '')
  return {
    batch: disc.importBatchId,
    capturedAt: Number.isFinite(capturedAt) ? capturedAt : 0,
    sequence,
  }
}

/** Restore the game's order at capture time without changing stored account data. */
export function compareDiscGameOrder(
  left: DiscOrderKey,
  right: DiscOrderKey,
  context: DiscOrderContext = {},
) {
  const leftPosition = scanPosition(left)
  const rightPosition = scanPosition(right)
  if (leftPosition && rightPosition) {
    // Different scans cannot establish a common in-game order. Keep each batch
    // together, newest first, using one total order (never pairwise fallbacks).
    return (
      rightPosition.capturedAt - leftPosition.capturedAt ||
      leftPosition.batch.localeCompare(rightPosition.batch) ||
      leftPosition.sequence - rightPosition.sequence ||
      compareDiscLevelOrder(left, right, context)
    )
  }
  if (leftPosition || rightPosition) return leftPosition ? -1 : 1
  return compareDiscLevelOrder(left, right, context)
}

/**
 * Explicit catalog view: keep each set together, then slot, main stat and
 * enhancement level. The physical id is the final stable tie breaker.
 */
export function compareDiscCatalogOrder(
  left: DiscOrderKey,
  right: DiscOrderKey,
  context: DiscOrderContext = {},
) {
  return (
    compareKnownOrder(left.setId, right.setId, context.setOrder) ||
    left.slot - right.slot ||
    compareKnownOrder(left.mainStat, right.mainStat, context.mainStatOrder) ||
    right.level - left.level ||
    left.id.localeCompare(right.id)
  )
}

/** Level is an explicit alternative view; catalog order remains its tie-breaker. */
export function compareDiscLevelOrder(
  left: DiscOrderKey,
  right: DiscOrderKey,
  context: DiscOrderContext = {},
) {
  return right.level - left.level || compareDiscCatalogOrder(left, right, context)
}

function compareKnownOrder(
  left: string,
  right: string,
  order: ReadonlyMap<string, number> | undefined,
) {
  const leftRank = order?.get(left)
  const rightRank = order?.get(right)
  if (leftRank !== undefined || rightRank !== undefined)
    return (leftRank ?? Number.MAX_SAFE_INTEGER) - (rightRank ?? Number.MAX_SAFE_INTEGER)
  return left.localeCompare(right)
}
