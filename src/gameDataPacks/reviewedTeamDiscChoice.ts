import type { CandidateSetPlan } from './candidateSetPlans'
import reviews from './data/reviewed-team-loadout-references.3.4.json'

type TeamLoadoutReference = (typeof reviews.entries)[number]

export const explicitGuideTeamDiscPrefix = 'guide-disc:'
const ratedTeamDiscPrefix = 'rated-disc:'

export function ratedTeamDiscDirectionId(reference: TeamLoadoutReference) {
  return ratedTeamDiscPrefix + reference.playId + ':' + reference.evidence
}

export function findRatedTeamDiscDirection(memberIds: readonly string[], directionId: string) {
  if (!directionId.startsWith(ratedTeamDiscPrefix)) return undefined
  const team = [...memberIds].sort().join('|')
  return reviews.entries.find(
    (entry) => entry.members === team && ratedTeamDiscDirectionId(entry) === directionId,
  )
}

export function isExplicitTeamDiscChoice(directionId: string) {
  return (
    directionId.startsWith(ratedTeamDiscPrefix) ||
    directionId.startsWith(explicitGuideTeamDiscPrefix)
  )
}

export function reviewedRatingMatchesSetPlan(
  pair: TeamLoadoutReference['pairs'][number],
  plan: CandidateSetPlan,
) {
  return (
    plan.pattern === '4+2' &&
    plan.primarySetIds.includes(pair.four) &&
    plan.secondarySetIds.includes(pair.two)
  )
}
