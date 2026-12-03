export const bangbooReferenceLevel = 60

/** A comparison reference. Unrecorded ownership and observed account stars stay separate. */
export function bangbooReferenceStars(rarity: string | null | undefined): 1 | 5 {
  return rarity === 'S' ? 1 : 5
}

/** Level-60 Bangboo active and chain skills grow with additional ability stars. */
export function bangbooBaseSkillLevelForStars(stars: number): number | null {
  return Number.isInteger(stars) && stars >= 1 && stars <= 5 ? 5 + stars : null
}
