import type { OrderedDiscImportSource } from '../domain/discOrderSource'
import { scanPosition } from '../domain/discOrdering'
import { driveDiscFactIdentity } from '../domain/driveDiscFactIdentity'
import type { DriveDisc } from '../domain/schemas'
import type { AssetQuickReadCandidate } from './snapshotAdapter'

// At import only. Preserve an observed order through a refresh, never a
// prior mark or an authorization to click. One changed panel invalidates the
// whole layout. Identical panels consume slots but remain unselectable.
export function bindObservedDiscOrder<T extends DriveDisc>(
  candidate: AssetQuickReadCandidate,
  observed: T[],
  previous: readonly DriveDisc[],
  equippedBefore: ReadonlySet<string>,
): (T & { importSource?: OrderedDiscImportSource })[] {
  if (
    !candidate.agents.length ||
    candidate.counts.agents !== candidate.agents.length ||
    !candidate.agents.every((a) => a.observedFields.includes('equippedDiscIds'))
  )
    return observed
  const equipped = new Set(candidate.agents.flatMap((a) => a.equippedSourceIds))
  const atRead = (disc: DriveDisc) => equipped.has(disc.importSource?.sourceId ?? '')
  const asOf = Date.parse(candidate.capturedAt)
  if (
    observed.some(
      (d) =>
        d.importSource?.adapter !== 'asset-quick-read' ||
        d.importSource.capturedAt !== candidate.capturedAt,
    )
  )
    return observed
  const prior = previous.filter((d) => d.rarity === 'S')
  const current = observed.filter((d) => d.rarity === 'S')
  function calibrate() {
    if (
      !prior.length ||
      prior.length !== current.length ||
      current.length !== candidate.counts.sDiscs
    )
      return
    const batch = prior[0]!.importBatchId
    if (!batch) return
    const slots = new Set<number>()
    const groups = new Map<string, number[]>()
    // A scan has no game instance ID. Between two Quick Reads we do have
    // that ID, so identical replacements or swaps must not inherit a slot.
    const adapter = prior[0]!.importSource?.adapter
    const key = (disc: DriveDisc, worn: boolean) =>
      driveDiscFactIdentity(disc) +
      (worn ? ':1' : ':0') +
      (adapter === 'asset-quick-read' ? ':' + disc.importSource?.sourceId : '')
    for (const disc of prior) {
      const source: OrderedDiscImportSource | undefined = disc.importSource
      if (
        !source ||
        source.adapter !== adapter ||
        source.capturedAt !== prior[0]!.importSource?.capturedAt ||
        disc.importBatchId !== batch ||
        !(Date.parse(source.capturedAt ?? '') < asOf)
      )
        return
      const slot =
        source.adapter === 'asset-quick-read' ? source.scanSequence : scanPosition(disc)?.sequence
      if (
        !slot ||
        !Number.isSafeInteger(slot) ||
        slot < 1 ||
        slot > prior.length ||
        slots.has(slot)
      )
        return
      slots.add(slot)
      const group = key(disc, source.equippedAtRead ?? equippedBefore.has(disc.id))
      const indexes = groups.get(group) ?? []
      indexes.push(slot)
      groups.set(group, indexes)
    }
    const positions = new Map<string, number>()
    for (const disc of current) {
      const slot = groups.get(key(disc, atRead(disc)))?.pop()
      if (!slot) return
      positions.set(disc.id, slot)
    }
    return positions
  }
  const positions = calibrate()
  return observed.map((disc) => {
    const scanSequence = positions?.get(disc.id)
    const source: OrderedDiscImportSource = { ...disc.importSource! }
    delete source.scanSequence
    return {
      ...disc,
      importSource: {
        ...source,
        equippedAtRead: atRead(disc),
        ...(scanSequence ? { scanSequence } : {}),
      },
    }
  })
}
