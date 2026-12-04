import { buildAccountDecisionInputFingerprint } from '../decision/accountDecisionFingerprint'
import { requireCompiledRuntimeWithSignal, requireRunWithSignal } from './localQueryRuntimeGuard'
import type { AccountDecisionSnapshotCalculator } from './browserAccountDecisionWorker'
import type { CurrentGameDataRuntimeSelection } from '../gameDataPacks/runtimeSelection'
import {
  calculationQueryContractVersion,
  type AccountDecisionRun,
  type CalculationQueryClient,
} from './calculationQueryContract'
import { projectDevelopmentDirectoryQuery } from './developmentDirectoryQueryProjection'
import { createDevelopmentCandidateLoadoutCache } from './developmentCandidateLoadoutCache'
import { createDevelopmentCandidateAlternativesCache } from './developmentCandidateAlternativesCache'
import { createLocalTeamOverviewQuery } from './localTeamOverviewQuery'
import { isCurrentDevelopmentDirectoryFacts } from './publicDevelopmentDirectoryFacts'

export function createLocalCalculationQueryClientCore(options: {
  readRuntimeSelection: () => Promise<CurrentGameDataRuntimeSelection>
  calculateSnapshot: AccountDecisionSnapshotCalculator
  deferDirectorySourceTargets?: boolean
}): CalculationQueryClient {
  const runs = new Map<string, AccountDecisionRun>()
  const candidateLoadouts = createDevelopmentCandidateLoadoutCache()
  const candidateAlternatives = createDevelopmentCandidateAlternativesCache()
  const teamFits = new Map<
    string,
    Map<string, Awaited<ReturnType<CalculationQueryClient['calculateTargetTeamWarehouseFit']>>>
  >()
  let fitQuery: CalculationQueryClient['calculateTargetTeamWarehouseFit'] | undefined
  const pendingRuns = new Map<string, AbortController>()
  const calculateSnapshot = options.calculateSnapshot
  const readRuntimeSelection = options.readRuntimeSelection
  const invalidateRuns = () => {
    for (const controller of pendingRuns.values()) controller.abort()
    pendingRuns.clear()
    runs.clear()
    candidateLoadouts.clear()
    candidateAlternatives.clear()
    teamFits.clear()
  }

  async function requireCompiledRuntime() {
    let runtime: CurrentGameDataRuntimeSelection
    try {
      runtime = await readRuntimeSelection()
    } catch {
      invalidateRuns()
      throw new Error('无法读取游戏资料，请恢复与当前应用配套的资料后重新分析。')
    }
    if (runtime.status === 'compiled_current') return runtime
    // A package change invalidates every captured calculation. Do not leave a run address that a
    // caller could accidentally reuse for a portfolio query or a save flow.
    invalidateRuns()
    throw new Error(runtime.message)
  }

  const client: CalculationQueryClient = {
    async queryDevelopmentDirectoryFacts(query, requestOptions) {
      if (query.contractVersion !== calculationQueryContractVersion || !query.operationId)
        throw new Error('养成目录事实请求格式无效。')
      requestOptions?.signal?.throwIfAborted()
      await requireCompiledRuntime()
      requestOptions?.signal?.throwIfAborted()
      const { projectDevelopmentDirectoryFacts } =
        await import('./developmentDirectoryFactsProjection')
      requestOptions?.signal?.throwIfAborted()
      const result = projectDevelopmentDirectoryFacts(query)
      if (!isCurrentDevelopmentDirectoryFacts(result, query))
        throw new Error('养成目录事实与当前请求不一致，请重试。')
      return result
    },
    async queryDevelopmentWorkbenchFacts(query, requestOptions) {
      if (query.contractVersion !== calculationQueryContractVersion || !query.operationId)
        throw new Error('个人事实请求格式无效。')
      requestOptions?.signal?.throwIfAborted()
      await requireCompiledRuntime()
      requestOptions?.signal?.throwIfAborted()
      const { projectDevelopmentWorkbenchFacts } =
        await import('./developmentWorkbenchFactsProjection')
      requestOptions?.signal?.throwIfAborted()
      return projectDevelopmentWorkbenchFacts(query)
    },
    async queryCommonAnomalySettlement32(request) {
      const query = structuredClone(request)
      if (query.contractVersion !== calculationQueryContractVersion)
        throw new Error(`Unsupported Calculation/Query contract: ${query.contractVersion}.`)
      await requireCompiledRuntime()
      const { projectCommonAnomalySettlementQuery32 } =
        await import('./privateCommonAnomalySettlementQuery32')
      return projectCommonAnomalySettlementQuery32(query)
    },
    async queryPlanningBenchmark32(query) {
      const { projectPlanningBenchmark32 } = await import('./privatePlanningBenchmark32')
      if (query.contractVersion !== calculationQueryContractVersion)
        throw new Error(`Unsupported Calculation/Query contract: ${query.contractVersion}.`)
      await requireCompiledRuntime()
      const run = runs.get(query.runId)
      const fit = teamFits.get(query.runId)?.get(query.candidateId)
      if (!run || run.inputFingerprint !== query.accountFingerprint)
        throw new Error('账户分析已失效，请重新分析后读取逐次条件。')
      if (!fit || fit.fingerprint !== query.fitFingerprint)
        throw new Error('十八盘配装已变化，请重新生成后读取逐次条件。')
      if (query.declarations && !query.sourceBindingFingerprint)
        throw new Error('请先读取与当前配装绑定的条件定义。')
      return projectPlanningBenchmark32(
        {
          runId: run.runId,
          candidateId: query.candidateId,
          accountFingerprint: run.inputFingerprint,
          capturedAt: run.capturedAt,
          warehouse: run.input.warehouse,
          fit,
          selectedEquipment: fit.effectiveEquipmentParameters,
        },
        query.declarations,
        query.sourceBindingFingerprint,
      )
    },
    async queryReviewedIncrementalEvent32(query) {
      const { projectReviewedIncrementalEvent32 } =
        await import('./privateReviewedIncrementalEvent32')
      if (query.contractVersion !== calculationQueryContractVersion)
        throw new Error(`Unsupported Calculation/Query contract: ${query.contractVersion}.`)
      await requireCompiledRuntime()
      return projectReviewedIncrementalEvent32(query.runId, query.input)
    },
    releaseAccountDecisionRun(runId) {
      pendingRuns.get(runId)?.abort()
      pendingRuns.delete(runId)
      const run = runs.get(runId)
      if (run) {
        candidateLoadouts.forget(run)
        candidateAlternatives.forget(run)
      }
      runs.delete(runId)
      teamFits.delete(runId)
    },
    fingerprintAccountDecisionInput(input) {
      return buildAccountDecisionInputFingerprint(input).inputHash
    },

    async calculateAccountDecision(request) {
      const query = structuredClone(request)
      if (query.contractVersion !== calculationQueryContractVersion)
        throw new Error(`Unsupported Calculation/Query contract: ${query.contractVersion}.`)
      pendingRuns.get(query.runId)?.abort()
      const controller = new AbortController()
      pendingRuns.set(query.runId, controller)
      try {
        await requireCompiledRuntime()
        controller.signal.throwIfAborted()
        const snapshot = await calculateSnapshot(
          {
            ...query.input,
            capturedAt: query.capturedAt,
            deferWarehouseAnalysis: true,
          },
          { signal: controller.signal },
        )
        await requireCompiledRuntime()
        controller.signal.throwIfAborted()
        const run: AccountDecisionRun = {
          runId: query.runId,
          capturedAt: query.capturedAt,
          inputFingerprint: snapshot.fingerprint.inputHash,
          claimStatus: snapshot.claims.overall.status,
          decisionAuthority: {
            status: snapshot.decisionAuthority.status,
            recommendationCount: snapshot.decisionAuthority.recommendations.length,
            blockers:
              snapshot.decisionAuthority.status === 'blocked'
                ? [...snapshot.decisionAuthority.blockers]
                : [],
          },
          input: query.input,
          snapshot,
        }
        if (snapshot.warehouse) {
          const { projectWarehouseActions } = await import('./warehouseActionProjection')
          controller.signal.throwIfAborted()
          run.warehouseActions = projectWarehouseActions({
            run,
            status: 'current',
          })
        }
        const projectTargets = options.deferDirectorySourceTargets
          ? undefined
          : (await import('./developmentDirectorySourceTargets'))
              .projectDevelopmentDirectorySourceTargets
        controller.signal.throwIfAborted()
        run.developmentDirectory = projectDevelopmentDirectoryQuery(run, projectTargets)
        teamFits.delete(run.runId)
        runs.set(run.runId, run)
        return run
      } finally {
        if (pendingRuns.get(query.runId) === controller) pendingRuns.delete(query.runId)
      }
    },

    queryTeamOverviewPresentation: createLocalTeamOverviewQuery(
      runs,
      teamFits,
      requireCompiledRuntime,
    ),

    async queryTeamRoutePresentation(query, requestOptions) {
      const [{ projectPrivateTeamRoute }, { loadBoxCandidate }] = await Promise.all([
        import('../pages/privateTeamRouteProjection'),
        import('./boxAdmissionQueryProjection'),
      ])
      const run = await requireRunWithSignal(
        query,
        runs,
        requireCompiledRuntime,
        requestOptions?.signal,
      )
      return projectPrivateTeamRoute(
        loadBoxCandidate(run, query.developmentMemberIds ? 'formation:' + [...query.developmentMemberIds].sort().join('+') : query.candidateId, true),
        query.candidateId,
        query.developmentMemberIds,
      )
    },

    async querySavedTeamPlanReplay(query) {
      const [{ projectPrivateSavedTeamReplay }, { loadSavedBoxCandidate }] = await Promise.all([
        import('./privateSavedTeamReplayProjection'),
        import('./boxAdmissionQueryProjection'),
      ])
      if (query.contractVersion !== calculationQueryContractVersion)
        throw new Error(`Unsupported Calculation/Query contract: ${query.contractVersion}.`)
      await requireCompiledRuntime()
      const run = runs.get(query.runId)
      if (!run) throw new Error(`Account Decision run is unavailable: ${query.runId}.`)
      return projectPrivateSavedTeamReplay(
        loadSavedBoxCandidate(run, query.planId, query.planHash),
        query.planId,
        query.planHash,
      )
    },

    async querySavedTeamSolutionComponents(query) {
      const { projectPrivateSavedTeamSolutionComponents } =
        await import('./privateSavedTeamSolutionComponentsProjection')
      if (query.contractVersion !== calculationQueryContractVersion)
        throw new Error(`Unsupported Calculation/Query contract: ${query.contractVersion}.`)
      await requireCompiledRuntime()
      const run = runs.get(query.runId)
      if (!run) throw new Error(`Account Decision run is unavailable: ${query.runId}.`)
      return projectPrivateSavedTeamSolutionComponents(run, query.currentInput)
    },

    async queryDevelopmentWorkbenchRoute(query) {
      const { projectDevelopmentWorkbenchRoute } =
        await import('./developmentWorkbenchRouteProjection')
      if (query.contractVersion !== calculationQueryContractVersion)
        throw new Error(`Unsupported Calculation/Query contract: ${query.contractVersion}.`)
      await requireCompiledRuntime()
      const run = runs.get(query.runId)
      if (!run) throw new Error(`Account Decision run is unavailable: ${query.runId}.`)
      return projectDevelopmentWorkbenchRoute(
        run,
        query.selection,
        query.currentRecord,
        candidateLoadouts.read(run, query.selection),
      )
    },

    async queryDecisionPortfolio(query) {
      const { createLocalDecisionPortfolioQuery } = await import('./localDecisionPortfolioQuery')
      return createLocalDecisionPortfolioQuery({
        runs,
        requireCompiledRuntime,
        calculateTargetTeamWarehouseFit: (request) =>
          client.calculateTargetTeamWarehouseFit(request),
      })(query)
    },

    async calculateTargetTeamWarehouseFit(query, requestOptions) {
      const { createLocalTargetTeamFitQuery } = await import('./localTargetTeamFitQuery')
      fitQuery ??= createLocalTargetTeamFitQuery({
        runs,
        teamFits,
        requireCompiledRuntime,
      })
      return fitQuery(query, requestOptions)
    },

    async queryWarehouseActions(query, requestOptions) {
      if (query.contractVersion !== calculationQueryContractVersion)
        throw new Error('请更新页面后重试。')
      await requireCompiledRuntimeWithSignal(requireCompiledRuntime, requestOptions?.signal)
      const run = runs.get(query.runId)
      if (!run) throw new Error('本次仓库分析已失效，请重新分析。')
      const { ensureAccountDecisionWarehouseActions } =
        await import('../decision/accountDecisionWarehouseLazyProjection')
      requestOptions?.signal?.throwIfAborted()
      if (runs.get(query.runId) !== run) throw new Error('本次仓库分析已失效，请重新分析。')
      const result = ensureAccountDecisionWarehouseActions(run)
      await requireCompiledRuntimeWithSignal(requireCompiledRuntime, requestOptions?.signal)
      if (runs.get(query.runId) !== run) throw new Error('本次仓库分析已失效，请重新分析。')
      return result
    },

    async queryWarehouseDiscTransitionUses(query, options) {
      const { findWarehouseDiscTransitionUse, compareWarehouseDiscTransitionUses } =
        await import('../decision/warehouseDiscTransitionUses')
      if (query.contractVersion !== calculationQueryContractVersion)
        throw new Error('请更新页面后重试。')
      await requireCompiledRuntime()
      const run = runs.get(query.runId)
      if (!run || !run.input.warehouse.accountId) throw new Error('请重新分析仓库后查看过渡搭配。')
      if (!run.input.warehouse.discs.some((disc) => disc.id === query.discId))
        throw new Error('这张驱动盘已不在本次仓库记录中。')
      const agentIds = [
        ...new Set(
          run.input.warehouse.roster.agents
            .filter((agent) => agent.owned)
            .map((agent) => agent.agentId),
        ),
      ].sort()
      const uses = []
      for (const agentId of agentIds) {
        if (options?.signal?.aborted) throw new Error('已停止查看过渡搭配。')
        if (runs.get(query.runId) !== run) throw new Error('仓库已更新，请重新查看过渡搭配。')
        const use = findWarehouseDiscTransitionUse(run.input, query.discId, agentId)
        if (use) uses.push(use)
        // Keep the existing local async client responsive while checking owned agents.
        await new Promise<void>((resolve) => setTimeout(resolve, 0))
      }
      uses.sort(compareWarehouseDiscTransitionUses)
      return {
        runId: run.runId,
        inputFingerprint: run.snapshot.fingerprint.inputHash,
        discId: query.discId,
        accountId: run.input.warehouse.accountId,
        sideEffect: 'read_only',
        checkedAgentCount: agentIds.length,
        uses,
      }
    },

    async queryDevelopmentCandidateAlternatives(request) {
      const { createLocalDevelopmentCandidateQuery } =
        await import('./localDevelopmentCandidateQuery')
      return createLocalDevelopmentCandidateQuery({
        runs,
        requireCompiledRuntime,
        candidateLoadouts,
        candidateAlternatives,
      })(request)
    },
  }
  return client
}
