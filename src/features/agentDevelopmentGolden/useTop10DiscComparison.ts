import { useMemo } from 'react'
import { isGeneratedReference } from './top10Labels'
import type { GoldenTop10Data, LoadoutRow } from './types'

export function useTop10DiscComparison(data: GoldenTop10Data, selectedRow: LoadoutRow | undefined) {
  const discsById = useMemo(() => new Map(data.discs.map((disc) => [disc.id, disc])), [data.discs])
  const selectedDiscs = selectedRow?.discIds?.flatMap((id) => {
    const disc = discsById.get(id)
    return disc ? [disc] : []
  })
  const baselineDiscs = (data.baseline.discIds ?? []).flatMap((id) => {
    const disc = discsById.get(id)
    return disc ? [disc] : []
  })
  const baselineBySlot = new Map(baselineDiscs.map((disc) => [disc.slot, disc] as const))
  const baselineDiscIds = data.baseline.discIds
  const baselineHasCompleteDiscs =
    baselineDiscIds?.length === 6 &&
    new Set(baselineDiscIds).size === 6 &&
    baselineDiscs.length === 6 &&
    baselineBySlot.size === 6 &&
    baselineDiscs.every((disc) => disc.slot >= 1 && disc.slot <= 6)
  const baselineDeclared =
    data.baselineAvailability === 'unavailable'
      ? false
      : data.baselineAvailability === 'available'
        ? true
        : data.baselineKind
          ? data.baselineKind !== 'none'
          : baselineHasCompleteDiscs
  const baselineAvailable = baselineDeclared && baselineHasCompleteDiscs
  const showDifference = baselineAvailable && !isGeneratedReference(data, selectedRow)
  const changedSlots =
    showDifference &&
    !data.snapshot?.stale &&
    selectedDiscs?.length === 6 &&
    new Set(selectedDiscs.map((disc) => disc.slot)).size === 6 &&
    selectedDiscs.every((disc) => baselineBySlot.has(disc.slot))
      ? selectedDiscs
          .filter((disc) => baselineBySlot.get(disc.slot)?.id !== disc.id)
          .map((disc) => disc.slot)
          .sort((a, b) => a - b)
      : []
  const actualBaseline =
    baselineAvailable && (data.baselineKind ? data.baselineKind === 'actual' : baselineDeclared)

  return {
    selectedDiscs,
    baselineDiscs,
    baselineBySlot,
    baselineAvailable,
    showDifference,
    changedSlots,
    actualBaseline,
  }
}
