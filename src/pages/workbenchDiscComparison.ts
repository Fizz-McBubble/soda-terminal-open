export function countDiscReplacements(
  currentDiscIds: readonly string[],
  discs: readonly { id: string; slot: number }[],
  candidateChoices: readonly { disc: { id: string } }[],
) {
  const hasComparablePlan = candidateChoices.length === 6
  const currentDiscs = discs.filter((disc) => currentDiscIds.includes(disc.id))
  return hasComparablePlan &&
    currentDiscIds.length === 6 &&
    new Set(currentDiscIds).size === 6 &&
    currentDiscs.length === 6 &&
    new Set(currentDiscs.map((disc) => disc.slot)).size === 6
    ? candidateChoices.filter((choice) => !currentDiscIds.includes(choice.disc.id)).length
    : undefined
}
