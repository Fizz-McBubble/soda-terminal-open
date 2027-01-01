import type { DevelopmentValueBenchmarkInput } from './developmentValueBenchmarkProjection'
import { resolveWEngine } from './wEngineResolver'

export function personalEquipmentSelection(input: DevelopmentValueBenchmarkInput) {
  const agent = input.warehouse.roster.agents.find(
    (item) => item.agentId === input.agentId && item.owned,
  )
  const resolution = resolveWEngine({
    agent,
    legacyWEngines: input.warehouse.roster.wEngines,
  })
  const engine = input.parameters?.wEngine
    ? { ...input.parameters.wEngine, source: 'agent_current_fact' as const }
    : resolution.current
  const engineAscension =
    input.parameters?.wEngine?.ascension ??
    (agent && agent.wEngineDetails.id === engine?.engineId
      ? (agent.wEngineDetails.ascension ?? undefined)
      : undefined)
  const potential = input.parameters?.potential ?? agent?.potentialImage
  const engineKey = engine
    ? `${engine.engineId}:p${engine.refinement}:lv${engine.level}:asc${engineAscension ?? 'derived'}`
    : 'missing'
  return { agent, engine, engineAscension, potential, engineKey }
}
