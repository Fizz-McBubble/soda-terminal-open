import { targetTeamBuildDirectionConditions } from '../application/targetTeamEffectivePotentialConditions'
import { getAgentName } from '../application/publicRosterNames'
import { findReviewedTeamLoadoutReference } from '../gameDataPacks/currentReviewedTeamLoadoutReferences'
import { getCandidateWarehouseConstraintForTeam } from '../gameDataPacks/candidateWarehouseConstraints'
import {
  explicitGuideTeamDiscPrefix,
  ratedTeamDiscDirectionId,
  reviewedRatingMatchesSetPlan,
} from '../gameDataPacks/reviewedTeamDiscChoice'
import {
  resolveReviewedTeamDiscDirections,
  reviewedTeamDiscDirections,
} from '../gameDataPacks/reviewedTeamDiscConditions'
import {
  getCandidateSetLabels,
  getCandidateWEngineLabels,
} from '../application/publicCandidateLabels'

const comparisonNotes: Readonly<Record<string, string>> = {
  'miyoushe-79904588-sunbringer-robin-rina-penetration':
    '同副词条投入，按180秒战斗倒计时模拟。低防御场星之碑略优，高防御场穿透套略优。',
  'miyoushe-79908448-roxy-robin-sunbringer-bloodwing':
    '同副词条投入和出招顺序，按180秒战斗倒计时模拟。两场赤翼夜曲四件的整队伤害均比静听嘉音四件高约7.2%。',
}

export function teamPlanBuildDirections(
  input: Omit<
    Parameters<typeof targetTeamBuildDirectionConditions>[0],
    'developmentTeamDirection'
  > & {
    ratedTeamPlayId?: string | null
  },
) {
  const { memberIds, ratedTeamPlayId } = input
  const reference = findReviewedTeamLoadoutReference(memberIds, ratedTeamPlayId ?? undefined)
  const referenceEngines: Readonly<Record<string, string | undefined>> | undefined =
    reference?.engines
  const conditions = targetTeamBuildDirectionConditions(input)
  return memberIds.flatMap((agentId) => {
    const name = getAgentName(agentId)
    const pair = reference?.pairs.find((item) => item.agentId === agentId)
    const guides = reviewedTeamDiscDirections.flatMap((direction) => {
      if (direction.agentId !== agentId) return []
      const resolved = (directionId: string) => ({
        ...conditions,
        memberIds,
        selectedDirectionIdByAgentId: {
          ...conditions.selectedDirectionIdByAgentId,
          [agentId]: directionId,
        },
      })
      const [match] = resolveReviewedTeamDiscDirections(agentId, resolved(direction.id))
      if (!match) return []
      const engines = Object.entries(match.wEngineIdsByAgentId ?? {})
      const different =
        (pair && !reviewedRatingMatchesSetPlan(pair, match.setPlan)) ||
        engines.some(([id, engineId]) => referenceEngines?.[id] !== engineId)
      if (pair && !different && !direction.requiresExplicitSelection) return []
      const directionId = different ? explicitGuideTeamDiscPrefix + direction.id : direction.id
      const constraint = getCandidateWarehouseConstraintForTeam(agentId, resolved(directionId))
      if (constraint?.reviewedTeamDirectionId !== directionId) return []
      return [
        {
          agentId,
          directionId,
          label: [
            name,
            '攻略配装',
            getCandidateSetLabels([...match.setPlan.primarySetIds]).join(' / '),
            ...engines.map(
              ([id, engineId]) =>
                `${getAgentName(id)}・${getCandidateWEngineLabels([engineId])[0]}`,
            ),
          ].join(' · '),
          note: comparisonNotes[direction.id] ?? match.boundary,
          different,
        },
      ]
    })
    const rated =
      reference && pair && guides.some((guide) => guide.different)
        ? [
            {
              agentId,
              directionId: ratedTeamDiscDirectionId(reference),
              label: `${name} · 评级实装 · ${getCandidateSetLabels([pair.four])[0]}`,
              note: undefined,
            },
          ]
        : []
    return [...rated, ...guides]
  })
}
