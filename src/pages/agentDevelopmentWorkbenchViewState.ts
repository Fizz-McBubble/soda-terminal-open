import type { ComponentProps, Dispatch, SetStateAction } from 'react'
import type {
  useAccountDecisionWorld,
  useDevelopmentCandidateAlternativesCalculation,
  useDevelopmentWorkbenchRouteCalculation,
} from '../application/accountDecisionWorld'
import type { findCurrentDevelopmentWorkbenchEquipment } from '../application/publicDevelopmentWorkbenchPresentation'
import type { DevelopmentWorkbenchFactsRequest } from '../application/publicDevelopmentWorkbenchFacts'
import type { DevelopmentWorkbenchRoutePresentation } from '../application/publicDevelopmentWorkbenchRoute'
import type { GoldenWorkbenchData } from '../features/agentDevelopmentGolden'
import type { AgentDevelopmentCurrentEditor } from './AgentDevelopmentCurrentEditor'
import type { useDevelopmentWorkbenchFacts } from './useDevelopmentWorkbenchFacts'
import type { readDevelopmentCandidateSnapshot } from './agentDevelopmentCandidateSession'
import type {
  DevelopmentRefreshPhase,
  DevelopmentRefreshStage,
} from './agentDevelopmentRefreshPresentation'

type CandidateSnapshot = NonNullable<ReturnType<typeof readDevelopmentCandidateSnapshot>>

type EditingPresentation = { accountId: string; presentation: GoldenWorkbenchData }

export type SaveRefresh = EditingPresentation & {
  agentId: string
  kind?: 'current_record'
  phase?: DevelopmentRefreshPhase
  stage?: Exclude<DevelopmentRefreshStage, 'analysis'>
  record?: ComponentProps<typeof AgentDevelopmentCurrentEditor>['roster']['agents'][number]
  expectedPersonalSessionId?: string
  error?: string
}

export type AnalysisRefresh = {
  key: string
  phase: DevelopmentRefreshPhase
  error?: string
  onRetry?: () => void
}

export type WarehouseRefresh = EditingPresentation & {
  agentId: string
  inputFingerprint: string | null
  inFlight?: boolean
  retainUntilFacts?: DevelopmentWorkbenchFactsRequest
}

export type RouteRead = { key: string; value: DevelopmentWorkbenchRoutePresentation }

export type RouteProjection = {
  accountId: string
  agentId: string
  value: DevelopmentWorkbenchRoutePresentation
}

export type Props = {
  expectedCurrent: Pick<import('../accounts/types').AccountPlanningDraft, 'id' | 'revision'> | null
  supplyInput?: Pick<
    import('../application/developmentWorkbenchFactsInput').DevelopmentWorkbenchFactsInput,
    'warehouse' | 'drafts'
  >
  agentId: string
  accountId: string
  agentName: string
  roster: ComponentProps<typeof AgentDevelopmentCurrentEditor>['roster']
  workbenchData: GoldenWorkbenchData
  savingThisAgent: boolean
  editingThisAgent: boolean
  candidateSnapshotStale: boolean
  retainingDuringSave: boolean
  analysisRefresh: AnalysisRefresh | null
  saveRefresh: SaveRefresh | null
  editingPresentation: EditingPresentation | null
  decisionWorld: ReturnType<typeof useAccountDecisionWorld>
  queryDevelopmentCandidateAlternatives: ReturnType<
    typeof useDevelopmentCandidateAlternativesCalculation
  >
  queryDevelopmentWorkbenchRoute: ReturnType<typeof useDevelopmentWorkbenchRouteCalculation>
  facts?: ReturnType<typeof useDevelopmentWorkbenchFacts>
  candidates: CandidateSnapshot['candidates']
  candidateSnapshot: CandidateSnapshot | null
  personalCapture?: import('./personalDevelopmentSessionStore').PersonalDevelopmentCapture | null
  equipment: ReturnType<typeof findCurrentDevelopmentWorkbenchEquipment>
  requestedPlanId: string | null
  selectedCandidateRank: number
  setAnalysisVersion: Dispatch<SetStateAction<number>>
  warehousePending: boolean
  setWarehouseRefresh: Dispatch<SetStateAction<WarehouseRefresh | null>>
  setEditingPresentation: Dispatch<SetStateAction<EditingPresentation | null>>
  setEditingCurrent: Dispatch<SetStateAction<boolean>>
  setSaveRefresh: Dispatch<SetStateAction<SaveRefresh | null>>
  setRouteRead: Dispatch<SetStateAction<RouteRead | null>>
  setLastRouteProjection: Dispatch<SetStateAction<RouteProjection | null>>
}
