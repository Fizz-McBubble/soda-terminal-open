import { discSetPatterns } from '../accounts/discSetTarget'
import type {
  TargetTeamWarehouseFitQueryResult as Fit,
  TargetTeamEquipmentParameterSelection as Selection,
} from '../application/calculationQueryContract'

/** Choosing a specific guide again replaces just that wearer's custom sets. */
export function equipmentForDirection<T extends Selection>(
  equipment: T | undefined,
  agentId?: string,
): T | undefined {
  if (!equipment?.discFit || !agentId || !equipment.discFit.byAgent[agentId]) return equipment
  const { idleOnly, byAgent: all } = equipment.discFit
  const byAgent = { ...all }
  delete byAgent[agentId]
  return {
    ...equipment,
    discFit: idleOnly || Object.keys(byAgent).length ? { idleOnly, byAgent } : undefined,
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
    if (
      sets &&
      (applied.byAgent[agentId]?.join('|') !== sets.join('|') ||
        !discSetPatterns(sets).some((pattern) =>
          pattern.every(({ entityId, count }) => counts.get(entityId) === count),
        ))
    )
      return false
  }
  return Object.keys(wanted.byAgent).every((id) => rows.some((row) => row.agentId === id))
}
