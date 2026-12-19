import { useCallback, useEffect, useMemo, useState } from 'react'
import { useWarehouseBuildPair } from './useWarehouseBuildPair'
import type { SetURLSearchParams } from 'react-router-dom'
import type { TargetTeamWarehouseFitQueryResult } from '../application/calculationQueryContract'
import type { CoreWarehouse } from '../accounts/coreWarehouse'
import {
  preferredTeamPlanBuildDirection,
  teamPlanPlaystylePrompt,
  teamPlanBuildDirectionFailure,
  teamPlanBuildDirections,
} from './teamPlanBuildDirections'

export function useTeamPlanDirectionState({
  params,
  setParams,
  teamAgentIds,
  roster,
  ratedTeamPlayId,
  analysisRunId,
  teamId,
  targetCandidateId,
  targetTeamFit,
  retainedDefaultTargetTeamFit,
  allowComparison,
}: {
  allowComparison?: boolean
  params: URLSearchParams
  setParams: SetURLSearchParams
  teamAgentIds?: readonly string[]
  roster: CoreWarehouse['roster']
  ratedTeamPlayId?: string | null
  analysisRunId?: string | null
  teamId?: string
  targetCandidateId: string | null
  targetTeamFit?: TargetTeamWarehouseFitQueryResult
  retainedDefaultTargetTeamFit?: TargetTeamWarehouseFitQueryResult
}) {
  const buildAgent = params.get('buildAgent')
  const buildDirection = params.get('buildDirection')
  const explicitDevelopmentTeamDirection = useMemo(
    () =>
      buildAgent && buildDirection
        ? { agentId: buildAgent, directionId: buildDirection }
        : undefined,
    [buildAgent, buildDirection],
  )
  const candidateScopeKey = JSON.stringify([analysisRunId, teamId, targetCandidateId])
  const [preferredFallback, setPreferredFallback] = useState<{
    key: string
    reason: 'auto_missing' | 'manual_default'
  } | null>(null)
  const fitForCandidate =
    targetTeamFit?.candidateId === targetCandidateId
      ? targetTeamFit
      : retainedDefaultTargetTeamFit?.candidateId === targetCandidateId
        ? retainedDefaultTargetTeamFit
        : undefined
  const buildDirections = useMemo(
    () =>
      teamAgentIds
        ? teamPlanBuildDirections({
            memberIds: teamAgentIds,
            roster,
            ratedTeamPlayId,
            potentialByAgentId: fitForCandidate?.effectiveEquipmentParameters?.potentialByAgentId,
          })
        : [],
    [
      teamAgentIds,
      roster,
      ratedTeamPlayId,
      fitForCandidate?.effectiveEquipmentParameters?.potentialByAgentId,
    ],
  )
  const preferredDirection = useMemo(
    () => preferredTeamPlanBuildDirection(buildDirections),
    [buildDirections],
  )
  const autoAppliedDirection = useMemo(
    () =>
      !explicitDevelopmentTeamDirection &&
      preferredDirection &&
      preferredFallback?.key !== candidateScopeKey
        ? { agentId: preferredDirection.agentId, directionId: preferredDirection.directionId }
        : undefined,
    [
      explicitDevelopmentTeamDirection,
      preferredDirection,
      preferredFallback?.key,
      candidateScopeKey,
    ],
  )
  const eligible = teamPlanPlaystylePrompt(buildDirections, roster)
  const automatic =
    !explicitDevelopmentTeamDirection && preferredFallback?.key !== candidateScopeKey
  const { pair, pending: comparingBuilds } = useWarehouseBuildPair(
    analysisRunId,
    fitForCandidate?.developmentTeamDirection ? retainedDefaultTargetTeamFit : fitForCandidate,
    eligible?.direction,
    Boolean(
      allowComparison &&
      (automatic ||
        (explicitDevelopmentTeamDirection &&
          explicitDevelopmentTeamDirection.directionId === eligible?.direction.directionId)) &&
      !preferredDirection &&
      !fitForCandidate?.developmentTeamDirection,
    ),
  )
  const developmentTeamDirection =
    explicitDevelopmentTeamDirection ??
    autoAppliedDirection ??
    (automatic && pair?.winner === 'pen' ? pair.alternative.developmentTeamDirection : undefined)
  const resolvedFit =
    pair &&
    !fitForCandidate?.developmentTeamDirection &&
    developmentTeamDirection?.agentId === pair.alternative.developmentTeamDirection?.agentId &&
    developmentTeamDirection?.directionId === pair.alternative.developmentTeamDirection?.directionId
      ? pair.alternative
      : fitForCandidate
  const fitDirection = resolvedFit?.developmentTeamDirection
  const selectedFit =
    fitDirection?.agentId === developmentTeamDirection?.agentId &&
    fitDirection?.directionId === developmentTeamDirection?.directionId
      ? resolvedFit
      : undefined
  const directionFailure = selectedFit ? teamPlanBuildDirectionFailure(selectedFit) : null
  const currentTargetTeamFit = directionFailure ? undefined : selectedFit

  useEffect(() => {
    if (!autoAppliedDirection || !directionFailure) return
    queueMicrotask(() => {
      setPreferredFallback({ key: candidateScopeKey, reason: 'auto_missing' })
    })
  }, [autoAppliedDirection, directionFailure, candidateScopeKey])

  const [lastValidFit, setLastValidFit] = useState<{
    scopeKey: string
    fit: TargetTeamWarehouseFitQueryResult
  } | null>(null)
  if (
    currentTargetTeamFit &&
    (lastValidFit?.scopeKey !== candidateScopeKey || lastValidFit.fit !== currentTargetTeamFit)
  ) {
    setLastValidFit({ scopeKey: candidateScopeKey, fit: currentTargetTeamFit })
  }
  const retainedValidFit =
    lastValidFit?.scopeKey === candidateScopeKey
      ? lastValidFit.fit
      : retainedDefaultTargetTeamFit?.candidateId === targetCandidateId
        ? retainedDefaultTargetTeamFit
        : undefined
  const manualDirectionFailure = !autoAppliedDirection ? directionFailure : null
  // Keep the previously rendered valid loadout mounted even when a manually selected
  // Special Playstyle lacks 6 qualifying discs, surfacing the reason inline instead of
  // wiping out the workspace.
  const displayTargetTeamFit = currentTargetTeamFit ?? retainedValidFit
  const switchingDirection = Boolean(
    !currentTargetTeamFit && !manualDirectionFailure && displayTargetTeamFit,
  )

  const selectBuildDirection = useCallback(
    (direction: { agentId: string; directionId: string } | undefined) => {
      const next = new URLSearchParams(params)
      if (direction) {
        setPreferredFallback(null)
        next.set('buildAgent', direction.agentId)
        next.set('buildDirection', direction.directionId)
      } else {
        setPreferredFallback({ key: candidateScopeKey, reason: 'manual_default' })
        next.delete('buildAgent')
        next.delete('buildDirection')
      }
      setParams(next, { replace: true })
    },
    [candidateScopeKey, params, setParams],
  )

  return {
    buildDirections,
    pair,
    playstylePrompt:
      eligible &&
      developmentTeamDirection?.agentId === eligible.direction.agentId &&
      developmentTeamDirection.directionId === eligible.direction.directionId
        ? null
        : eligible,
    missingBuild:
      pair && currentTargetTeamFit === pair.base
        ? teamPlanBuildDirectionFailure(pair.alternative)
        : null,
    comparingBuilds,
    developmentTeamDirection,
    fitForCandidate: resolvedFit,
    directionFailure: manualDirectionFailure,
    currentTargetTeamFit,
    displayTargetTeamFit,
    switchingDirection,
    autoFallbackActive:
      !developmentTeamDirection &&
      preferredFallback?.key === candidateScopeKey &&
      preferredFallback.reason === 'auto_missing',
    selectBuildDirection,
  }
}
