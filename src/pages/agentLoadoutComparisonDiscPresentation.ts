import type { DriveDisc } from '../domain/schemas'
import type { DiscFact } from '../features/agentDevelopmentGolden/types'
import type { DevelopmentCandidateAlternativesQueryResult } from '../application/calculationQueryContract'
import { getAgentName } from '../application/publicRosterNames'
import { presentDiscFactFromChoice } from './discFactPresentation'
import { displayDiscMainValue, displayDriveDiscSet } from './publicDiscFacts'

export function agentComparisonSetSummary(
  discs: readonly DriveDisc[],
  pattern?: '4+2' | '2+2+2' | 'scattered',
) {
  const counts = new Map<string, number>()
  for (const disc of discs) counts.set(disc.setId, (counts.get(disc.setId) ?? 0) + 1)
  const pieces = [...counts.entries()]
    .toSorted(([, left], [, right]) => right - left)
    .map(([setId, count]) => `${displayDriveDiscSet(setId)} ${count}件`)
  return pattern
    ? `${pattern === 'scattered' ? '散搭' : pattern}：${pieces.join(' + ')}`
    : pieces.join(' + ')
}

export function projectAgentLoadoutComparisonDiscs(input: {
  agentId: string
  baseline: readonly DriveDisc[]
  savedBaselineDiscs: readonly DriveDisc[]
  currentPlanDiscs: readonly DriveDisc[]
  alternatives: DevelopmentCandidateAlternativesQueryResult['candidates']
  conflicts: ReadonlyMap<string, string[]>
  roster: readonly { agentId: string; equippedDiscIds?: readonly string[] | null }[]
}) {
  const {
    agentId,
    baseline,
    savedBaselineDiscs,
    currentPlanDiscs,
    alternatives,
    conflicts,
    roster,
  } = input
  const equippedByDisc = new Map<string, Set<string>>()
  for (const agent of roster) {
    for (const discId of agent.equippedDiscIds ?? []) {
      const owners = equippedByDisc.get(discId) ?? new Set<string>()
      owners.add(agent.agentId)
      equippedByDisc.set(discId, owners)
    }
  }
  const allDiscIds = [
    ...new Set([
      ...baseline.map((disc) => disc.id),
      ...savedBaselineDiscs.map((disc) => disc.id),
      ...currentPlanDiscs.map((disc) => disc.id),
      ...alternatives.flatMap((plan) => plan.loadouts[0]?.discs.map((item) => item.disc.id) ?? []),
    ]),
  ]
  const snapshotDiscById = new Map(
    [
      ...baseline,
      ...savedBaselineDiscs,
      ...currentPlanDiscs,
      ...alternatives.flatMap((plan) => plan.loadouts[0]?.discs.map((item) => item.disc) ?? []),
    ].map((disc) => [disc.id, disc]),
  )
  const discs = allDiscIds.flatMap((id) => {
    const disc = snapshotDiscById.get(id)
    if (!disc) return []
    const set = displayDriveDiscSet(disc.setId)
    const choice =
      alternatives
        .flatMap((plan) => plan.loadouts[0]?.discs ?? [])
        .find((item) => item.disc.id === id) ?? null
    const equipped = equippedByDisc.get(id) ?? new Set<string>()
    const saved = new Set(conflicts.get(id))
    const users = [...new Set([...equipped, ...saved])].map<
      NonNullable<DiscFact['conflicts']>[number]
    >((ownerId) => {
      const usage = equipped.has(ownerId)
        ? saved.has(ownerId)
          ? 'equipment_and_plan'
          : 'current_equipment'
        : 'saved_plan'
      return { agentId: ownerId, name: getAgentName(ownerId), usage }
    })
    return [
      {
        ...presentDiscFactFromChoice({
          agentId,
          disc,
          choice,
          set,
          mainValue: displayDiscMainValue(disc),
        }),
        conflicts: users,
      },
    ]
  })
  return discs
}
