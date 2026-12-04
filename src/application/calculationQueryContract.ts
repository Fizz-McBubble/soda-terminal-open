import type { AccountPlanningDraft } from '../accounts/types'
import type { CoreWarehouse } from '../accounts/coreFlow'
import type { TeamPortfolioPreference } from '../accounts/teamPortfolioPreference'
import type {
  AccountDecisionSnapshot,
  DecisionClaimStatus,
} from '../decision/accountDecisionService'
import type { TeamExecutionPortfolio } from '../decision/teamExecutionProjection'
import type { DriveDisc } from '../domain/schemas'
import type { CandidateWarehousePlan } from '../optimizer/candidateWarehouseSolver'
import type { CurrentPlanningScenarioSelection32 } from './publicPlanningScenarioContract'

export const calculationQueryContractVersion = 'soda-calculation-query/v4' as const
export type { AccountDecisionSnapshot, DecisionClaimStatus, CurrentPlanningScenarioSelection32 }

export type AccountDecisionQueryInput = {
  warehouse: CoreWarehouse
  drafts: AccountPlanningDraft[]
  activePlanIds: Record<string, string | null | undefined>
  developmentPriorityAgentIds: string[]
  preference: TeamPortfolioPreference
}

export type AccountDecisionRun = {
  runId: string
  capturedAt: string
  /**
   * Public transport facts. Both clients fill them, so page code never has to read `snapshot`:
   * the browser transport deliberately omits `snapshot` (and the captured `input` is restored
   * locally by the remote client), leaving only display/validation fields on the wire.
   */
  inputFingerprint: string
  claimStatus: DecisionClaimStatus
  decisionAuthority: AccountDecisionAuthoritySummary
  /** Desktop and in-process runs keep the captured input; the browser restores its own copy. */
  input: AccountDecisionQueryInput
  /** Private capture. Absent on the browser transport — never read it from page code. */
  snapshot: AccountDecisionSnapshot
  /** Server-produced read-only warehouse display projection; absent on older stored fixtures. */
  warehouseActions?: import('./warehouseActionContract').WarehouseActionProjection
  /** Server-produced display decisions; absent on older stored fixtures. */
  developmentDirectory?: import('./publicDevelopmentDirectoryContract').DevelopmentDirectoryProjection
  /** Legacy/injected all-agent projection. Current runs fetch equipment in the narrow workbench route. */
  developmentWorkbenchPresentation?: import('./publicDevelopmentWorkbenchPresentation').DevelopmentWorkbenchPresentation
  /** Legacy/injected BOX projection. Current consumers query only when the BOX surface opens. */
  teamPresentation?: import('../pages/teamLoadoutPresentationDto').TeamOverviewPresentationDto
}

/** Display/validation subset of the decision authority that the browser transport carries. */
export type AccountDecisionAuthoritySummary = {
  status: AccountDecisionSnapshot['decisionAuthority']['status']
  recommendationCount: number
  blockers: string[]
}

export type AccountDecisionQuery = {
  contractVersion: typeof calculationQueryContractVersion
  kind: 'account_decision'
  runId: string
  capturedAt: string
  input: AccountDecisionQueryInput
}

export type DecisionPortfolioQuery = {
  contractVersion: typeof calculationQueryContractVersion
  kind: 'decision_portfolio'
  runId: string
  teamCount: number
  lockedTemplateIds: string[]
  equipmentParametersByCandidateId?: Record<string, TargetTeamEquipmentParameterSelection>
}

export type DecisionPortfolioQueryResult = {
  buildIntent: import('../decision/buildIntent').PortfolioJointBuildIntent
  warehousePlan: CandidateWarehousePlan
  coordination: ReturnType<
    typeof import('../decision/accountDecisionCoordination').coordinateDecisionPortfolio
  >
  executionPortfolio: TeamExecutionPortfolio
}

export type TargetTeamWarehouseFitQuery = {
  contractVersion: typeof calculationQueryContractVersion
  kind: 'target_team_warehouse_fit'
  runId: string
  candidateId: string
  equipmentParameters?: TargetTeamEquipmentParameterSelection
  /** An explicit source branch selected for this exact team from the development page. */
  developmentTeamDirection?: { agentId: string; directionId: string }
  /** Re-evaluate the captured saved assignment; never search for replacement discs. */
  savedPlanReplay?: {
    planId: string
    planHash: string
    accountId: string
    inputFingerprint: string
    /** Read-only recalculation with current sources and the saved conditions/discs. */
    sourcePolicy?: 'current_sources'
  }
  eventConditionDeclarationsByAgentId?: import('../calculation/reviewedEventConditionDeclarations32').ReviewedEventConditionDeclarations32
  scenarioSelection?: CurrentPlanningScenarioSelection32
  /** Reuse conditions issued for this run's exact eighteen-disc comparison. */
  declaredEventComparison32?: Pick<
    PlanningBenchmark32Query,
    'fitFingerprint' | 'sourceBindingFingerprint' | 'declarations'
  > & {
    sourceBindingFingerprint: string
    declarations: NonNullable<PlanningBenchmark32Query['declarations']>
  }
  /** Standard reference has its own issued cultivation, eighteen facts and vocabulary. */
  standardReference32?: import('./targetTeamStandardReference32').TargetTeamStandardReferenceRequest32
  /** Update only the independent reference of this exact cached fit; never solve account equipment. */
  standardReferenceFitFingerprint32?: string
  /** Private producer resolves a player-confirmed Bangboo into the exact equipment parameters. */
  playerBangbooSelection?: {
    teamKey: string
    bangbooId: string
    bangbooStars: 1 | 2 | 3 | 4 | 5
  }
}

export type TargetTeamEquipmentParameterSelection =
  import('../decision/targetTeamAccountBoundBenchmark').TargetTeamEquipmentParameterSelection

export type TeamOverviewPresentationQuery = {
  contractVersion: typeof calculationQueryContractVersion
  kind: 'team_overview_presentation'
  runId: string
  context: { agentId: string | null; planId: string | null; discId: string | null }
  /** Existing player search and reference filter can request named non-default rows. */
  selection?: { text: string; includeReference: boolean }
  /** A detached remaining-BOX run is bound to its still-live source run and reservations. */
  sourceRunId?: string
  reservedPlanIds?: string[]
  /** Exact fit results already calculated for this run; order mirrors the visible session. */
  fitCandidateIds?: string[]
}

export type TeamRoutePresentationQuery = {
  contractVersion: typeof calculationQueryContractVersion
  kind: 'team_route_presentation'
  runId: string
  candidateId: string
  /** Resolve one selected formation from the same private decision run. */
  developmentMemberIds?: readonly [string, string, string]
}

export type SavedTeamPlanReplayQuery = {
  contractVersion: typeof calculationQueryContractVersion
  kind: 'saved_team_plan_replay'
  runId: string
  planId: string
  planHash: string
}

export type SavedTeamSolutionComponentsQuery = {
  contractVersion: typeof calculationQueryContractVersion
  kind: 'saved_team_solution_components'
  runId: string
  currentInput: AccountDecisionQueryInput
}

export type TargetTeamWarehouseFitQueryResult =
  import('../decision/targetTeamWarehouseFit').TargetTeamWarehouseFit & {
    developmentTeamDirection?: TargetTeamWarehouseFitQuery['developmentTeamDirection']
    /** Issued only after validating and scoring the captured saved assignment. */
    savedPlanReplay?: TargetTeamWarehouseFitQuery['savedPlanReplay']
    formedTeamReference?: import('./publicFormedTeamReference').FormedTeamReference
    /** Finite declared events; never substituted for the legacy normalized benchmark. */
    declaredEventBenchmark32?: import('./publicPlanningBenchmark32').PlanningBenchmarkResult32
    standardReference32?: import('./targetTeamStandardReference32').TargetTeamStandardReferenceResult32
    /** Exact request needed to reissue the independently saved standard goal. */
    standardReferenceRequest32?: import('./targetTeamStandardReference32').TargetTeamStandardReferenceRequest32
    /** Explicit acknowledgement of a reference-only update, required by the player editor. */
    standardReferenceUpdate32?: { fitFingerprint: string; accountEquipmentPreserved: true }
    eventConditionDeclarationsByAgentId?: import('../calculation/reviewedEventConditionDeclarations32').ReviewedEventConditionDeclarations32
    eventConditionDeclarationsIdentity?: string
    scenarioSelection?: CurrentPlanningScenarioSelection32
    scenarioIdentity?: string
    /** Only reviewed exact teams can seed the current recommended multi-team journey. */
    portfolioContinuationEligible?: boolean
    /**
     * The normalized input used by this exact calculation. Null intentionally means that
     * the result cannot be saved or restored as the same equipment-parameter identity.
     */
    effectiveEquipmentParameters:
      | import('../decision/targetTeamEquipmentParameters').EffectiveTargetTeamEquipmentParameters
      | null
    accountFactBinding?: import('./publicAuthorComparisonAccountBinding').AuthorComparisonAccountBinding
    targetExecution: import('../decision/teamExecutionProjection').TeamExecution
    /** Private producer's exact 18-disc view; absent on older Query responses. */
    teamExecutionPresentation?: import('../pages/teamLoadoutPresentationDto').TeamExecutionPresentationDto
    accountBoundBenchmark: import('../decision/targetTeamAccountBoundBenchmark').TargetTeamAccountBoundBenchmark
    cultivationRefinement: ReturnType<
      typeof import('../decision/accountDecisionAuthority').refineCultivationPriorityWithTargetFit
    >
    valueBenchmark: import('../calculation/valueBenchmarkComparison').ValueBenchmarkComparison
  }

export type DevelopmentCandidateAlternativesQuery = {
  contractVersion: typeof calculationQueryContractVersion
  kind: 'development_candidate_alternatives'
  runId: string
  agentId: string
  candidateParametersByRank?: Readonly<
    Record<number, import('../decision/developmentValueBenchmark').DevelopmentComparisonParameters>
  >
  /** Optional work inside the existing detailed comparison, bound to its issued six discs. */
  wEngineComparison?: import('./publicDevelopmentWEngineComparison').DevelopmentWEngineComparisonSelection
  eventConditionDeclarationsByAgentId?: import('../calculation/reviewedEventConditionDeclarations32').ReviewedEventConditionDeclarations32
  scenarioSelection?: CurrentPlanningScenarioSelection32
  resourceGrantDeclaration32?: import('../calculation/sourceMechanismResourceGrants32').SourceResourceGrantDeclaration32
}

export type DevelopmentWorkbenchRouteQuery = {
  contractVersion: typeof calculationQueryContractVersion
  kind: 'development_workbench_route'
  runId: string
  selection: import('./publicDevelopmentWorkbenchRoute').DevelopmentWorkbenchRouteSelection
  currentRecord?: import('./publicDevelopmentWorkbenchRoute').DevelopmentCurrentRecord
}

export type DevelopmentWorkbenchFactsQuery =
  import('./publicDevelopmentWorkbenchFacts').DevelopmentWorkbenchFactsRequest & {
    contractVersion: typeof calculationQueryContractVersion
    kind: 'development_workbench_facts'
    /** Transport ownership only; this is not an Account Decision run. */
    operationId: string
  }

export type DevelopmentDirectoryFactsQuery =
  import('./publicDevelopmentDirectoryFacts').DevelopmentDirectoryFactsRequest & {
    contractVersion: typeof calculationQueryContractVersion
    kind: 'development_directory_facts'
    operationId: string
  }

export type DevelopmentCandidateAlternativesQueryResult = {
  wEngineComparison?: import('./publicDevelopmentWEngineComparison').DevelopmentWEngineComparisonDto
  resourceGrantDeclaration32?: import('../calculation/sourceMechanismResourceGrants32').SourceResourceGrantDeclaration32
  eventConditionDeclarationsByAgentId?: import('../calculation/reviewedEventConditionDeclarations32').ReviewedEventConditionDeclarations32
  eventConditionDeclarationsIdentity?: string
  scenarioSelection?: CurrentPlanningScenarioSelection32
  scenarioIdentity?: string
  candidateSearch?: import('../decision/developmentCandidateAlternatives').DevelopmentCandidateSearch
  candidateSearchByRank?: Readonly<
    Record<
      number,
      import('../decision/developmentCandidateAlternatives').DevelopmentCandidateSearch
    >
  >
  contract: 'soda-development-candidate-alternatives/v1'
  comparisonContract?: 'soda-explicit-development-comparison/v1'
  comparisonFingerprint?: string
  comparisonOptions?: {
    reviewedEvent32?:
      | import('./publicReviewedIncrementalEvent32').ReviewedIncrementalEventMetadata32
      | null
    wEngines: import('./publicDevelopmentWEngineComparison').DevelopmentWEngineOption[]
    potentialSupported: boolean
  }
  candidateParametersByRank?: Readonly<
    Record<number, import('../decision/developmentValueBenchmark').DevelopmentComparisonParameters>
  >
  runId: string
  capturedAt: string
  inputFingerprint: string
  accountId: string
  agentId: string
  status: 'ready' | 'unavailable'
  sideEffect: 'read_only'
  buildIntent: import('../decision/buildIntent').AgentIndependentBuildIntent
  baseline: DriveDisc[]
  candidates: CandidateWarehousePlan[]
  /** Added in Value Benchmark V1; older session snapshots may not contain it. */
  valueBenchmarks?: import('../calculation/valueBenchmarkComparison').ValueBenchmarkComparison[]
  gaps: string[]
  /** Private Query display directions, bound to this captured candidate result. */
  presentation?: ReturnType<
    typeof import('./developmentCandidatePresentation').projectDevelopmentCandidatePresentation
  >
  /** Private Query panel facts for the exact baseline, candidates and saved plans. */
  panelPresentation?: import('./publicDevelopmentComparisonPanels').DevelopmentComparisonPanels
}

export type WarehouseActionsQuery = {
  contractVersion: typeof calculationQueryContractVersion
  kind: 'warehouse_actions'
  runId: string
}

export type WarehouseDiscTransitionUsesQuery = {
  contractVersion: typeof calculationQueryContractVersion
  kind: 'warehouse_disc_transition_uses'
  runId: string
  discId: string
}
export type WarehouseDiscTransitionUsesResult = {
  runId: string
  inputFingerprint: string
  discId: string
  accountId: string
  sideEffect: 'read_only'
  checkedAgentCount: number
  uses: import('../decision/warehouseDiscTransitionUses').WarehouseDiscTransitionUse[]
}

/**
 * The UI only knows this asynchronous, serializable query boundary. The current implementation
 * executes in-process; a future Remote/API client can implement the same interface without
 * changing page components or moving browser/storage concerns into Core.
 */
export interface CalculationQueryClient {
  openPersonalDevelopmentSession?(
    query: import('./publicPersonalDevelopment').OpenPersonalDevelopmentQuery,
    options?: { signal?: AbortSignal },
  ): Promise<import('./publicPersonalDevelopment').PersonalDevelopmentSession>
  queryPersonalDevelopmentCandidates?(
    query: import('./publicPersonalDevelopment').PersonalDevelopmentCandidatesQuery,
    options?: { signal?: AbortSignal },
  ): Promise<import('./publicPersonalDevelopment').PersonalDevelopmentCandidatesResult>
  queryPersonalDevelopmentRoute?(
    query: import('./publicPersonalDevelopment').PersonalDevelopmentRouteQuery,
    options?: { signal?: AbortSignal },
  ): Promise<import('./publicPersonalDevelopment').PersonalDevelopmentRoute>
  releasePersonalDevelopmentSession?(sessionId: string): void
  hasPersonalDevelopmentSession?(sessionId: string): boolean
  queryDevelopmentDirectoryFacts?(
    query: DevelopmentDirectoryFactsQuery,
    options?: { signal?: AbortSignal },
  ): Promise<import('./publicDevelopmentDirectoryFacts').DevelopmentDirectoryFacts>
  queryDevelopmentWorkbenchFacts?(
    query: DevelopmentWorkbenchFactsQuery,
    options?: { signal?: AbortSignal },
  ): Promise<import('./publicDevelopmentWorkbenchFacts').DevelopmentWorkbenchFactsPresentation>
  queryCommonAnomalySettlement32?(
    query: CommonAnomalySettlement32Query,
  ): Promise<import('./publicCommonAnomalySettlementQuery32').CommonAnomalySettlementQueryResult32>
  queryPlanningBenchmark32?(
    query: PlanningBenchmark32Query,
  ): Promise<import('./publicPlanningBenchmark32').PlanningBenchmarkResult32>
  queryReviewedIncrementalEvent32?(
    query: ReviewedIncrementalEvent32Query,
  ): Promise<import('./publicReviewedIncrementalEvent32').ReviewedIncrementalEventResult32Dto>

  /** Release a transient query handle; saved plans carry their own snapshots. */
  releaseAccountDecisionRun?(runId: string): void
  /** Synchronous server-side liveness check after bounded run eviction. */
  hasAccountDecisionRun?(runId: string): boolean
  /** Observe transient handle invalidation without changing the serialized Query contract. */
  subscribeAccountDecisionRuns?(listener: () => void): () => void
  /** Abort active work for a completed run; its captured input remains available for replay. */
  cancelActiveQuery?(runId: string): void
  fingerprintAccountDecisionInput(input: AccountDecisionQueryInput, currentRunId?: string): string
  calculateAccountDecision(query: AccountDecisionQuery): Promise<AccountDecisionRun>
  queryDecisionPortfolio(query: DecisionPortfolioQuery): Promise<DecisionPortfolioQueryResult>
  calculateTargetTeamWarehouseFit(
    query: TargetTeamWarehouseFitQuery,
    options?: { signal?: AbortSignal },
  ): Promise<TargetTeamWarehouseFitQueryResult>
  queryTeamOverviewPresentation(
    query: TeamOverviewPresentationQuery,
    /** Worker transport only; never accepted from a browser request. */
    internal?: { sourceRun?: Pick<AccountDecisionRun, 'runId' | 'input' | 'snapshot'> },
  ): Promise<import('../pages/teamLoadoutPresentationDto').TeamOverviewPresentationDto>
  queryTeamRoutePresentation(
    query: TeamRoutePresentationQuery,
    options?: { signal?: AbortSignal },
  ): Promise<import('../pages/publicTeamRoutePresentation').TeamRoutePresentation>
  querySavedTeamPlanReplay(
    query: SavedTeamPlanReplayQuery,
  ): Promise<import('./publicSavedTeamReplay').SavedTeamReplayPresentation>
  querySavedTeamSolutionComponents(
    query: SavedTeamSolutionComponentsQuery,
  ): Promise<import('./publicSavedTeamSolutionComponents').SavedTeamSolutionComponents>
  queryDevelopmentCandidateAlternatives(
    query: DevelopmentCandidateAlternativesQuery,
    options?: { signal?: AbortSignal },
  ): Promise<DevelopmentCandidateAlternativesQueryResult>
  queryDevelopmentWorkbenchRoute(
    query: DevelopmentWorkbenchRouteQuery,
  ): Promise<import('./publicDevelopmentWorkbenchRoute').DevelopmentWorkbenchRoutePresentation>
  queryWarehouseDiscTransitionUses?(
    query: WarehouseDiscTransitionUsesQuery,
    options?: { signal?: AbortSignal },
  ): Promise<WarehouseDiscTransitionUsesResult>
  queryWarehouseActions?(
    query: WarehouseActionsQuery,
    options?: { signal?: AbortSignal },
  ): Promise<import('./warehouseActionContract').WarehouseActionProjection>
}

export type ReviewedIncrementalEvent32Query = {
  contractVersion: typeof calculationQueryContractVersion
  kind: 'reviewed_incremental_event32'
  runId: string
  input: import('./publicReviewedIncrementalEvent32').ReviewedIncrementalEventInput32Dto
}

export type CommonAnomalySettlement32Query = {
  contractVersion: typeof calculationQueryContractVersion
  kind: 'common_anomaly_settlement32'
  runId: string
  /** Null reads the public vocabulary without calculating a settlement. */
  input: import('./publicCommonAnomalySettlement32').PublicCommonAnomalySettlementInput32 | null
}

export type PlanningBenchmark32Query = {
  contractVersion: typeof calculationQueryContractVersion
  kind: 'planning_benchmark32'
  runId: string
  candidateId: string
  fitFingerprint: string
  accountFingerprint: string
  sourceBindingFingerprint?: string
  declarations?: import('./publicPlanningEventDeclarations32').PlanningEventDeclarationsInput32
}
