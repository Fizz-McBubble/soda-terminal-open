import { editMemberDiscFit } from './editMemberDiscFit'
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
    apply(editMemberDiscFit(selection, agentId, fit))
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
