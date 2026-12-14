import { currentGameDataSelection } from '../gameDataPacks/currentGameDataSelection'
import type { TeamDeploymentOrder } from './publicTeamDeploymentOrder'

export function isSunbringerRobinTeam(ids: readonly string[]) {
  return (
    currentGameDataSelection.gameVersion === '3.4' &&
    ids.length === 3 &&
    ids.includes('agent-sunbringer') &&
    ids.includes('agent-robin') &&
    new Set(ids).size === 3
  )
}

// Robin's Ultimate and Lucia's Dream entry each pass a Quick Assist to the next slot.
// This is a mechanical fallback for an unscored trio, independent of Mindscape and rating.
export function luciaRelayOrder(ids: readonly string[]): TeamDeploymentOrder | null {
  return isSunbringerRobinTeam(ids) && ids.includes('agent-lucia')
    ? ['agent-robin', 'agent-lucia', 'agent-sunbringer']
    : null
}
