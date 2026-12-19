import { useContext, useEffect, useState } from 'react'
import { CalculationQueryClientContext } from '../application/accountDecisionWorldHooks'
import {
  calculationQueryContractVersion,
  type TargetTeamWarehouseFitQueryResult as Fit,
} from '../application/calculationQueryContract'
import { targetTeamEquipmentParametersFingerprint } from '../application/publicTargetTeamEquipmentFingerprint'
import { compareValueBenchmarkSides } from '../calculation/valueBenchmarkComparison'
import { standardReferenceContinuation32 } from './standardReferenceContinuation32'
import { teamPlanDiscChanges } from './teamPlanBuildDirections'

type Option = { agentId: string; directionId: string }
type Result = {
  base: Fit
  run: string
  alternative: Fit
  winner: 'base' | 'pen' | 'tie' | 'unknown'
  difference: number | null
}

/** Compare the same three agents and actual discs. Never compare two profile-specific scores. */
export function compareDiscBuilds(
  base: Fit,
  alternative: Fit,
): Pick<Result, 'winner' | 'difference'> {
  const unknown = { winner: 'unknown', difference: null } as const
  if (
    base.status !== 'ready' ||
    alternative.status !== 'ready' ||
    !base.scenarioIdentity ||
    base.warehousePlan.loadouts.some((x) => x.degraded) ||
    alternative.warehousePlan.loadouts.some((x) => x.degraded) ||
    !teamPlanDiscChanges(base, alternative) ||
    !base.accountBoundBenchmark.sourceInputFingerprint ||
    base.accountBoundBenchmark.sourceInputFingerprint !==
      alternative.accountBoundBenchmark.sourceInputFingerprint
  )
    return unknown
  const a = base.effectiveEquipmentParameters
  const b = alternative.effectiveEquipmentParameters
  if (
    Boolean(a) !== Boolean(b) ||
    a?.source !== b?.source ||
    (a &&
      b &&
      targetTeamEquipmentParametersFingerprint(a) !== targetTeamEquipmentParametersFingerprint(b))
  )
    return unknown
  const left = base.valueBenchmark.candidate
  const right = alternative.valueBenchmark.candidate
  const locked = [
    'game_version',
    'subject',
    'scenario',
    'event_set',
    'duration',
    'formula',
    'runtime',
    'potential',
    'w_engine',
    'bangboo',
  ] as const
  if (locked.some((key) => !left.dimensions[key] || left.dimensions[key] !== right.dimensions[key]))
    return unknown
  const comparison = compareValueBenchmarkSides({
    baseline: left,
    candidate: right,
    labels: { baseline: 'base', candidate: 'penetration' },
    changedDimensions: ['disc_loadout'],
    independentCounterfactual: true,
  })
  if (comparison.comparable && comparison.candidateDisposition !== 'unresolved') {
    return {
      winner:
        comparison.verdict === 'candidate_better'
          ? 'pen'
          : comparison.verdict === 'baseline_better'
            ? 'base'
            : 'tie',
      difference: null,
    }
  }
  // Without a complete damage comparison, use dominance in effective rolls only.
  // A trade-off between teammates, or a missed panel threshold, stays manual.
  if (comparison.comparable || left.state !== 'unsupported' || right.state !== 'unsupported')
    return unknown
  const changes: number[] = []
  for (const prior of base.warehousePlan.loadouts) {
    const next = alternative.warehousePlan.loadouts.find((x) => x.agentId === prior.agentId)
    if (!next || Boolean(prior.panelObjective) !== Boolean(next.panelObjective)) return unknown
    const before = prior.panelObjective,
      after = next.panelObjective
    if (
      before &&
      after &&
      (before.attackDeficit !== after.attackDeficit || before.hpDeficit !== after.hpDeficit)
    )
      return unknown
    const count = (loadout: typeof prior) =>
      loadout.discs.reduce((sum, x) => sum + x.effectiveRolls, 0)
    const delta = count(next) - count(prior)
    if (!Number.isFinite(delta)) return unknown
    changes.push(delta)
  }
  const difference = changes.reduce((a, b) => a + b, 0)
  if (changes.some((x) => x > 0) && changes.some((x) => x < 0)) return unknown
  return { winner: difference > 0 ? 'pen' : difference < 0 ? 'base' : 'tie', difference }
}

// Passing defaults as an explicit request would turn a suggested loadout into
// a player confirmation. Let the same candidate resolve its defaults on both sides.
export function pairedFitRequest(run: string, base: Fit, direction: Option) {
  return {
    contractVersion: calculationQueryContractVersion,
    kind: 'target_team_warehouse_fit' as const,
    runId: run,
    candidateId: base.candidateId,
    equipmentParameters:
      base.effectiveEquipmentParameters?.source === 'player_confirmed'
        ? base.effectiveEquipmentParameters
        : undefined,
    scenarioSelection: base.scenarioSelection,
    eventConditionDeclarationsByAgentId: base.eventConditionDeclarationsByAgentId,
    standardReference32: standardReferenceContinuation32(base, base.candidateId),
    developmentTeamDirection: direction,
  }
}

/** Only the open, eligible team gets a second solve. Reuse the pair on manual switches. */
export function useWarehouseBuildPair(
  run: string | null | undefined,
  base: Fit | undefined,
  option: Option | undefined,
  enabled: boolean,
) {
  const client = useContext(CalculationQueryClientContext)
  const [attempt, setAttempt] = useState<{
    base: Fit
    run: string
    direction: string
    result?: Result
  }>()
  const agentId = option?.agentId,
    directionId = option?.directionId
  const completed =
    attempt && attempt.base === base && attempt.run === run && attempt.direction === directionId
      ? attempt
      : undefined
  const pending = Boolean(
    client &&
    enabled &&
    !completed &&
    base?.status === 'ready' &&
    run &&
    agentId &&
    directionId &&
    !base.savedPlanReplay &&
    !base.developmentTeamDirection &&
    !base.declaredEventBenchmark32,
  )
  useEffect(() => {
    if (!client || !pending || !base || !run || !agentId || !directionId) return
    const controller = new AbortController()
    queueMicrotask(() => {
      if (controller.signal.aborted) return
      void client
        .calculateTargetTeamWarehouseFit(pairedFitRequest(run, base, { agentId, directionId }), {
          signal: controller.signal,
        })
        .then((alternative) => {
          if (controller.signal.aborted) return
          if (
            alternative.candidateId !== base.candidateId ||
            alternative.developmentTeamDirection?.agentId !== agentId ||
            alternative.developmentTeamDirection.directionId !== directionId
          ) {
            setAttempt({ base, run, direction: directionId })
            return
          }
          const match = compareDiscBuilds(base, alternative)
          setAttempt({
            base,
            run,
            direction: directionId,
            result: { run, base, alternative, ...match },
          })
        })
        .catch(() => {
          if (!controller.signal.aborted) setAttempt({ base, run, direction: directionId })
        })
    })
    return () => {
      controller.abort()
    }
  }, [run, base, agentId, directionId, pending, client])
  return { pair: completed?.result, pending }
}
