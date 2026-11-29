import type { AccountDecisionAuthorityInput } from './accountDecisionAuthorityInput'
import { projectCurrent31ProductionDecisionUniverse } from './productionDecisionUniverse'
import { projectAccountDecisionAuthority } from './accountDecisionAuthority'
import { FullTeamIndexesRequired, ownedAdmittedBoxFormations } from './currentBoxTeamAdmission'
import { usesTeamStartupIntrinsicIndex } from './current31TeamIntrinsicIndex'

export function projectBoxAdmissionAuthority({
  roster,
  ownedAgentIds,
  preference,
  allocation,
  preferBoxAdmission,
  deferDiagnosticInference,
}: Pick<
  AccountDecisionAuthorityInput,
  'roster' | 'preference' | 'allocation' | 'deferDiagnosticInference'
> & {
  ownedAgentIds: readonly string[]
  preferBoxAdmission?: boolean
}) {
  // Template ids are exact portfolio selections, but the exhaustive Authority
  // deliberately has no legacy Engine-template crosswalk.  Do not let that
  // diagnostic blocker erase the Authority variants needed to replay the
  // selected identity; the real template constraint remains intact below in
  // `coordinateDecisionPortfolio`.
  const authorityPreference = preference.templateIds.length
    ? { ...preference, templateIds: [] }
    : preference
  let admitted =
    preferBoxAdmission &&
    preference.teamCount === 1 &&
    !preference.templateIds.length &&
    !preference.fixedAgentIds.length &&
    !preference.fixedBangbooIds.length
      ? ownedAdmittedBoxFormations(new Set(ownedAgentIds))
      : undefined
  if (!admitted?.length) admitted = undefined
  if (!admitted && usesTeamStartupIntrinsicIndex()) throw new FullTeamIndexesRequired()
  let exhaustiveCandidateScoring = projectCurrent31ProductionDecisionUniverse(roster, admitted)
  const decide = () =>
    projectAccountDecisionAuthority({
      deferDiagnosticInference,
      rankedFormations: exhaustiveCandidateScoring.authorityFormations,
      roster: roster,
      allocation,
      preference: authorityPreference,
      decisionIssueClassificationFingerprint:
        exhaustiveCandidateScoring.coverage.decisionIssueClassification.fingerprint,
    })
  let decisionAuthority = decide()
  if (
    admitted &&
    (decisionAuthority.status !== 'ready' || !decisionAuthority.recommendations.length)
  ) {
    if (usesTeamStartupIntrinsicIndex()) throw new FullTeamIndexesRequired()
    admitted = undefined
    exhaustiveCandidateScoring = projectCurrent31ProductionDecisionUniverse(roster)
    decisionAuthority = decide()
  }
  return { decisionAuthority, exhaustiveCandidateScoring, admitted }
}
