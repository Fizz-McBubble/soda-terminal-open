import { discSetPatterns } from '../accounts/discSetTarget'
import { matchesCustomMainStats } from '../decision/warehouseFit'
import type {
  TargetTeamWarehouseFitQueryResult as Fit,
  TargetTeamEquipmentParameterSelection as Selection,
} from '../application/calculationQueryContract'
import type {
  CustomMainStats,
  TeamDiscFit,
} from '../accounts/developmentComparisonParametersSchema'

export function hasAgentDiscPreference(discFit: TeamDiscFit | undefined, agentId?: string) {
  if (!discFit || !agentId) return false
  return Boolean(
    discFit.byAgent[agentId] ||
    discFit.secondarySetIdsByAgent?.[agentId]?.length ||
    discFit.mainStatsByAgent?.[agentId],
  )
}

export function hasAnyDiscPreference(discFit: TeamDiscFit | undefined) {
  if (!discFit) return false
  return Boolean(
    Object.keys(discFit.byAgent).length ||
    Object.keys(discFit.secondarySetIdsByAgent ?? {}).length ||
    Object.keys(discFit.mainStatsByAgent ?? {}).length,
  )
}

function sameMainStats(a?: CustomMainStats, b?: CustomMainStats) {
  return (['4', '5', '6'] as const).every(
    (slot) => [...(a?.[slot] ?? [])].sort().join('|') === [...(b?.[slot] ?? [])].sort().join('|'),
  )
}

/** Choosing a specific guide again replaces just that wearer's custom sets and main stats. */
export function equipmentForDirection<T extends Selection>(
  equipment: T | undefined,
  agentId?: string,
): T | undefined {
  if (
    !equipment?.discFit ||
    !agentId ||
    (!equipment.discFit.byAgent[agentId] &&
      !equipment.discFit.secondarySetIdsByAgent?.[agentId] &&
      !equipment.discFit.mainStatsByAgent?.[agentId])
  )
    return equipment
  const {
    idleOnly,
    byAgent: all,
    secondarySetIdsByAgent: allSecondary,
    mainStatsByAgent: allMainStats,
  } = equipment.discFit
  const byAgent = { ...all }
  delete byAgent[agentId]
  const secondarySetIdsByAgent = allSecondary ? { ...allSecondary } : undefined
  if (secondarySetIdsByAgent) delete secondarySetIdsByAgent[agentId]
  const mainStatsByAgent = allMainStats ? { ...allMainStats } : undefined
  if (mainStatsByAgent) delete mainStatsByAgent[agentId]
  const hasSecondary = Boolean(secondarySetIdsByAgent && Object.keys(secondarySetIdsByAgent).length)
  const hasMainStats = Boolean(mainStatsByAgent && Object.keys(mainStatsByAgent).length)
  return {
    ...equipment,
    discFit:
      idleOnly || Object.keys(byAgent).length || hasSecondary || hasMainStats
        ? {
            idleOnly,
            byAgent,
            ...(hasSecondary ? { secondarySetIdsByAgent } : {}),
            ...(hasMainStats ? { mainStatsByAgent } : {}),
          }
        : undefined,
  }
}

export function matchesTeamDiscSelection(
  fit: Pick<Fit, 'warehousePlan' | 'effectiveEquipmentParameters'>,
  selection: Selection,
) {
  const wanted = selection.discFit
  if (!wanted) return true
  const applied = fit.effectiveEquipmentParameters?.discFit
  if (!applied || wanted.idleOnly !== applied.idleOnly) return false
  const ids = new Set<string>()
  const rows = fit.warehousePlan.loadouts
  if (rows.length !== 3 || new Set(rows.map((row) => row.agentId)).size !== 3) return false
  for (const { agentId, discs } of rows) {
    const slots = new Set<number>()
    const counts = new Map<string, number>()
    for (const { disc } of discs) {
      if (!disc.id || ids.has(disc.id) || slots.has(disc.slot) || disc.slot < 1 || disc.slot > 6)
        return false
      ids.add(disc.id)
      slots.add(disc.slot)
      counts.set(disc.setId, (counts.get(disc.setId) ?? 0) + 1)
    }
    if (slots.size !== 6) return false
    const sets = wanted.byAgent[agentId]
    const secondary = wanted.secondarySetIdsByAgent?.[agentId]
    const appliedSecondary = applied.secondarySetIdsByAgent?.[agentId]
    if (
      sets &&
      (applied.byAgent[agentId]?.join('|') !== sets.join('|') ||
        [...(appliedSecondary ?? [])].sort().join('|') !==
          [...(secondary ?? [])].sort().join('|') ||
        !discSetPatterns(sets, secondary).some((pattern) =>
          pattern.every(({ entityId, count }) => counts.get(entityId) === count),
        ))
    )
      return false
    const mainStats = wanted.mainStatsByAgent?.[agentId]
    if (
      mainStats &&
      (!sameMainStats(applied.mainStatsByAgent?.[agentId], mainStats) ||
        !matchesCustomMainStats({ discs }, mainStats))
    )
      return false
  }
  const expectedAgents = new Set([
    ...Object.keys(wanted.byAgent),
    ...Object.keys(wanted.secondarySetIdsByAgent ?? {}),
    ...Object.keys(wanted.mainStatsByAgent ?? {}),
  ])
  return [...expectedAgents].every((id) => rows.some((row) => row.agentId === id))
}
