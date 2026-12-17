import type { AccountFacts } from '../assetQuickRead/accountImportRecoverySupport'
import type { RosterAgent } from '../assault/types'

export type ImportNewAgentRecap = {
  agentId: string
  level: number
  mindscape: number
}

export type ImportUpgradedAgentRecap = {
  agentId: string
  previousLevel: number
  nextLevel: number
  previousMindscape: number
  nextMindscape: number
  coreDelta: number
  skillDelta: number
  wEngineChanged: boolean
  wEngineLevelUp: boolean
  wEngineRefinementUp: boolean
}

export type ImportIncrementalRecap = {
  newSDiscs: number
  newMaxedSDiscs: number
  upgradedSDiscs: number
  totalSDiscs: number
  netDiscDelta: number
  newAgents: ImportNewAgentRecap[]
  upgradedAgents: ImportUpgradedAgentRecap[]
  hasMeaningfulChanges: boolean
}

function sumActiveSkills(agent: RosterAgent): number {
  const s = agent.skillLevels
  return (
    (s.basic ?? 0) +
    (s.dodge ?? 0) +
    (s.assist ?? 0) +
    (s.special ?? 0) +
    (s.chain ?? 0)
  )
}

export function computeImportIncrementalRecap(
  before: AccountFacts,
  after: AccountFacts,
): ImportIncrementalRecap {
  const beforeDiscById = new Map(before.discs.map((disc) => [disc.id, disc]))

  let newSDiscs = 0
  let newMaxedSDiscs = 0
  let upgradedSDiscs = 0
  let totalSDiscs = 0

  for (const disc of after.discs) {
    if (disc.rarity !== 'S') continue
    totalSDiscs += 1
    const prev = beforeDiscById.get(disc.id)
    if (!prev) {
      newSDiscs += 1
      if (disc.level >= 15) newMaxedSDiscs += 1
    } else if (disc.level > prev.level) {
      upgradedSDiscs += 1
      if (prev.level < 15 && disc.level >= 15) newMaxedSDiscs += 1
    }
  }

  const beforeAgents = new Map(
    (before.roster?.roster.agents ?? []).map((agent) => [agent.agentId, agent]),
  )
  const afterAgents = after.roster?.roster.agents ?? []

  const newAgents: ImportNewAgentRecap[] = []
  const upgradedAgents: ImportUpgradedAgentRecap[] = []

  for (const next of afterAgents) {
    if (!next.owned) continue
    const prev = beforeAgents.get(next.agentId)
    if (!prev || !prev.owned) {
      newAgents.push({
        agentId: next.agentId,
        level: next.level,
        mindscape: next.mindscape,
      })
      continue
    }

    const levelUp = next.level > prev.level
    const mindscapeUp = next.mindscape > prev.mindscape
    const coreDelta = Math.max(0, (next.skillLevels.core ?? 0) - (prev.skillLevels.core ?? 0))
    const skillDelta = Math.max(0, sumActiveSkills(next) - sumActiveSkills(prev))
    const wEngineChanged = Boolean(
      next.wEngineDetails.id && next.wEngineDetails.id !== prev.wEngineDetails.id,
    )
    const wEngineLevelUp =
      !wEngineChanged &&
      Boolean(next.wEngineDetails.id) &&
      (next.wEngineDetails.level ?? 0) > (prev.wEngineDetails.level ?? 0)
    const wEngineRefinementUp =
      !wEngineChanged &&
      Boolean(next.wEngineDetails.id) &&
      (next.wEngineDetails.refinement ?? 0) > (prev.wEngineDetails.refinement ?? 0)

    if (
      levelUp ||
      mindscapeUp ||
      coreDelta > 0 ||
      skillDelta > 0 ||
      wEngineChanged ||
      wEngineLevelUp ||
      wEngineRefinementUp
    ) {
      upgradedAgents.push({
        agentId: next.agentId,
        previousLevel: prev.level,
        nextLevel: next.level,
        previousMindscape: prev.mindscape,
        nextMindscape: next.mindscape,
        coreDelta,
        skillDelta,
        wEngineChanged,
        wEngineLevelUp,
        wEngineRefinementUp,
      })
    }
  }

  const netDiscDelta = after.discs.length - before.discs.length
  const hasMeaningfulChanges =
    newSDiscs > 0 ||
    newMaxedSDiscs > 0 ||
    upgradedSDiscs > 0 ||
    newAgents.length > 0 ||
    upgradedAgents.length > 0

  return {
    newSDiscs,
    newMaxedSDiscs,
    upgradedSDiscs,
    totalSDiscs,
    netDiscDelta,
    newAgents,
    upgradedAgents,
    hasMeaningfulChanges,
  }
}
