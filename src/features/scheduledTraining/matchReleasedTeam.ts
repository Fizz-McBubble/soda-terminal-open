import { teamDiscCompletion } from '../../domain/teamDiscCompletion'
import type { CoreWarehouse } from '../../accounts/coreWarehouse'
import { memberPreference, preferenceKey } from '../../accounts/discPreference'
import type {
  TargetTeamEquipmentParameterSelection as Selection,
  TargetTeamWarehouseFitQueryResult as Fit,
} from '../../application/calculationQueryContract'
import {
  equipmentParameterSelection,
  wEngineOptions,
} from '../../application/equipmentParameterSelection'
import { publicAssetCatalog } from '../../application/publicAssetCatalog'
import { editMemberDiscFit } from '../../pages/editMemberDiscFit'
import type { SavedPreview } from './previewValues'

type Source = Pick<Fit, 'memberIds' | 'equipmentRecommendations' | 'effectiveEquipmentParameters'>

// Never materialize a team or nominate a candidate from a preview. Only reuse
// conditions inside a fresh, already selected formal team for this account.
export function matchReleasedTeam(row: SavedPreview, warehouse: CoreWarehouse, fit: Source) {
  const { members, idleOnly } = row.plan.team
  const { roster } = warehouse
  const ids = new Set(fit.memberIds)
  if (
    !warehouse.accountId ||
    warehouse.account?.id !== warehouse.accountId ||
    warehouse.account.status !== 'active' ||
    fit.memberIds.length !== 3 ||
    ids.size !== 3 ||
    members.some(
      ({ agentId }) =>
        !ids.has(agentId) ||
        !publicAssetCatalog.agents.some((a) => a.stableId === agentId) ||
        roster.agents.filter((a) => a.agentId === agentId).length !== 1 ||
        !roster.agents.find((a) => a.agentId === agentId)?.owned,
    )
  )
    return null

  const current = equipmentParameterSelection({
    memberIds: fit.memberIds,
    recommendations: fit.equipmentRecommendations,
    effectiveParameters: fit.effectiveEquipmentParameters,
  })
  let next: Selection = current
  const enginesSkipped: string[] = []
  const changes = members.map(({ agentId, preference, engine }) => {
    const before = memberPreference(current.discFit, agentId)
    const desired = preference ?? before
    const changed = preferenceKey(before) !== preferenceKey(desired)
    if (changed || !!next.discFit?.idleOnly !== idleOnly)
      next = editMemberDiscFit(next, agentId, { ...desired, idleOnly })
    const previousEngine = current.wEngines.find((w) => w.agentId === agentId)
    let selected: Selection['wEngines'][number] | undefined
    if (engine) {
      const copies = roster.wEngines?.filter((w) => w.copyId === engine.copyId) ?? []
      const item = copies.length === 1 ? copies[0] : undefined
      const options = fit.equipmentRecommendations.wEngines.find((r) => r.agentId === agentId)
      const agent = publicAssetCatalog.agents.find((a) => a.stableId === agentId)
      const model = publicAssetCatalog.wengines.find((w) => w.stableId === engine.engineId)
      if (
        previousEngine &&
        item &&
        item.engineId === engine.engineId &&
        model?.specialty &&
        model.specialty === agent?.specialty &&
        Number.isInteger(item.level) &&
        item.level >= 1 &&
        item.level <= 60 &&
        Number.isInteger(item.refinement) &&
        item.refinement >= 1 &&
        item.refinement <= 5 &&
        options &&
        wEngineOptions(options).some((w) => w.engineId === item.engineId)
      ) {
        // The formal selector accepts a model and its parameters, never a copy id.
        if (
          previousEngine.engineId !== item.engineId ||
          previousEngine.refinement !== item.refinement ||
          (previousEngine.level ?? 60) !== item.level
        ) {
          const choice = {
            agentId,
            engineId: item.engineId,
            level: item.level,
            refinement: item.refinement,
          }
          selected = choice
          next = {
            ...next,
            wEngines: next.wEngines.map((w) => (w.agentId === agentId ? choice : w)),
          }
        }
      } else enginesSkipped.push(agentId)
    }
    return { agentId, before, desired, changed, previousEngine, selected }
  })
  if (next === current) return null
  return {
    row,
    current,
    changes,
    enginesSkipped,
    next: { ...next, koledaFixedEventConditions32: undefined },
  }
}

export type MatchedPreview = NonNullable<ReturnType<typeof matchReleasedTeam>>

// Disc ids are evidence of an old trial, never an input to the new assignment.
export function confirmsPreview(preview: MatchedPreview, fit: Fit, warehouse: CoreWarehouse) {
  const effective = fit.effectiveEquipmentParameters
  if (!effective || !!effective.discFit?.idleOnly !== preview.row.plan.team.idleOnly) return false
  const rows = fit.warehousePlan.loadouts
  if (
    !teamDiscCompletion(
      preview.row.plan.team.members.map((m) => m.agentId),
      rows.map((r) => ({ agentId: r.agentId, discIds: r.discs.map((d) => d.disc.id) })),
      warehouse.discs,
    ).complete
  )
    return false
  const owners = new Set(warehouse.roster.agents.flatMap((a) => a.equippedDiscIds ?? []))
  const available = new Map(warehouse.discs.map((d) => [d.id, d]))
  for (const { agentId, discs } of rows) {
    if (discs.length !== 6) return false
    for (const { disc } of discs) {
      const confirmed = available.get(disc.id)
      if (
        !confirmed ||
        confirmed.slot !== disc.slot ||
        confirmed.setId !== disc.setId ||
        confirmed.mainStat !== disc.mainStat ||
        (preview.next.discFit?.idleOnly &&
          (owners.has(disc.id) || warehouse.reservedWearerDiscIds?.includes(disc.id)))
      )
        return false
    }
    const selected = preview.changes.find((c) => c.agentId === agentId)?.selected
    if (selected) {
      const applied = effective.wEngines.find((w) => w.agentId === agentId)
      if (
        !applied ||
        selected.engineId !== applied.engineId ||
        selected.refinement !== applied.refinement ||
        selected.level !== (applied.level ?? 60)
      )
        return false
    }
  }
  return true
}
