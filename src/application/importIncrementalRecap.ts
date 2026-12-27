import type { AccountFacts } from '../assetQuickRead/accountImportRecoverySupport'
import type { RosterAgent } from '../assault/types'
import { driveDiscFactIdentity } from '../domain/driveDiscFactIdentity'
import { resolveCurrentReleasedIdentity } from '../gameDataPacks/currentReleasedIdentityMap'
import { publicAssetCatalog } from './publicAssetCatalog'

const agentReleaseRank = new Map<string, number>(
  publicAssetCatalog.agents.map((entry, index) => [entry.stableId, index]),
)

function releaseOrderRank(agentId: string): number {
  const canonical = resolveCurrentReleasedIdentity(agentId)
  return agentReleaseRank.get(canonical) ?? agentReleaseRank.get(agentId) ?? Number.MAX_SAFE_INTEGER
}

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
  removedSDiscs?: number
  totalSDiscs: number
  netDiscDelta: number
  lowerRankChanges: {
    rank: 'A' | 'B'
    added: number
    updated: number
    removed: number
  }[]
  newAgents: ImportNewAgentRecap[]
  upgradedAgents: ImportUpgradedAgentRecap[]
  hasMeaningfulChanges: boolean
}

function sumActiveSkills(agent: RosterAgent): number {
  const s = agent.skillLevels
  return (s.basic ?? 0) + (s.dodge ?? 0) + (s.assist ?? 0) + (s.special ?? 0) + (s.chain ?? 0)
}

export function computeImportIncrementalRecap(
  before: AccountFacts,
  after: AccountFacts,
): ImportIncrementalRecap {
  const beforeDiscById = new Map(before.discs.map((disc) => [disc.id, disc]))
  const afterRanks = new Map(after.discs.map((disc) => [disc.id, disc.rarity]))
  const lower = {
    A: { rank: 'A' as const, added: 0, updated: 0, removed: 0 },
    B: { rank: 'B' as const, added: 0, updated: 0, removed: 0 },
  }

  let newSDiscs = 0
  let newMaxedSDiscs = 0
  let upgradedSDiscs = 0
  let removedSDiscs = 0
  let totalSDiscs = 0

  for (const disc of before.discs) {
    if (afterRanks.get(disc.id) === disc.rarity) continue
    if (disc.rarity === 'S') removedSDiscs += 1
    if (disc.rarity === 'A' || disc.rarity === 'B') lower[disc.rarity].removed += 1
  }

  for (const disc of after.discs) {
    const prev = beforeDiscById.get(disc.id)
    if (disc.rarity === 'A' || disc.rarity === 'B') {
      // Count physical records, ignoring timestamps, tags and substat order on a repeat read.
      const counts = lower[disc.rarity]
      if (prev?.rarity !== disc.rarity) counts.added += 1
      else if (driveDiscFactIdentity(prev) !== driveDiscFactIdentity(disc)) counts.updated += 1
      continue
    }
    if (disc.rarity !== 'S') continue
    totalSDiscs += 1
    if (prev?.rarity !== 'S') {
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

  newAgents.sort(
    (a, b) =>
      releaseOrderRank(a.agentId) - releaseOrderRank(b.agentId) ||
      b.level - a.level ||
      b.mindscape - a.mindscape ||
      a.agentId.localeCompare(b.agentId),
  )
  upgradedAgents.sort(
    (a, b) =>
      releaseOrderRank(a.agentId) - releaseOrderRank(b.agentId) ||
      b.nextLevel - a.nextLevel ||
      b.nextMindscape - a.nextMindscape ||
      a.agentId.localeCompare(b.agentId),
  )

  const netDiscDelta = after.discs.length - before.discs.length
  const lowerRankChanges = Object.values(lower).filter(
    ({ added, updated, removed }) => added || updated || removed,
  )
  const hasMeaningfulChanges =
    lowerRankChanges.length > 0 ||
    newSDiscs > 0 ||
    newMaxedSDiscs > 0 ||
    upgradedSDiscs > 0 ||
    removedSDiscs > 0 ||
    newAgents.length > 0 ||
    upgradedAgents.length > 0

  return {
    newSDiscs,
    newMaxedSDiscs,
    upgradedSDiscs,
    removedSDiscs,
    totalSDiscs,
    netDiscDelta,
    lowerRankChanges,
    newAgents,
    upgradedAgents,
    hasMeaningfulChanges,
  }
}
