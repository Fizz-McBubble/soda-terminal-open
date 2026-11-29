import { currentSavedTeamBuildIntents } from './savedTeamBuildIntent'
import { warehouseDecisionDemand } from './warehouseDecisionDemand'
import { optimizeAccountBuilds } from '../optimizer/optimizeAccountBuilds'
import { analyzeAccountWarehouse } from '../warehouse/discWarehouseAnalysis'
import type {
  AccountDecisionSnapshot,
  BuildAccountDecisionInput,
} from './accountDecisionSnapshotContract'
import { projectAccountDecisionSnapshot } from './accountDecisionSnapshotProjection'

export { coordinateDecisionPortfolio } from './accountDecisionCoordination'
export {
  accountDecisionContractVersion,
  accountDecisionRevision,
  type AccountDecisionSnapshot,
  type BuildAccountDecisionInput,
  type DecisionClaim,
  type DecisionClaimStatus,
} from './accountDecisionSnapshotContract'
export {
  accountDecisionFingerprintContract,
  buildAccountDecisionInputFingerprint,
  type AccountDecisionFingerprint,
} from './accountDecisionFingerprint'

/**
 * The application boundary for account decisions. It composes existing data and algorithms but
 * never persists a plan or mutates account assets; pages may save only after a separate user action.
 */
export function buildAccountDecisionSnapshot(
  input: BuildAccountDecisionInput & { deferWarehouseAnalysis?: false },
): AccountDecisionSnapshot & {
  warehouse: NonNullable<AccountDecisionSnapshot['warehouse']>
}
export function buildAccountDecisionSnapshot(
  input: BuildAccountDecisionInput,
): AccountDecisionSnapshot
export function buildAccountDecisionSnapshot(input: BuildAccountDecisionInput) {
  return projectAccountDecisionSnapshot(input, {
    optimizeAccountBuilds,
    analyzeAccountWarehouse,
    currentSavedTeamBuildIntents,
    warehouseDecisionDemand,
  })
}
