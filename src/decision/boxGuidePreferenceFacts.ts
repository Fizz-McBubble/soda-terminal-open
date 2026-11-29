import { reviewedTeamPreferences } from './reviewedTeamPreferences'
import { reviewCurrent31ProductionPairwiseEvidence } from './current31ProductionPairwiseEvidence'
import {
  teamGuidePreferencePresentationSchema,
  type TeamGuidePreferencePresentation,
} from '../domain/teamGuidePreferencePresentation'
/** Private source/pairwise review; only existing rendered fields cross the query boundary. */
function guideForTeam(memberIds: readonly string[]): TeamGuidePreferencePresentation {
  const facts = reviewedTeamPreferences.forTeam(memberIds)
  const cautions = facts.flatMap((fact) =>
    reviewedTeamPreferences.performanceCautions.some((entry) => entry.claimId === fact.claimId)
      ? reviewCurrent31ProductionPairwiseEvidence(
          fact.preferredMemberIds,
          fact.alternativeMemberIds,
        ).comparisons.filter((row) => row.relation === 'opposes_preference')
      : [],
  )
  return teamGuidePreferencePresentationSchema.parse({
    contract: 'soda-team-guide-preference-presentation/v1',
    memberKey: [...memberIds].sort().join('|'),
    facts: facts.map(
      ({ claimId, preferredMemberIds, alternativeMemberIds, sourceVersion, reason }) => ({
        claimId,
        preferredMemberIds: [...preferredMemberIds],
        alternativeMemberIds: [...alternativeMemberIds],
        sourceVersion,
        reason,
      }),
    ),
    cautions: cautions.map(({ sourceUrl, evidenceVersion, phase, partition }) => ({
      sourceUrl,
      evidenceVersion,
      phase,
      partition,
    })),
  })
}

const accepted = reviewedTeamPreferences.acceptedFacts
const guides: Record<string, TeamGuidePreferencePresentation> = {}
for (const fact of accepted) {
  for (const members of [fact.preferredMemberIds, fact.alternativeMemberIds]) {
    const key = JSON.stringify([...members].sort())
    if (!Object.hasOwn(guides, key)) guides[key] = guideForTeam(members)
  }
}

// Compiled from the same effective guide version, including withdrawals and conflicts.
export const boxGuidePreferenceFacts = {
  guides,
  preferredPairs: accepted.map(
    (fact) =>
      [
        [...fact.preferredMemberIds].sort().join('|'),
        [...fact.alternativeMemberIds].sort().join('|'),
      ] as [string, string],
  ),
}
