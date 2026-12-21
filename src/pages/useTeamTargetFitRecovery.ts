import { useEffect, type Dispatch, type MutableRefObject, type SetStateAction } from 'react'
import type { TargetTeamWarehouseFitQueryResult } from '../application/calculationQueryContract'
import type { useTargetTeamWarehouseFitCalculation } from '../application/accountDecisionWorldHooks'
import { currentTeamAnalysisSession, setCurrentTeamAnalysisSession } from './teamAnalysisSession'
import { standardReferenceContinuation32 } from './standardReferenceContinuation32'
import { isTeamDeploymentOrder } from '../application/publicTeamDeploymentOrder'
import { playerErrorMessage } from '../application/playerErrorMessage'

export function useTeamTargetFitRecovery({
  analysisRunId,
  calculateTargetTeamWarehouseFit,
  canRecoverTargetFit,
  recoveryAccountId,
  recoveryAttempt,
  recoveryInputHash,
  recoveryTeamId,
  targetCandidateId,
  fitForCandidate,
  confirmedEquipment,
  targetFitRequestGenerationRef,
  setTargetFitState,
  setFitStatus,
  setFitFailure,
}: {
  analysisRunId?: string
  calculateTargetTeamWarehouseFit: ReturnType<typeof useTargetTeamWarehouseFitCalculation>
  canRecoverTargetFit: boolean
  recoveryAccountId: string | null
  recoveryAttempt: number
  recoveryInputHash: string | null
  recoveryTeamId: string | null
  targetCandidateId: string | null
  fitForCandidate?: TargetTeamWarehouseFitQueryResult
  confirmedEquipment?: TargetTeamWarehouseFitQueryResult['effectiveEquipmentParameters']
  targetFitRequestGenerationRef: MutableRefObject<number>
  setTargetFitState: Dispatch<
    SetStateAction<{
      runId: string | undefined
      fit: TargetTeamWarehouseFitQueryResult | undefined
    }>
  >
  setFitStatus: Dispatch<SetStateAction<'idle' | 'running' | 'error'>>
  setFitFailure: Dispatch<SetStateAction<string | null>>
}) {
  useEffect(() => {
    if (!canRecoverTargetFit || !analysisRunId || !targetCandidateId) return
    let active = true
    const controller = new AbortController()
    const generation = ++targetFitRequestGenerationRef.current
    // StrictMode replays effects on first mount. Wait one microtask so its discarded
    // pass never submits a second calculation task.
    queueMicrotask(() => {
      if (
        !active ||
        controller.signal.aborted ||
        generation !== targetFitRequestGenerationRef.current
      )
        return
      setFitStatus('running')
      setFitFailure(null)
      void calculateTargetTeamWarehouseFit(
        analysisRunId,
        targetCandidateId,
        confirmedEquipment ?? undefined,
        fitForCandidate?.scenarioSelection,
        fitForCandidate?.eventConditionDeclarationsByAgentId,
        undefined,
        standardReferenceContinuation32(fitForCandidate, targetCandidateId),
        undefined,
        controller.signal,
      )
        .then((fit) => {
          if (
            !active ||
            controller.signal.aborted ||
            generation !== targetFitRequestGenerationRef.current
          )
            return
          const order = fitForCandidate?.targetExecution.deploymentOrder
          const recoveredFit: TargetTeamWarehouseFitQueryResult = isTeamDeploymentOrder(order, fit.memberIds)
            ? { ...fit, targetExecution: { ...fit.targetExecution, deploymentOrder: [...order] } }
            : fit
          const session = currentTeamAnalysisSession
          if (
            recoveryTeamId &&
            session?.result.analysisRunId === analysisRunId &&
            session.result.warehouse.accountId === recoveryAccountId &&
            session.result.decisionSnapshot.fingerprint.inputHash === recoveryInputHash
          )
            setCurrentTeamAnalysisSession({
              ...session,
              result: {
                ...session.result,
                targetTeamFits: { ...session.result.targetTeamFits, [recoveryTeamId]: recoveredFit },
              },
            })
          setTargetFitState({ runId: analysisRunId, fit: recoveredFit })
          setFitStatus('idle')
        })
        .catch((error: unknown) => {
          if (
            active &&
            !controller.signal.aborted &&
            generation === targetFitRequestGenerationRef.current
          ) {
            setFitFailure(playerErrorMessage(error, '配装生成失败，请重试。'))
            setFitStatus('error')
          }
        })
    })
    return () => {
      active = false
      controller.abort()
      targetFitRequestGenerationRef.current += 1
    }
  }, [
    analysisRunId,
    calculateTargetTeamWarehouseFit,
    canRecoverTargetFit,
    recoveryAccountId,
    recoveryAttempt,
    recoveryInputHash,
    recoveryTeamId,
    targetCandidateId,
    fitForCandidate,
    confirmedEquipment,
    targetFitRequestGenerationRef,
    setTargetFitState,
    setFitStatus,
    setFitFailure,
  ])
}
