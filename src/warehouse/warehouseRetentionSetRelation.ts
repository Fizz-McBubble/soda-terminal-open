import type { QualityEvidence } from './absoluteDiscRetentionContract'

export type RetentionDiscSetRelationship =
  | 'primary'
  | 'secondary'
  | 'potential'
  | 'conditional'
  | 'mismatch'
  | 'unknown'

/**
 * setFit/twoPieceFit establish effect utility only. A primary or secondary
 * relationship additionally requires the current set in a named complete plan.
 */
export function retentionDiscSetRelationship(
  setId: string | undefined,
  use: Pick<
    QualityEvidence,
    'setFit' | 'recommendationSetFit' | 'twoPieceFit' | 'fourPieceFit' | 'branchSetPlan'
  >,
): RetentionDiscSetRelationship {
  if (!setId) return 'unknown'
  if (
    use.setFit === 'incompatible' ||
    (use.twoPieceFit === 'incompatible' && use.fourPieceFit === 'incompatible')
  )
    return 'mismatch'
  const plan = use.branchSetPlan
  if (plan?.primarySetIds.includes(setId)) {
    if (
      (plan.pattern === '4+2' || plan.pattern === '4+unconfirmed') &&
      use.fourPieceFit === 'incompatible'
    )
      return 'potential'
    if (plan.pattern === '2+2+2' && use.twoPieceFit === 'incompatible') return 'potential'
    return 'primary'
  }
  if (plan?.secondarySetIds.includes(setId) && use.twoPieceFit !== 'incompatible')
    return 'secondary'
  if (use.setFit === 'conditional') return 'conditional'
  return 'potential'
}

/** Only an exact recommended main or secondary set relation supports player-facing use. */
export function retentionUseMatchesRecommendedSet(
  setId: string | undefined,
  use: Pick<
    QualityEvidence,
    'mainFit' | 'setFit' | 'recommendationSetFit' | 'twoPieceFit' | 'fourPieceFit' | 'branchSetPlan'
  >,
) {
  if (use.mainFit === 'incompatible' || use.recommendationSetFit === 'incompatible') return false
  const relationship = retentionDiscSetRelationship(setId, use)
  return relationship === 'primary' || relationship === 'secondary'
}
