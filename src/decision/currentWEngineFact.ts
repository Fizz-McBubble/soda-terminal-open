import { hasCurrentWEngineProgression } from '../accounts/observedAgentFacts'
import type { AccountRoster, RosterAgent } from '../assault/types'

/** Display/trial identity only. An explicit ID wins even when progression is unknown. */
export function recordedWEngineId(agent: RosterAgent, copies: AccountRoster['wEngines']) {
  if (agent.wEngineDetails.id) return agent.wEngineDetails.id
  if (!agent.wEngineCopyId || !hasCurrentWEngineProgression(agent)) return undefined
  return copies?.find((copy) => copy.copyId === agent.wEngineCopyId)?.engineId
}
