import type { AccountDecisionRun } from './calculationQueryContract'
import type { RemoteCalculationResult } from './remoteCalculationProtocol'
import { packPublicWarehouseActions } from './publicWarehouseActionTransport'

export function projectPublicAccountDecisionRun(run: AccountDecisionRun): RemoteCalculationResult {
  const {
    runId,
    capturedAt,
    inputFingerprint,
    claimStatus,
    decisionAuthority,
    warehouseActions,
    developmentDirectory,
    developmentWorkbenchPresentation,
    teamPresentation,
  } = run
  // The browser keeps its own captured input (the remote client restores it after the response), so
  // `input` never travels. The captured decision travels as a display/validation subset: every field
  // kept here was enumerated from the audited public graph
  // (`outputs/n5-gate-b-public-field-usage.mjs`); the private research facts stay server side.
  const snapshot = {
    // Read-only proof travels with the run so a consumer can state the capture wrote nothing.
    sideEffect: run.snapshot?.sideEffect ?? ('read_only' as const),
    fingerprint: { inputHash: run.inputFingerprint },
    claims: { overall: { status: run.claimStatus } },
    decisionAuthority: run.decisionAuthority,
    hardConstraints: {
      active: run.snapshot?.hardConstraints?.active ?? [],
      canRestoreDefault: run.snapshot?.hardConstraints?.canRestoreDefault ?? false,
    },
    portfolioInput: {
      preference: {
        teamCount: run.snapshot?.portfolioInput?.preference?.teamCount ?? 1,
      },
    },
    allocation: {
      global: run.snapshot?.allocation?.global ?? [],
      diagnostics: run.snapshot?.allocation?.diagnostics ?? [],
    },
  }
  return {
    runId,
    capturedAt,
    inputFingerprint,
    claimStatus,
    decisionAuthority,
    snapshot,
    ...(warehouseActions ? { warehouseActions: packPublicWarehouseActions(warehouseActions) } : {}),
    ...(developmentDirectory ? { developmentDirectory } : {}),
    ...(developmentWorkbenchPresentation ? { developmentWorkbenchPresentation } : {}),
    ...(teamPresentation ? { teamPresentation } : {}),
  } as RemoteCalculationResult
}
