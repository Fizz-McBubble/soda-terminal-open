import { useContext, useEffect, useMemo, useState } from 'react'
import { CalculationQueryClientContext } from '../application/accountDecisionWorldHooks'
import {
  calculationQueryContractVersion,
  type TargetTeamWarehouseFitQueryResult as Fit,
} from '../application/calculationQueryContract'
import { targetTeamEquipmentParametersFingerprint } from '../application/publicTargetTeamEquipmentFingerprint'
import { compareValueBenchmarkSides } from '../calculation/valueBenchmarkComparison'
import { standardReferenceContinuation32 } from './standardReferenceContinuation32'
import { resolveTeamFitDeployment } from './teamPlanFitActions'
import {
  teamPlanDiscChanges,
  teamPlanBuildDirectionFailure,
  type teamPlanBuildDirections,
} from './teamPlanBuildDirections'

type Option = { agentId: string; directionId: string }
type Comparison = { winner: 'base' | 'candidate' | 'tie' | 'unknown'; difference: number | null }

/** Compare the same three agents and actual discs. Never compare two profile-specific scores. */
export function compareDiscBuilds(base: Fit, alternative: Fit): Comparison {
  const unknown = { winner: 'unknown', difference: null } as const
  if (
    base.status !== 'ready' ||
    alternative.status !== 'ready' ||
    !base.scenarioIdentity ||
    base.warehousePlan.loadouts.some((x) => x.degraded) ||
    alternative.warehousePlan.loadouts.some((x) => x.degraded) ||
    !teamPlanDiscChanges(base, alternative, true) ||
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
    labels: { baseline: 'base', candidate: 'alternative' },
    changedDimensions: ['disc_loadout'],
    independentCounterfactual: true,
  })
  if (comparison.comparable && comparison.candidateDisposition !== 'unresolved') {
    return {
      winner:
        comparison.verdict === 'candidate_better'
          ? 'candidate'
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
      (before.attackDeficit !== after.attackDeficit ||
        before.hpDeficit !== after.hpDeficit ||
        // Never use raw rolls to overrule a change of buff capacity or compare two sharp windows.
        before.priorityStat !== after.priorityStat ||
        before.priorityStat === 'sharp' ||
        (before.priorityStat !== 'source' &&
          before[before.priorityStat ?? 'anomalyProficiency'] !==
            after[before.priorityStat ?? 'anomalyProficiency']))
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
  return { winner: difference > 0 ? 'candidate' : difference < 0 ? 'base' : 'tie', difference }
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

type Direction = ReturnType<typeof teamPlanBuildDirections>[number]
type Trial = { option: Direction; fit: Fit; failure: string | null; comparison: Comparison }
type Batch = {
  base: Fit
  client: unknown
  run: string
  key: string
  results: Array<Omit<Trial, 'option'> & { option: Option }>
}

// A retained analysis keeps its base fit by identity. Reopening the team
// should not resubmit successful trials. Never cache a failed request or a
// partial batch, nor share trials across clients, accounts or analysis runs.
const completedTrials = new WeakMap<Fit, Batch>()

export function automaticBuildChoice(
  trials: Trial[],
  best: Trial | undefined,
  preferred: Direction | undefined,
) {
  if (best?.comparison.winner === 'candidate') return best.option
  const standard = trials.find((x) => x.option === preferred)
  if (standard?.failure || standard?.comparison.winner === 'base') return undefined
  return preferred
}

// A winner must beat the normal build and cannot lose to another eligible build.
// A mixed gain across teammates is not a team upgrade. Stable ties keep source order.
export function pickWarehouseBuild(trials: Trial[]) {
  const contenders = trials.filter((x) => !x.failure && x.comparison.winner === 'candidate')
  const best = contenders.find((x) =>
    contenders.every((y) => {
      if (x === y) return true
      const c = compareDiscBuilds(y.fit, x.fit)
      return c.winner === 'candidate' || c.winner === 'tie'
    }),
  )
  if (best) return best
  if (contenders.length) return undefined
  const comparable = trials.filter((x) => !x.failure)
  return comparable.length &&
    comparable.every((x) => x.comparison.winner === 'base' || x.comparison.winner === 'tie')
    ? comparable[0]
    : undefined
}

/** Compare only the open team's applicable guides, one worker request at a time.
 * The batch is bound to the exact base object, run, and eligible directions.
 * A manual selection can reuse a result but never gets replaced by a later one. */
export function useWarehouseBuilds(
  run: string | null | undefined,
  base: Fit | undefined,
  options: Direction[],
  enabled: boolean,
) {
  const client = useContext(CalculationQueryClientContext)
  const [batch, setBatch] = useState<Batch>()
  const key = JSON.stringify(
    options.filter((x) => x.canTrial).map(({ agentId, directionId }) => ({ agentId, directionId })),
  )
  const cached = base && enabled ? completedTrials.get(base) : undefined
  const retained = cached?.client === client ? cached : undefined
  const completed =
    enabled &&
    batch &&
    batch.base === base &&
    batch.run === run &&
    batch.key === key &&
    batch.client === client
      ? batch
      : retained && retained.run === run && retained.key === key
        ? retained
        : undefined
  const pending = Boolean(
    enabled &&
    !completed &&
    key !== '[]' &&
    client &&
    run &&
    base?.status === 'ready' &&
    !base.savedPlanReplay &&
    !base.developmentTeamDirection &&
    !base.declaredEventBenchmark32,
  )
  useEffect(() => {
    if (!pending || !client || !base || !run) return
    const controller = new AbortController()
    const signal = controller.signal
    const directions: Option[] = JSON.parse(key)
    void Promise.resolve().then(async () => {
      const results: Batch['results'] = []
      for (const direction of directions) {
        if (signal.aborted) return
        try {
          const fit = await client.calculateTargetTeamWarehouseFit(
            pairedFitRequest(run, base, direction),
            { signal },
          )
          if (signal.aborted) return
          if (
            fit.candidateId !== base.candidateId ||
            fit.developmentTeamDirection?.agentId !== direction.agentId ||
            fit.developmentTeamDirection.directionId !== direction.directionId ||
            fit.scenarioIdentity !== base.scenarioIdentity ||
            !base.accountBoundBenchmark.sourceInputFingerprint ||
            fit.accountBoundBenchmark.sourceInputFingerprint !==
              base.accountBoundBenchmark.sourceInputFingerprint ||
            fit.savedPlanReplay
          )
            continue
          results.push({
            option: direction,
            fit: resolveTeamFitDeployment(fit, base, true),
            failure: teamPlanBuildDirectionFailure(fit),
            comparison: compareDiscBuilds(base, fit),
          })
        } catch {
          // One unavailable guide must not invalidate other results or block a manual retry.
          if (signal.aborted) return
        }
      }
      if (!signal.aborted) {
        const next = { base, run, key, results, client }
        if (results.length === directions.length) completedTrials.set(base, next)
        setBatch(next)
      }
    })
    return () => controller.abort()
  }, [client, base, run, key, pending])
  const trials = useMemo(
    () =>
      completed?.results.flatMap((row) => {
        const option = options.find(
          (x) => x.agentId === row.option.agentId && x.directionId === row.option.directionId,
        )
        return option ? [{ ...row, option }] : []
      }) ?? [],
    [completed, options],
  )
  const best = useMemo(() => pickWarehouseBuild(trials), [trials])
  return { trials, best, pending }
}
