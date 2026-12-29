import type { AgentDiscProfile } from '../assault/engine'
import type { StatKey } from '../domain/schemas'
import type { DiscContribution, CandidatePanelObjective, OptimizedBuild } from './optimizeBuild'
import type { TeamSearchEvidence } from './searchTeamAssignments'
import type { CandidateEffectiveCritProjection } from './candidateEffectiveCritObjective'

export type AccountDiscChoice = DiscContribution & {
  /** Positive-weight lines on this disc in this build. Older allocations omit the mask. */
  effectiveStatKeys?: readonly StatKey[]
  effectiveLines: number
  effectiveRolls: number
  wastedUpgrades: number
}

export type AccountLoadout = {
  /** Reviewed equipment source bound to this exact physical assignment. */
  reviewedDiscAlternative?: import('../gameDataPacks/reviewedPlayerDiscAlternatives').ReviewedPlayerDiscBinding
  /** Personal score qualification; absent for legacy/team loadouts. */
  personalDiscScore?: import('../application/publicDevelopmentDiscScore').DevelopmentDiscScore
  /** The personal source was unavailable; totalScore is not a comparable result. */
  personalScoreUnavailable?: true
  effectiveCritObjective?: CandidateEffectiveCritProjection
  agentId: string
  discs: AccountDiscChoice[]
  totalScore: number
  setCounts: Record<string, number>
  setPattern: '4+2' | '2+2+2' | 'scattered'
  confidence: AgentDiscProfile['confidence']
  scenario: string
  contextRationale: string[]
  teamAssumptions: string[]
  bangbooIds: string[]
  degraded: boolean
  degradeReasons: string[]
  panelObjective?: CandidatePanelObjective
  panelObjectiveStatus?: OptimizedBuild['panelObjectiveStatus']
}

export type UnavailableDiagnosis = {
  agentId: string
  scope: 'independent' | 'global'
  missingSlots: number[]
  reasons: string[]
  actions: string[]
}

export type AccountBuildResult = {
  deferred?: boolean
  independent: AccountLoadout[]
  global: AccountLoadout[]
  gaps: Record<string, number>
  conflicts: Record<string, Array<{ discId: string; ownerAgentId: string }>>
  independentUnavailableAgentIds: string[]
  globalUnavailableAgentIds: string[]
  unavailableAgentIds: string[]
  diagnostics: UnavailableDiagnosis[]
  warehouseHash: string
  inputHash: string
  elapsedMs: number
  exactWithinModel: boolean
  teamSearch?: TeamSearchEvidence
  boundary: string
}
