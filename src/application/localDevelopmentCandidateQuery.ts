import {
  normalizeReviewedEventConditionDeclarations32,
  reviewedEventConditionDeclarationsIdentity32,
} from '../calculation/reviewedEventConditionDeclarations32'
import {
  projectDevelopmentWEngineComparison,
  projectDevelopmentWEngineOptions,
} from './developmentWEngineComparisonProjection'
import { supportsPotentialImage } from '../assault/agentCapabilities'
import { stableContentHash } from '../gameDataPacks/types'
import { projectDevelopmentCandidateAlternatives } from '../decision/developmentCandidateAlternatives'
import { projectDevelopmentParameterizedCandidates } from './developmentParameterizedCandidates'
import {
  projectDevelopmentValueBenchmarks,
  createDevelopmentValueBenchmarkEvaluator,
} from '../decision/developmentValueBenchmark'
import { projectDevelopmentCandidatePresentation } from './developmentCandidatePresentation'
import { parseDevelopmentParametersByRank } from '../accounts/developmentComparisonParametersSchema'
import { projectDevelopmentComparisonPanels } from './developmentComparisonPanelProjection'
import { resolveCurrentPlanningScenario32 } from '../calculation/currentPlanningScenario32'
import { validateSourceResourceGrantDeclaration32 } from '../calculation/sourceMechanismResourceGrantContract32'
import { projectReviewedIncrementalEventMetadata32 } from './privateReviewedIncrementalEvent32'
import {
  calculationQueryContractVersion,
  type AccountDecisionRun,
  type CalculationQueryClient,
} from './calculationQueryContract'
import type { createDevelopmentCandidateLoadoutCache } from './developmentCandidateLoadoutCache'
import type { createDevelopmentCandidateAlternativesCache } from './developmentCandidateAlternativesCache'

export function createLocalDevelopmentCandidateQuery({
  runs,
  requireCompiledRuntime,
  candidateLoadouts,
  candidateAlternatives,
}: {
  runs: ReadonlyMap<string, AccountDecisionRun>
  requireCompiledRuntime: () => Promise<unknown>
  candidateLoadouts: ReturnType<typeof createDevelopmentCandidateLoadoutCache>
  candidateAlternatives: ReturnType<typeof createDevelopmentCandidateAlternativesCache>
}): CalculationQueryClient['queryDevelopmentCandidateAlternatives'] {
  return async (request) => {
    const query = structuredClone(request)
    if (query.contractVersion !== calculationQueryContractVersion)
      throw new Error(`Unsupported Calculation/Query contract: ${query.contractVersion}.`)
    const resourceGrantValidation = validateSourceResourceGrantDeclaration32(
      query.resourceGrantDeclaration32,
    )
    if (resourceGrantValidation.status === 'invalid')
      throw new Error('资源到账声明格式无效，请重新填写后分析。')
    const resourceGrantDeclaration32 =
      resourceGrantValidation.status === 'valid' ? resourceGrantValidation.declaration : undefined
    await requireCompiledRuntime()
    const run = runs.get(query.runId)
    if (!run) throw new Error(`Account Decision run is unavailable: ${query.runId}.`)
    const accountId = run.input.warehouse.accountId
    if (!accountId) throw new Error(`Account Decision run has no account: ${query.runId}.`)
    if (
      query.wEngineComparison &&
      (!Number.isSafeInteger(query.wEngineComparison.candidateRank) ||
        query.wEngineComparison.candidateRank < 1 ||
        !query.wEngineComparison.inputFingerprint ||
        !query.wEngineComparison.loadoutFingerprint ||
        (query.wEngineComparison.progressionMode !== undefined &&
          !['account_owned_if_available', 'theoretical_benchmark_only'].includes(
            query.wEngineComparison.progressionMode,
          )))
    )
      throw new Error('音擎比较须绑定当前账户及有效的六盘候选。')
    const eventConditionDeclarationsByAgentId = normalizeReviewedEventConditionDeclarations32(
      query.eventConditionDeclarationsByAgentId,
      [query.agentId],
    )
    const eventConditionDeclarationsIdentity = reviewedEventConditionDeclarationsIdentity32(
      eventConditionDeclarationsByAgentId,
    )
    const scenario = resolveCurrentPlanningScenario32(query.scenarioSelection)
    const resultCacheKey = stableContentHash({
      runId: run.runId,
      inputFingerprint: run.inputFingerprint,
      agentId: query.agentId,
      candidateParametersByRank: query.candidateParametersByRank ?? null,
      wEngineComparison: query.wEngineComparison ?? null,
      scenarioIdentity: scenario.identity,
      eventConditionDeclarationsIdentity,
      resourceGrantDeclaration32: resourceGrantDeclaration32 ?? null,
    })
    const cachedResult = candidateAlternatives.read(run, resultCacheKey)
    if (cachedResult) return cachedResult
    const evaluator = createDevelopmentValueBenchmarkEvaluator()
    const explicit = parseDevelopmentParametersByRank(query.candidateParametersByRank)
    const initialDirectionParameters =
      explicit[1]?.independentDirection || explicit[1]?.warehouseFit ? explicit[1] : undefined
    const baseProjection = projectDevelopmentCandidateAlternatives(
      run.input,
      query.agentId,
      initialDirectionParameters,
      scenario.selection,
      eventConditionDeclarationsByAgentId?.[query.agentId],
      evaluator,
    )
    // The workbench's legacy assertion uses the default scenario, without explicit declarations.
    // Other scenarios keep that assertion's original fresh-solve path and cannot borrow this cache.
    if (
      scenario.identity === resolveCurrentPlanningScenario32().identity &&
      !eventConditionDeclarationsByAgentId?.[query.agentId] &&
      !initialDirectionParameters
    )
      candidateLoadouts.remember(run, query.agentId, baseProjection.candidates)
    const { projection, candidateSearchByRank, effectiveParametersByRank } =
      projectDevelopmentParameterizedCandidates({
        baseProjection,
        explicit,
        initialDirectionParameters,
        generate: (parameters) =>
          projectDevelopmentCandidateAlternatives(
            run.input,
            query.agentId,
            parameters,
            scenario.selection,
            eventConditionDeclarationsByAgentId?.[query.agentId],
            evaluator,
          ),
      })
    const valueBenchmarks = projectDevelopmentValueBenchmarks(
      {
        warehouse: run.input.warehouse,
        agentId: query.agentId,
        baseline: projection.baseline,
        candidates: projection.candidates,
        savedPlans: run.input.drafts,
        candidateParametersByRank: effectiveParametersByRank,
        scenarioSelection: scenario.selection,
        eventConditionDeclaration: eventConditionDeclarationsByAgentId?.[query.agentId],
        resourceGrantDeclaration32,
        stale: false,
      },
      evaluator,
    )
    const engineDiscs = query.wEngineComparison
      ? projection.candidates[query.wEngineComparison.candidateRank - 1]?.loadouts[0]?.discs.map(
          (row) => row.disc,
        )
      : undefined
    if (query.wEngineComparison && !engineDiscs)
      throw new Error('音擎比较候选已不可用，请重新比较。')
    const wEngineComparison = projectDevelopmentWEngineComparison({
      warehouse: run.input.warehouse,
      agentId: query.agentId,
      inputFingerprint: run.snapshot.fingerprint.inputHash,
      discs: engineDiscs ?? [],
      query: {
        ...query,
        candidateParametersByRank: effectiveParametersByRank,
        scenarioSelection: scenario.selection,
        eventConditionDeclarationsByAgentId,
        resourceGrantDeclaration32,
      },
      evaluator,
    })
    const result: Awaited<
      ReturnType<CalculationQueryClient['queryDevelopmentCandidateAlternatives']>
    > = {
      contract: 'soda-development-candidate-alternatives/v1',
      comparisonContract: 'soda-explicit-development-comparison/v1',
      comparisonFingerprint: stableContentHash({
        inputFingerprint: run.snapshot.fingerprint.inputHash,
        agentId: query.agentId,
        parameters: effectiveParametersByRank,
        scenarioIdentity: scenario.identity,
        eventConditionDeclarationsIdentity,
        ...(resourceGrantDeclaration32
          ? {
              resourceGrantDeclaration32: stableContentHash(resourceGrantDeclaration32),
            }
          : {}),
        candidateSearch: projection.candidateSearch,
        candidateSearchByRank,
        comparisons: valueBenchmarks.map((row) => row.candidate.calculationFingerprint),
        ...(wEngineComparison ? { wEngineComparison: wEngineComparison.fingerprint } : {}),
      }),
      candidateParametersByRank: effectiveParametersByRank,
      ...(wEngineComparison ? { wEngineComparison } : {}),
      scenarioSelection: scenario.selection,
      scenarioIdentity: scenario.identity,
      resourceGrantDeclaration32,
      eventConditionDeclarationsByAgentId,
      eventConditionDeclarationsIdentity,
      candidateSearchByRank,
      comparisonOptions: {
        reviewedEvent32: projectReviewedIncrementalEventMetadata32(query.agentId),
        wEngines:
          wEngineComparison?.entries ??
          projectDevelopmentWEngineOptions(run.input.warehouse, query.agentId),
        potentialSupported: supportsPotentialImage(query.agentId),
      },
      runId: run.runId,
      capturedAt: run.capturedAt,
      inputFingerprint: run.snapshot.fingerprint.inputHash,
      accountId,
      agentId: query.agentId,
      sideEffect: 'read_only',
      ...projection,
      valueBenchmarks,
      presentation: projectDevelopmentCandidatePresentation(
        query.agentId,
        projection.buildIntent.recommendations.find((row) => row.agentId === query.agentId)
          ?.constraint ?? undefined,
      ),
      panelPresentation: projectDevelopmentComparisonPanels({
        warehouse: run.input.warehouse,
        drafts: run.input.drafts ?? [],
        agentId: query.agentId,
        baseline: projection.baseline,
        candidates: projection.candidates,
        candidateParametersByRank: effectiveParametersByRank,
      }),
    }
    candidateAlternatives.remember(run, resultCacheKey, result)
    return result
  }
}
