import { currentGameDataSelection } from '../gameDataPacks/currentGameDataSelection'

export function isSunbringerRobinTeam(ids: readonly string[]) {
  return (
    currentGameDataSelection.gameVersion === '3.4' &&
    ids.length === 3 &&
    ids.includes('agent-sunbringer') &&
    ids.includes('agent-robin') &&
    new Set(ids).size === 3
  )
}
