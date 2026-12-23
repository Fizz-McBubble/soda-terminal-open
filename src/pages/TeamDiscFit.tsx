import type { DiscSetSelection } from '../accounts/developmentComparisonParametersSchema'
import { discSetTarget } from '../accounts/discSetTarget'
import type { TargetTeamEquipmentParameterSelection as Selection } from '../application/calculationQueryContract'
import { WarehouseFitControls } from '../features/agentDevelopmentGolden/WarehouseFitControls'
import { fitDraft, type FitDraft } from '../features/agentDevelopmentGolden/warehouseFitDraft'

export function TeamDiscFit({
  selection,
  collection,
  agentId,
  disabled,
  apply,
}: {
  selection: Selection
  collection?: DiscSetSelection
  agentId: string
  disabled: boolean
  apply: (next: Selection) => void
}) {
  const initial = fitDraft(selection.discFit?.idleOnly, selection.discFit?.byAgent[agentId])
  function submit(fit: FitDraft) {
    if (disabled) return
    const sets = fit.sets
    const byAgent = { ...selection.discFit?.byAgent }
    if (sets) byAgent[agentId] = sets
    else delete byAgent[agentId]
    const discFit =
      fit.idleOnly || Object.keys(byAgent).length ? { byAgent, idleOnly: fit.idleOnly } : undefined
    apply({ ...selection, discFit })
  }
  return (
    <div className="team-disc-fit">
      <WarehouseFitControls
        value={initial}
        change={submit}
        disabled={disabled}
        team
        collection={collection && discSetTarget(collection) ? collection : undefined}
      />
    </div>
  )
}
