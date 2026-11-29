import { currentCapabilityGapMatrix } from '../gameDataPacks/currentCapabilityGapMatrix'
import { current31CandidateUniverseAudit } from '../teamEngine/current31CandidateUniverseAudit'
import { valueBenchmarkEvidencePolicy } from '../calculation/valueBenchmarkEvidence'
import { currentFormulaMechanicContractHash } from '../calculation/currentFormulaMechanicContracts'
import { currentWEnginePersonalPlanningEffectVersion } from '../calculation/currentWEnginePersonalPlanningEffects'
import { teamAssignmentObjectivePolicy } from '../optimizer/selectTeamObjectiveAssignment'
import { contentHash } from '../evaluation/contentHash'
import { currentDataAuthorityProjection } from '../gameDataPacks/currentDataAuthorityProjection'
import { current31TeamEngineD1Pack } from '../teamEngine/current31D1Pack'
import { current31TeamStrengthCalibrationBoundary } from './current31TeamStrengthCalibration'
import { current31TeamStrengthProductReadiness } from './current31TeamStrengthProductGate'
import { teamRatingDecisionTable } from './teamRatingEvaluator'
import { portfolioSelectionPolicy } from '../optimizer/multiTeamCoordinator'
import { candidateSetPlanPolicyVersion } from '../gameDataPacks/candidateSetPlanPolicy'
import { defaultTeamRecommendationPolicyIdentity } from './defaultTeamRecommendationPolicyIdentity'
import {
  warehouseAnalysisRuleVersion,
  warehouseUsePolicyVersion,
} from '../warehouse/warehousePolicyVersion'
import {
  absoluteDiscRetentionCatalogHash,
  absoluteDiscRetentionPolicy,
} from '../warehouse/absoluteDiscRetentionCatalog'
import { current31VariantBangbooRecommendationSet } from './current31VariantBangbooRecommendation'

export const decisionModelPolicyFacts = Object.freeze({
  mechanicDecisionTable: teamRatingDecisionTable,
  defaultTeamRecommendationPolicyIdentity,
  teamStrengthCalibration: current31TeamStrengthCalibrationBoundary,
  variantBangbooRecommendation: current31VariantBangbooRecommendationSet,
  normalizedBangbooBinding: 'scheme-parameter-adapter-v1',
  driveDiscFourPiecePolicy: 'disc-fixed-event-passives-r1',
  equipmentFormulaContract: currentFormulaMechanicContractHash,
  personalWEngineEffectVersion: currentWEnginePersonalPlanningEffectVersion,
  teamAssignmentObjectivePolicy,
  candidateSetPlanPolicyVersion,
  warehouseUsePolicyVersion,
  warehouseAnalysisRuleVersion,
  absoluteDiscRetentionCatalogHash,
  absoluteDiscRetentionPolicy,
  teamStrengthProductGate: current31TeamStrengthProductReadiness,
  portfolioSelectionPolicy,
})

/**
 * A saved team solution needs account facts, its exact build intent, and calculation authorities.
 * Global BOX review/candidate changes still refresh discovery, but must not invalidate an
 * unrelated saved solution whose own build intent and calculation inputs are unchanged.
 */
export const savedTeamSolutionCalculationAuthorityFacts = Object.freeze({
  contract: 'soda-saved-team-calculation-authority/v1',
  currentVersion: currentDataAuthorityProjection.currentVersion,
  versionGate: currentDataAuthorityProjection.versionGate,
  verifiedIncrementalCalculation: currentDataAuthorityProjection.verifiedIncrementalCalculation,
  staticPlanningCalculation: currentDataAuthorityProjection.staticPlanningCalculation,
})

export const bundledDecisionHashes = Object.freeze({
  dataAuthorityHash: contentHash(currentDataAuthorityProjection),
  teamEnginePackHash: contentHash(current31TeamEngineD1Pack),
  decisionModelHash: contentHash({ ...decisionModelPolicyFacts, valueBenchmarkEvidencePolicy }),
})

export const accountDecisionUniverseCounts = Object.freeze({
  legalAgentFormationCount: current31CandidateUniverseAudit.legalUniverse.agentFormationCount,
  formationBangbooCandidateCount:
    current31CandidateUniverseAudit.legalUniverse.formationBangbooCandidateCount,
  normalizedScoredFormationCount:
    current31CandidateUniverseAudit.normalizedDecisionScoreAudit.scoredFormationCount,
  normalizedScoredFormationBangbooCandidateCount:
    current31CandidateUniverseAudit.normalizedDecisionScoreAudit
      .scoredFormationBangbooCandidateCount,
})

export const planningDpsReadyAgentIds = Object.freeze(
  currentCapabilityGapMatrix.rows
    .filter((row) => row.calculation.status === 'ready')
    .map((row) => row.stableId),
)
