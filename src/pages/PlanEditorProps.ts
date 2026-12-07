import { type CoreWarehouse } from '../accounts/coreFlow'
import { getAccountPlanningDraft } from '../accounts/planningDrafts'
import type {
  AccountDecisionSnapshot,
  TargetTeamEquipmentParameterSelection,
  TargetTeamWarehouseFitQueryResult,
} from '../application/calculationQueryContract'
import type { DecisionTeamViewModel } from './teamLoadoutDecisionViewModel'
import type { PlanningProfile } from './planningProfile'

export type PlanEditorProps = {
  buildSelectionControl?: import('react').ReactNode
  deleteAction?: import('react').ReactNode
  comparisonScenarioControl?: import('react').ReactNode
  warehouse: CoreWarehouse
  kind: 'agent' | 'team'
  profiles: PlanningProfile[]
  team?: DecisionTeamViewModel
  teamRatingLabel?: string
  ratedTeamPlayId?: string
  back: string
  restored?: Awaited<ReturnType<typeof getAccountPlanningDraft>>
  analysisRunId?: string
  decision?: AccountDecisionSnapshot
  targetTeamFit?: TargetTeamWarehouseFitQueryResult
  readOnly?: boolean
  alternativeTeams?: DecisionTeamViewModel[]
  onSelectAlternative?: (candidateId: string) => void
  transitionNotice?: string | null
  onCancelTransition?: () => void
  cancelTransitionLabel?: string
  onReanalyze?: () => void
  onDeploymentOrderChange?: (
    order: import('../decision/teamDeployment').TeamDeploymentOrder | undefined,
  ) => void
  onConfirmEquipmentParameters?: (selection: TargetTeamEquipmentParameterSelection) => Promise<void>
  staleNotice?: string
  luminizeSettlement32?: import('../application/savedLuminizeReplay32').SavedLuminizeReplay32
  equipmentParametersRequireRefresh?: boolean
  /** A saved snapshot whose exact target identity is being replayed read-only. */
  restoredExecutionIsFresh?: boolean
  restoredTargetFitState?: 'ready' | 'loading' | 'mismatch' | 'error'
  onRetryRestoredTargetFit?: () => void
}
