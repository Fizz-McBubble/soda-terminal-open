import type { DiscPreference } from '../../accounts/discPreference'
import { history } from '../../warehouse/absoluteDiscRetentionScoring'
import discData from '../../data/drive-disc-data.v1.json'
import { discSetPatterns, discSetTarget } from '../../accounts/discSetTarget'
import {
  customMainStatsSchema,
  discSetSelectionSchema,
} from '../../accounts/developmentComparisonParametersSchema'
import { publicAssetCatalog, publicAssetDiscSetById } from '../../application/publicAssetCatalog'
import type { DriveDisc } from '../../domain/schemas'
import { teamDiscCompletion } from '../../domain/teamDiscCompletion'
import {
  provenInventoryShortages,
  searchTeamAssignments,
  type TeamSearchDomain,
  type PhysicalAssignment,
} from '../../optimizer/searchTeamAssignments'
import type { ScheduledAgent } from './scheduledAgents'
import { getTrainingSource } from './trainingBudget'

export type TrialRoster = {
  agents: readonly {
    agentId: string
    owned: boolean
    equippedDiscIds?: string[] | null
    wEngineCopyId?: string | null
  }[]
  wEngines?: readonly {
    copyId?: string
    engineId: string
    level: number
    refinement: number
    equippedAgentId?: string | null
  }[]
}
export type TrialInventory = { roster: TrialRoster | null; discs: readonly DriveDisc[] }
export type TrialMember = {
  agentId: string
  preference: DiscPreference
  copyId?: string
  engineId?: string
}
export function trialPresets(agent: ScheduledAgent): DiscPreference[] {
  const source = getTrainingSource(agent)
  const stats = customMainStatsSchema.safeParse(source?.mainStats)
  if (!source || !stats.success) return []
  return source.discOptions.flatMap((option) => {
    const parsed = discSetSelectionSchema.safeParse(option)
    if (!parsed.success || !discSetTarget(parsed.data)) return []
    return [{ sets: parsed.data, mainStats: stats.data }]
  })
}

function uniqueIds(ids: string[]) {
  const seen = new Set<string>(),
    ambiguous = new Set<string>()
  for (const id of ids) {
    if (seen.has(id)) ambiguous.add(id)
    seen.add(id)
  }
  for (const id of ambiguous) seen.delete(id)
  return seen
}

// Feed the shared enhancement-history validator only the S-rank rules already
// shipped for displaying discs. No build profiles or damage models are needed.
const rules = discData.rules
export const trialDiscRules = {
  sourceIds: discData.sources.map((source) => source.id),
  standardRarity: 'S',
  enhancementInterval: 3,
  maxSubStats: 4,
  mainStatsBySlot: rules.mainStatsBySlot,
  rarities: {
    S: {
      maxLevel: rules.maxLevelByRarity.S,
      initialLineCounts: [3, 4],
      steps: Object.fromEntries(
        rules.subStatStepsByRarity.S.map((row) => [row.stat, row.baseValue]),
      ),
    },
  },
}
export function trialInventory({ discs, roster }: TrialInventory) {
  const uniqueAgents = uniqueIds(roster?.agents.map((a) => a.agentId) ?? [])
  const agents = new Set(
    roster?.agents.filter((a) => a.owned && uniqueAgents.has(a.agentId)).map((a) => a.agentId),
  )
  const wearers = new Map<string, string>()
  const engineWearers = new Map<string, string>()
  const record = (map: Map<string, string>, id: string, owner: string) => {
    map.set(id, map.has(id) && map.get(id) !== owner ? 'unknown' : owner)
  }
  for (const a of roster?.agents ?? []) {
    for (const id of a.equippedDiscIds ?? []) record(wearers, id, a.agentId)
    if (a.wEngineCopyId) record(engineWearers, a.wEngineCopyId, a.agentId)
  }
  const copies = roster?.wEngines ?? []
  const ids = uniqueIds(copies.flatMap((row) => (row.copyId ? [row.copyId] : [])))
  const engines = copies.flatMap((row) => {
    if (!row.copyId || !ids.has(row.copyId)) return []
    const engine = publicAssetCatalog.wengines.find((e) => e.stableId === row.engineId)
    if (!engine) return []
    if (row.equippedAgentId) record(engineWearers, row.copyId, row.equippedAgentId)
    return [{ ...row, copyId: row.copyId, engine, wearer: engineWearers.get(row.copyId) }]
  })
  const discIds = uniqueIds(discs.map((d) => d.id))
  const pool = discs.filter((disc) => {
    if (disc.rarity !== 'S' || !discIds.has(disc.id) || !publicAssetDiscSetById.has(disc.setId))
      return false
    try {
      history({ ...disc, rarity: disc.rarity }, trialDiscRules)
      return true
    } catch {
      return false
    }
  })
  return {
    pool,
    wearers,
    engines,
    agents: publicAssetCatalog.agents.filter((a) => agents.has(a.stableId)),
  }
}
export type TrialData = ReturnType<typeof trialInventory>

export function fitTrial(
  agent: ScheduledAgent,
  members: TrialMember[],
  data: TrialData,
  idleOnly: boolean,
  budget?: { nodes: number; evaluations: number },
) {
  if (
    !getTrainingSource(agent) ||
    members.length !== 3 ||
    members[0]?.agentId !== agent.stableId ||
    new Set(members.map((m) => m.agentId)).size !== 3 ||
    members.slice(1).some((m) => !data.agents.some((a) => a.stableId === m.agentId))
  )
    return { kind: 'members' } as const
  const reserved = new Set<string>()
  const domains: TeamSearchDomain<PhysicalAssignment>[] = []
  for (const { agentId, preference, copyId, engineId } of members) {
    if (copyId) {
      const item = data.engines.find((e) => e.copyId === copyId)
      const specialty =
        agentId === agent.stableId
          ? agent.specialty
          : data.agents.find((a) => a.stableId === agentId)?.specialty
      if (
        !item ||
        (engineId && engineId !== item.engineId) ||
        reserved.has(copyId) ||
        !specialty ||
        item.engine.specialty !== specialty
      )
        return { kind: 'engine' } as const
      reserved.add(copyId)
    }
    const { sets, secondarySetIds } = preference
    if (sets && !discSetTarget(sets, secondarySetIds)) return { kind: 'conditions' } as const
    const patterns = sets
      ? discSetPatterns(sets, secondarySetIds).map((p) =>
          Object.fromEntries(p.map((row) => [row.entityId, row.count])),
        )
      : undefined
    // Derive the allowed union from the same patterns the search must fulfill.
    const allowed = patterns && new Set(patterns.flatMap(Object.keys))
    const slots: DriveDisc[][] = Array.from({ length: 6 }, () => [])
    for (const disc of data.pool) {
      if ((idleOnly && data.wearers.has(disc.id)) || (allowed && !allowed.has(disc.setId))) continue
      const slot = disc.slot
      if (slot === 4 || slot === 5 || slot === 6) {
        const choices: readonly string[] | undefined = preference.mainStats?.[slot]
        if (choices?.length && !choices.includes(disc.mainStat)) continue
      }
      slots[slot - 1]!.push(disc)
    }
    const rank = (d: DriveDisc) =>
      data.wearers.get(d.id) === agentId ? 0 : data.wearers.has(d.id) ? 2 : 1
    const preferredOrder = (a: DriveDisc, b: DriveDisc) => rank(a) - rank(b) || b.level - a.level
    domains.push({
      agentId,
      patterns,
      slots,
      preferredOrder,
      compile: (discs) => ({ agentId, discs: discs.map((disc) => ({ disc })) }),
    })
  }
  const shortages = provenInventoryShortages(domains)
  // A missing slot can be the same disc as a missing set piece. Never add the two counts.
  const shortage = shortages.find((s) => s.kind === 'slot') ?? shortages[0]
  if (shortage) return { kind: 'shortage', shortage } as const
  // With no scoring objective the only constraints left within a slot are set and
  // physical identity. Two teammates can consume at most two candidates in it.
  for (const domain of domains) {
    domain.slots = domain.slots.map((discs) => {
      const kept = new Map<string, number>()
      return discs.sort(domain.preferredOrder).filter((disc) => {
        const key = domain.patterns ? disc.setId : '*'
        const n = kept.get(key) ?? 0
        kept.set(key, n + 1)
        return n < 3
      })
    })
  }
  const { selected, evidence } = searchTeamAssignments([], domains, undefined, budget)
  if (evidence.status === 'budget_exhausted') return { kind: 'incomplete' } as const
  const assignments = selected.map((m) => ({
    agentId: m.agentId,
    discIds: m.discs.map((choice) => choice.disc.id),
  }))
  if (
    !teamDiscCompletion(
      members.map((m) => m.agentId),
      assignments,
      data.pool,
    ).complete
  )
    return { kind: 'conditions' } as const
  return { kind: 'ready', selected } as const
}
