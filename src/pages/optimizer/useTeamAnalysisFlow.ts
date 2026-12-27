import { useSavedEdit } from './useSavedEdit'
import { useEffectEvent, useLayoutEffect, useRef } from 'react'
import { browserCalculationInputFingerprint } from '../../application/browserCalculationInputFingerprint'
import { loadWorldInput } from '../../application/accountDecisionWorldModel'
import { playerErrorMessage } from '../../application/playerErrorMessage'
import { beginUsageOperation } from '../../usageStatistics/client'
import { loadCoreWarehouseSummary } from '../../accounts/coreWarehouse'
import type { AccountPlanningDraft } from '../../accounts/types'
import { prepareRemainingBox } from '../../application/remainingBox'
import {
  currentTeamOverviewFromQuery,
  retainTeamAnalysisAfterCancellation,
  waitForAnalysisStage,
} from '../teamAnalysisRecovery'
import {
  currentTeamAnalysisSession,
  setCurrentTeamAnalysisSession,
  type TeamAnalysisResult,
} from '../teamAnalysisSession'
import { traceTeamRematch } from './teamRematchTrace'
import type { UseTeamAnalysisFlowOptions } from './teamAnalysisFlowTypes'

type TeamAnalysisAccountSummary = UseTeamAnalysisFlowOptions['accountSummary']
type TeamAnalysisDecisionWorld = UseTeamAnalysisFlowOptions['decisionWorld']

function reusableCurrentRun(
  decisionWorld: TeamAnalysisDecisionWorld,
  accountSummary: TeamAnalysisAccountSummary,
  expected?: { runId: string; accountId: string; fingerprint: string },
) {
  if (!accountSummary || accountSummary.hydrating || !accountSummary.accountId) return null
  if (decisionWorld.status !== 'current') return null
  const { run } = decisionWorld
  if (run.input.warehouse.accountId !== accountSummary.accountId) return null
  if (run.inputFingerprint !== run.snapshot.fingerprint.inputHash) return null
  if (decisionWorld.liveFingerprint !== run.snapshot.fingerprint.inputHash) return null
  if (
    expected &&
    (run.runId !== expected.runId ||
      run.input.warehouse.accountId !== expected.accountId ||
      run.snapshot.fingerprint.inputHash !== expected.fingerprint)
  )
    return null
  return run
}

export function useTeamAnalysisFlow({
  accountSummary,
  decisionWorld,
  autoStartOnEntry = true,
  reservedPlanIds,
  contextAgentId,
  contextPlanId,
  contextDiscId,
  rematchRequest: rematchRequestRef,
  analysis,
  setAnalysis,
  lastCompleteAnalysis,
  setLastCompleteAnalysis,
  setAnalysisSnapshot,
  setRequestedSelectedId,
  setRemainingBoxError,
  setRemainingBoxOpen,
  setOverviewFeedback,
  setPreparingItemId,
  setPreparationError,
  analysisRequest: analysisRequestRef,
  remainingRequest: remainingRequestRef,
  remainingRunning: remainingRunningRef,
  prepareRequest: prepareRequestRef,
  identityForRun,
  queryTeamOverview,
  queryTeamRoute,
  querySavedReplay,
  queueFitOverview,
  releasePreviousDetached,
  calculateDetached,
  calculateTargetTeamWarehouseFit,
  releaseRun,
  navigate,
}: UseTeamAnalysisFlowOptions) {
  const pendingRunId = useRef<string | null>(null)
  const autoStartAttemptedKey = useRef<string | null>(null)
  const latestDecisionWorld = useRef(decisionWorld)
  const latestAccountSummary = useRef(accountSummary)
  useLayoutEffect(() => {
    latestDecisionWorld.current = decisionWorld
    if (accountSummary && !accountSummary.hydrating) latestAccountSummary.current = accountSummary
  }, [accountSummary, decisionWorld])
  const cancelAnalysis = () => {
    analysisRequestRef.current += 1
    remainingRequestRef.current += 1
    prepareRequestRef.current += 1
    remainingRunningRef.current = false
    rematchRequestRef.current = null
    latestDecisionWorld.current.cancelCalculation?.()
    if (pendingRunId.current) releaseRun(pendingRunId.current)
    pendingRunId.current = null
    setAnalysisSnapshot(null)
    setPreparingItemId(null)
    const retained = retainTeamAnalysisAfterCancellation(
      lastCompleteAnalysis,
      latestAccountSummary.current,
      latestDecisionWorld.current,
    )
    setCurrentTeamAnalysisSession(retained)
    setAnalysis(retained ?? { kind: 'ready' })
  }
  // Browser navigation commits before a suspended destination replaces this page. Do not let
  // its still-mounted async work advance while React is waiting to run the effect cleanup.
  const edit = useSavedEdit()
  const isCurrentRoute = () =>
    edit?.active
      ? window.location.pathname === edit.path &&
        new URLSearchParams(window.location.search).get('edit') === '1'
      : window.location.pathname === '/loadouts/team'
  const continueRematch = async (result: TeamAnalysisResult, plans: AccountPlanningDraft[]) => {
    const request = rematchRequestRef.current
    traceTeamRematch('continue.enter', {
      hasRequest: Boolean(request),
      generation: analysisRequestRef.current,
    })
    if (!request) return
    rematchRequestRef.current = null
    const analysisGeneration = analysisRequestRef.current
    const generation = ++prepareRequestRef.current
    const isCurrentRequest = () => {
      const checks = {
        analysisCurrent: analysisGeneration === analysisRequestRef.current,
        prepareCurrent: generation === prepareRequestRef.current,
        routeCurrent: isCurrentRoute(),
        accountCurrent:
          !latestAccountSummary.current?.hydrating &&
          latestAccountSummary.current?.accountId === result.warehouse.accountId &&
          latestAccountSummary.current?.appSessionId === result.appSessionId &&
          (!latestDecisionWorld.current.liveInput?.warehouse.accountId ||
            latestDecisionWorld.current.liveInput.warehouse.accountId ===
              result.warehouse.accountId),
      }
      if (
        !checks.analysisCurrent ||
        !checks.prepareCurrent ||
        !checks.routeCurrent ||
        !checks.accountCurrent
      )
        traceTeamRematch('continue.reject.generation', checks)
      return (
        checks.analysisCurrent &&
        checks.prepareCurrent &&
        checks.routeCurrent &&
        checks.accountCurrent
      )
    }
    const hasCurrentSession = () => {
      const session = currentTeamAnalysisSession
      traceTeamRematch('continue.session', {
        complete: session?.kind === 'complete',
        appMatches: session?.result.appSessionId === result.appSessionId,
        accountMatches: session?.result.warehouse.accountId === result.warehouse.accountId,
        runMatches: session?.result.analysisRunId === result.analysisRunId,
        fingerprintMatches: session?.result.inputFingerprint === result.inputFingerprint,
      })
      return (
        session?.kind === 'complete' &&
        session.result.appSessionId === result.appSessionId &&
        session.result.warehouse.accountId === result.warehouse.accountId &&
        session.result.analysisRunId === result.analysisRunId &&
        session.result.inputFingerprint === result.inputFingerprint
      )
    }
    const plan = plans.find((item) => item.id === request.planId)
    const match = plan ? (await querySavedReplay(result, plan).catch(() => null))?.match : undefined
    if (!isCurrentRequest()) return
    const candidateId = request.planId ? match?.buildIntent?.exactTeam.candidateId : request.teamId
    traceTeamRematch('continue.identity', {
      hasPlan: Boolean(plan),
      hasReplay: Boolean(match),
      hasCandidate: Boolean(candidateId),
    })
    // Recommendations are a presentation subset and can omit a current team.
    // The private route Query validates the exact requested
    // identity against this run's complete producer facts.
    if (candidateId) {
      traceTeamRematch('route.dispatch', { generation, analysisGeneration })
      const entry = await queryTeamRoute(result, candidateId).catch(() => null)
      traceTeamRematch('route.received', {
        accepted: Boolean(entry),
        hasTeam: Boolean(entry?.team),
        hasTarget: Boolean(entry?.targetCandidateId),
      })
      if (!isCurrentRequest()) return
      if (!hasCurrentSession()) {
        setOverviewFeedback('账户资料已更新，请重新分析后再配装。')
        return
      }
      if (!entry) {
        setOverviewFeedback('队伍详情已变化，请重新分析后再配装。')
        return
      }
      if (!entry.team || !entry.targetCandidateId) {
        setOverviewFeedback('这支队伍暂不能生成配装，请重新选择搭配。')
        return
      }
      const context = plan?.solutionContext
      const direction = context?.developmentTeamDirection
      const selection = direction
        ? '?' +
          new URLSearchParams({
            buildAgent: direction.agentId,
            buildDirection: direction.directionId,
          })
        : ''
      const destination = `/loadouts/team/${encodeURIComponent(candidateId)}${selection}`
      if (!entry.discOnlyCandidate && !entry.team.bangbooId && !entry.automaticBangboo) {
        traceTeamRematch('continue.navigate.choice', { discOnly: Boolean(entry.discOnlyCandidate) })
        navigate(destination, { replace: true })
        return
      }
      setPreparingItemId(candidateId)
      setPreparationError(null)
      setOverviewFeedback('正在重新搭配装备…')
      const finishUsage = beginUsageOperation('team_loadout')
      try {
        traceTeamRematch('fit.dispatch', { generation, analysisGeneration })
        const fit = await calculateTargetTeamWarehouseFit(
          result.analysisRunId,
          entry.targetCandidateId,
          match?.effectiveEquipmentParameters?.source === 'player_confirmed'
            ? match.effectiveEquipmentParameters
            : undefined,
          context?.scenarioSelection,
          context?.eventConditionDeclarationsByAgentId,
          undefined,
          context?.standardReferenceRequest32,
          undefined,
          undefined, // signal
          direction,
        )
        traceTeamRematch('fit.received', { generation, analysisGeneration })
        if (!isCurrentRequest()) {
          finishUsage('cancelled')
          return
        }
        const session = currentTeamAnalysisSession
        if (!session || !hasCurrentSession()) {
          finishUsage('cancelled')
          setOverviewFeedback('账户资料已更新，请重新分析后再配装。')
          return
        }
        finishUsage(fit.status === 'ready' ? 'success' : 'incomplete')
        const nextFits = { ...session.result.targetTeamFits, [entry.team.id]: fit }
        setCurrentTeamAnalysisSession({
          ...session,
          result: {
            ...session.result,
            targetTeamFits: nextFits,
            fitOverviewModel: undefined,
          },
        })
        navigate(destination, { replace: true })
        traceTeamRematch('continue.navigate.fit', { generation })
        queueFitOverview(session.result, nextFits)
      } catch {
        finishUsage(isCurrentRequest() ? 'failure' : 'cancelled')
        traceTeamRematch('fit.reject.query', { current: isCurrentRequest() })
        if (isCurrentRequest())
          setOverviewFeedback('这支队伍的配装生成失败，请重新搭配；账户资产没有改变。')
      } finally {
        if (isCurrentRequest()) setPreparingItemId(null)
      }
    } else if (request.planId || request.teamId) {
      setOverviewFeedback('原方案的成员暂无法匹配当前队伍建议，请重新选择搭配。原方案仍保留。')
    }
  }

  const startAnalysis = async ({
    forceRefresh = false,
  }: {
    forceRefresh?: boolean
  } = {}) => {
    if (!accountSummary || accountSummary.hydrating || !accountSummary.accountId) return
    const request = ++analysisRequestRef.current
    const requestAccountId = accountSummary?.accountId
    const requestAppSessionId = accountSummary?.appSessionId
    traceTeamRematch('analysis.start', { generation: request })
    const isCurrentRequest = () => {
      const current =
        request === analysisRequestRef.current &&
        isCurrentRoute() &&
        !latestAccountSummary.current?.hydrating &&
        Boolean(requestAccountId) &&
        latestAccountSummary.current?.accountId === requestAccountId &&
        latestAccountSummary.current?.appSessionId === requestAppSessionId &&
        (!latestDecisionWorld.current.liveInput?.warehouse.accountId ||
          latestDecisionWorld.current.liveInput.warehouse.accountId === requestAccountId)
      if (!current)
        traceTeamRematch('analysis.reject.generation', {
          expected: request,
          actual: analysisRequestRef.current,
        })
      return current
    }
    remainingRequestRef.current += 1
    remainingRunningRef.current = false
    let currentStage = 1
    if (analysis.kind === 'complete' || analysis.kind === 'stale') setLastCompleteAnalysis(analysis)
    setRequestedSelectedId(null)
    setAnalysisSnapshot(null)
    setAnalysis({ kind: 'running', stage: currentStage })
    try {
      await waitForAnalysisStage()
      if (!isCurrentRequest()) return
      // URL/rematch re-analysis and stale or failed sessions are explicit refresh
      // intents. Ordinary entry may consume the already validated current run.
      const shouldForceRefresh =
        forceRefresh ||
        latestDecisionWorld.current.analysisIssue?.kind === 'run_lost' ||
        Boolean(rematchRequestRef.current) ||
        analysis.kind === 'stale' ||
        analysis.kind === 'error'
      if (!shouldForceRefresh) {
        const reused = await reuseCurrentAnalysis()
        if (reused) return
        if (!isCurrentRequest()) return
        traceTeamRematch('analysis.reuse.reject', {
          worldStatus: latestDecisionWorld.current.status,
        })
      }
      const initialWarehouse = await loadCoreWarehouseSummary()
      if (!isCurrentRequest()) return
      if (!initialWarehouse || initialWarehouse.accountId !== requestAccountId) {
        traceTeamRematch('analysis.reject.no_account', {})
        setAnalysis({ kind: 'unable', reason: 'no_account' })
        return
      }
      const snapshot = {
        accountName: initialWarehouse.account?.displayName ?? '当前账户',
        ownedAgentCount: initialWarehouse.roster.agents.filter((agent) => agent.owned).length,
        discCount: initialWarehouse.discCount,
        capturedAt: new Date(),
      }
      setAnalysisSnapshot(snapshot)
      if (!initialWarehouse.hasRecommendableDiscs) {
        traceTeamRematch('analysis.reject.empty_warehouse', {})
        setAnalysis({ kind: 'unable', reason: 'empty_warehouse' })
        return
      }

      currentStage = 2
      setAnalysis({ kind: 'running', stage: currentStage })
      await waitForAnalysisStage()
      if (!isCurrentRequest()) return
      currentStage = 3
      setAnalysis({ kind: 'running', stage: currentStage })
      await waitForAnalysisStage()
      if (!isCurrentRequest()) return
      // The home query may already have completed while the roster was being read.
      const world = latestDecisionWorld.current
      const sharedRun = shouldForceRefresh
        ? await world.refresh()
        : (reusableCurrentRun(world, latestAccountSummary.current) ??
          (await world.refresh({ reuseInitial: true })))
      traceTeamRematch('analysis.refresh.received', {
        hasRun: Boolean(sharedRun),
        current: isCurrentRequest(),
      })
      if (!isCurrentRequest()) return
      if (!sharedRun) throw new Error('当前账户资料暂时无法用于分析。')
      const { snapshot: decisionSnapshot, input } = sharedRun
      pendingRunId.current = sharedRun.runId
      const warehouse = input.warehouse
      const savedPlans = input.drafts
      const initialFingerprint = decisionSnapshot.fingerprint.inputHash

      currentStage = 4
      setAnalysis({ kind: 'running', stage: currentStage })
      await waitForAnalysisStage()
      if (!isCurrentRequest()) return
      const overviewModel =
        (!(contextAgentId || contextPlanId || contextDiscId)
          ? currentTeamOverviewFromQuery(sharedRun)
          : null) ??
        (await queryTeamOverview(identityForRun(sharedRun), {
          agentId: contextAgentId,
          planId: contextPlanId,
          discId: contextDiscId,
        }))
      if (!isCurrentRequest()) return

      currentStage = 5
      setAnalysis({ kind: 'running', stage: currentStage })
      await waitForAnalysisStage()
      if (!isCurrentRequest()) return
      const result = {
        appSessionId: accountSummary?.appSessionId ?? crypto.randomUUID(),
        analysisRunId: sharedRun.runId,
        warehouse,
        overviewModel,
        presentationContext: {
          agentId: contextAgentId,
          planId: contextPlanId,
          discId: contextDiscId,
        },
        decisionSnapshot,
        capturedAt: new Date(sharedRun.capturedAt),
        inputFingerprint: initialFingerprint,
        inputReadFingerprint: browserCalculationInputFingerprint(sharedRun.input),
        targetTeamFits: {},
      }
      const nextAnalysis = { kind: 'complete' as const, result }
      setLastCompleteAnalysis(nextAnalysis)
      releasePreviousDetached(sharedRun.runId)
      setCurrentTeamAnalysisSession(nextAnalysis)
      setAnalysis(nextAnalysis)
      pendingRunId.current = null
      void continueRematch(result, savedPlans)
    } catch (error) {
      traceTeamRematch('analysis.reject.error', { current: isCurrentRequest() })
      if (isCurrentRequest())
        setAnalysis({
          kind: 'error',
          stage: currentStage,
          message:
            error instanceof Error && error.message.startsWith('队伍展示结果')
              ? error.message
              : undefined,
        })
    }
  }

  const startRemainingBoxAnalysis = async () => {
    if (remainingRunningRef.current || accountSummary?.hydrating || !accountSummary?.accountId)
      return
    analysisRequestRef.current += 1
    remainingRunningRef.current = true
    const requestId = ++remainingRequestRef.current
    const accountId = accountSummary.accountId
    const appSessionId = accountSummary.appSessionId
    const isCurrentRequest = () =>
      remainingRequestRef.current === requestId &&
      isCurrentRoute() &&
      !latestAccountSummary.current?.hydrating &&
      latestAccountSummary.current?.accountId === accountId &&
      latestAccountSummary.current?.appSessionId === appSessionId &&
      (!latestDecisionWorld.current.liveInput?.warehouse.accountId ||
        latestDecisionWorld.current.liveInput.warehouse.accountId === accountId)
    setRemainingBoxError(null)
    setAnalysis({ kind: 'running', stage: 1 })
    let uncommittedRunId: string | null = null
    try {
      const retainedSource = reusableCurrentRun(
        latestDecisionWorld.current,
        latestAccountSummary.current,
      )
      // A saved-plan write can precede liveQuery. Check the persisted input before
      // reusing the current run, without replacing it just to calculate a detached BOX.
      const currentInput = retainedSource ? await loadWorldInput() : null
      if (!isCurrentRequest()) return
      const reusableSource =
        retainedSource &&
        currentInput &&
        browserCalculationInputFingerprint(currentInput) ===
          browserCalculationInputFingerprint(retainedSource.input)
          ? reusableCurrentRun(latestDecisionWorld.current, latestAccountSummary.current, {
              runId: retainedSource.runId,
              accountId,
              fingerprint: retainedSource.inputFingerprint,
            })
          : null
      const source = reusableSource ?? (await decisionWorld.refresh())
      if (!isCurrentRequest()) return
      if (!source) throw new Error('账户资料尚未就绪，请重试。')
      if (source.input.warehouse.accountId !== accountId)
        throw new Error('当前账户已切换，请重新分析。')
      const prepared = prepareRemainingBox(source.input, reservedPlanIds)
      setAnalysis({ kind: 'running', stage: 3 })
      const detachedRunId = crypto.randomUUID()
      pendingRunId.current = detachedRunId
      const run = await calculateDetached(prepared.input, detachedRunId)
      uncommittedRunId = run.runId
      if (!isCurrentRequest()) {
        releaseRun(run.runId)
        return
      }
      const result: TeamAnalysisResult = {
        appSessionId: accountSummary!.appSessionId,
        analysisRunId: run.runId,
        sourceRunId: source.runId,
        reservations: prepared.reservations,
        warehouse: source.input.warehouse,
        overviewModel: await queryTeamOverview(
          identityForRun(run),
          { agentId: null, planId: null, discId: null },
          source.runId,
          reservedPlanIds,
        ),
        presentationContext: { agentId: null, planId: null, discId: null },
        decisionSnapshot: run.snapshot,
        capturedAt: new Date(run.capturedAt),
        inputFingerprint: source.snapshot.fingerprint.inputHash,
        inputReadFingerprint: browserCalculationInputFingerprint(source.input),
        targetTeamFits: {},
      }
      if (!isCurrentRequest()) {
        releaseRun(run.runId)
        uncommittedRunId = null
        return
      }
      const next = { kind: 'complete' as const, result }
      releasePreviousDetached(run.runId)
      setCurrentTeamAnalysisSession(next)
      uncommittedRunId = null
      setLastCompleteAnalysis(next)
      setAnalysis(next)
      pendingRunId.current = null
      setRemainingBoxOpen(false)
    } catch (error) {
      if (uncommittedRunId) releaseRun(uncommittedRunId)
      if (!isCurrentRequest()) return
      setRemainingBoxError(
        error instanceof Error && error.name === 'AbortError'
          ? '本次分析已取消。'
          : playerErrorMessage(error, '剩余队伍分析未完成，请重试。'),
      )
      setRemainingBoxOpen(true)
      setAnalysis(lastCompleteAnalysis ?? { kind: 'ready' })
    } finally {
      if (isCurrentRequest()) remainingRunningRef.current = false
    }
  }

  const reuseCurrentAnalysis = async () => {
    traceTeamRematch('reuse.enter', {
      worldStatus: decisionWorld.status,
      hasRequest: Boolean(rematchRequestRef.current),
      generation: analysisRequestRef.current,
    })
    if (
      Boolean(rematchRequestRef.current) ||
      decisionWorld.analysisIssue?.kind === 'run_lost' ||
      analysis.kind === 'stale' ||
      analysis.kind === 'error'
    )
      return false
    const run = reusableCurrentRun(decisionWorld, accountSummary)
    if (!run) return false
    const request = analysisRequestRef.current
    const currentOverview = currentTeamOverviewFromQuery(run)
    traceTeamRematch('reuse.overview', {
      accepted: Boolean(currentOverview),
      hasProjection: Boolean(run.teamPresentation),
      runMatches: run.teamPresentation?.runId === run.runId,
      accountMatches: run.teamPresentation?.accountId === run.input.warehouse.accountId,
      fingerprintMatches:
        run.teamPresentation?.inputFingerprint === run.snapshot.fingerprint.inputHash,
      liveFingerprintMatches: decisionWorld.liveFingerprint === run.snapshot.fingerprint.inputHash,
      summaryAccountMatches: run.input.warehouse.accountId === accountSummary?.accountId,
    })
    let overviewModel: TeamAnalysisResult['overviewModel']
    try {
      overviewModel =
        contextAgentId || contextPlanId || contextDiscId
          ? await queryTeamOverview(identityForRun(run), {
              agentId: contextAgentId,
              planId: contextPlanId,
              discId: contextDiscId,
            })
          : (currentOverview ??
            (await queryTeamOverview(identityForRun(run), {
              agentId: null,
              planId: null,
              discId: null,
            })))
    } catch (error) {
      traceTeamRematch('reuse.overview.reject', {
        message: error instanceof Error ? error.message : 'unknown',
      })
      return false
    }
    if (request !== analysisRequestRef.current || !isCurrentRoute()) {
      traceTeamRematch('reuse.reject.generation', {
        expected: request,
        actual: analysisRequestRef.current,
      })
      return true
    }
    const latestRun = reusableCurrentRun(
      latestDecisionWorld.current,
      latestAccountSummary.current,
      {
        runId: run.runId,
        accountId: run.input.warehouse.accountId ?? '',
        fingerprint: run.snapshot.fingerprint.inputHash,
      },
    )
    if (!latestRun || latestDecisionWorld.current.analysisIssue?.kind === 'run_lost') {
      traceTeamRematch('reuse.reject.changed', {
        worldStatus: latestDecisionWorld.current.status,
      })
      return false
    }
    const result = {
      appSessionId: latestAccountSummary.current?.appSessionId ?? crypto.randomUUID(),
      analysisRunId: latestRun.runId,
      warehouse: latestRun.input.warehouse,
      overviewModel,
      presentationContext: {
        agentId: contextAgentId,
        planId: contextPlanId,
        discId: contextDiscId,
      },
      decisionSnapshot: latestRun.snapshot,
      capturedAt: new Date(latestRun.capturedAt),
      inputFingerprint: latestRun.snapshot.fingerprint.inputHash,
      inputReadFingerprint: browserCalculationInputFingerprint(latestRun.input),
      targetTeamFits: {},
    }
    const nextAnalysis = { kind: 'complete' as const, result }
    queueMicrotask(() => {
      traceTeamRematch('reuse.commit.microtask', {
        current: request === analysisRequestRef.current,
        hasRequest: Boolean(rematchRequestRef.current),
      })
      if (request !== analysisRequestRef.current || !isCurrentRoute()) return
      setLastCompleteAnalysis(nextAnalysis)
      releasePreviousDetached(latestRun.runId)
      setCurrentTeamAnalysisSession(nextAnalysis)
      setAnalysis(nextAnalysis)
      void continueRematch(result, latestRun.input.drafts)
    })
    return true
  }

  const autoStartKey =
    autoStartOnEntry &&
    !accountSummary?.hydrating &&
    accountSummary?.accountId &&
    accountSummary.appSessionId &&
    accountSummary.agentCount > 0 &&
    accountSummary.discCount > 0
      ? `${accountSummary.accountId}:${accountSummary.appSessionId}`
      : null
  const startAnalysisOnEntry = useEffectEvent(() => {
    void startAnalysis()
  })
  useLayoutEffect(() => {
    if (
      analysis.kind !== 'ready' ||
      !autoStartKey ||
      autoStartAttemptedKey.current === autoStartKey
    )
      return
    // Entry analysis is one-shot per account session. Cancel, failure and stale stay explicit.
    autoStartAttemptedKey.current = autoStartKey
    startAnalysisOnEntry()
  }, [analysis.kind, autoStartKey])

  return {
    startAnalysis,
    cancelAnalysis,
    startRemainingBoxAnalysis,
    reuseCurrentAnalysis,
  }
}
