import { memberPreference, type DiscGoal } from '../accounts/discPreference'
import type { TargetTeamEquipmentParameterSelection as Selection } from '../application/calculationQueryContract'
import { WarehouseFitControls } from '../features/agentDevelopmentGolden/WarehouseFitControls'
import { type FitDraft } from '../features/agentDevelopmentGolden/warehouseFitDraft'

export function TeamDiscFit({
  selection,
  collection,
  agentId,
  disabled,
  apply,
}: {
  selection: Selection
  collection?: DiscGoal
  agentId: string
  disabled: boolean
  apply: (next: Selection) => void
}) {
  const initial = {
    idleOnly: !!selection.discFit?.idleOnly,
    ...memberPreference(selection.discFit, agentId),
  }
  function submit(fit: FitDraft) {
    if (disabled) return
    const sets = fit.sets
    const byAgent = { ...selection.discFit?.byAgent }
    if (sets) byAgent[agentId] = sets
    else delete byAgent[agentId]
    const secondarySetIdsByAgent = { ...selection.discFit?.secondarySetIdsByAgent }
    if (fit.secondarySetIds?.length && sets?.length === 1)
      secondarySetIdsByAgent[agentId] = fit.secondarySetIds
    else delete secondarySetIdsByAgent[agentId]
    const mainStatsByAgent = { ...selection.discFit?.mainStatsByAgent }
    if (fit.mainStats) mainStatsByAgent[agentId] = fit.mainStats
    else delete mainStatsByAgent[agentId]
    const hasSecondary = Object.keys(secondarySetIdsByAgent).length > 0
    const hasMainStats = Object.keys(mainStatsByAgent).length > 0
    const discFit =
      fit.idleOnly || Object.keys(byAgent).length || hasSecondary || hasMainStats
        ? {
            byAgent,
            idleOnly: fit.idleOnly,
            ...(hasSecondary ? { secondarySetIdsByAgent } : {}),
            ...(hasMainStats ? { mainStatsByAgent } : {}),
          }
        : undefined
    apply({ ...selection, discFit })
  }
  return (
    <div className="team-disc-fit">
      <WarehouseFitControls
        value={initial}
        change={submit}
        disabled={disabled}
        team
        agentId={agentId}
        collection={collection}
      />
    </div>
  )
}
