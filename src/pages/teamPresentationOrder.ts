import { orderTeamMembersForDisplay } from '../application/teamMemberDisplayOrder'
import { isCompleteFiniteTeamPlay } from '../domain/finiteTeamPlayContract'
import { canonicalTeamPlayIdentity } from '../domain/teamPlayMechanismContract'
import type { TeamLoadoutOverviewItem } from './teamLoadoutOverviewTypes'

export function selectedTeamPlayId(
  item: Pick<TeamLoadoutOverviewItem, 'agentIds' | 'playDirection'>,
) {
  const play = item.playDirection
  return play &&
    item.agentIds.length === 3 &&
    isCompleteFiniteTeamPlay(play, [...item.agentIds].sort().join('|'))
    ? canonicalTeamPlayIdentity(play)
    : null
}

export function teamPresentationOrder(
  item: Pick<TeamLoadoutOverviewItem, 'agentIds' | 'deploymentOrder' | 'playDirection'>,
) {
  return orderTeamMembersForDisplay(
    item.agentIds,
    (id) => id,
    item.deploymentOrder,
    selectedTeamPlayId(item),
  ).slice(0, 3)
}
