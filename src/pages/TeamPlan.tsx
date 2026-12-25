import { TeamPreview } from '../features/scheduledTraining/TeamPreview'
import { equipmentForDirection } from './teamDiscPreferences'
import { useSecondarySurfaceCopy } from './secondarySurfaceCopy'
import { createTeamPlanFitActions, resolveTeamFitDeployment } from './teamPlanFitActions'
import { TeamPlanRecoveryView } from './TeamPlanRecoveryView'
import { setCurrentTeamAnalysisSession } from './teamAnalysisSession'
import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { TeamPlanBuildSelector } from './TeamPlanHeader'
import { teamPlanDiscChanges } from './teamPlanBuildDirections'
import { hasAgentDiscPreference, hasAnyDiscPreference } from './teamDiscPreferences'
import { useTeamPlanDirectionState } from './useTeamPlanDirectionState'
import { useI18n } from '../i18n'
import { InvalidPlan } from './InvalidPlan'
import type { TargetTeamWarehouseFitQueryResult } from '../application/calculationQueryContract'
import {
  CalculationQueryClientContext,
  useTargetTeamWarehouseFitCalculation,
} from '../application/accountDecisionWorldHooks'
import { PlanningProfileContext } from './planningProfile'
import { currentTeamAnalysisSession } from './teamAnalysisSession'
import { PlanEditor } from './PlanEditor'
import { useTeamRoutePresentation } from './useTeamRoutePresentation'
import { useTeamAlternativeSelection } from './useTeamAlternativeSelection'
import { useTeamTargetFitRecovery } from './useTeamTargetFitRecovery'
import { calculationQueryContractVersion } from '../application/calculationQueryContract'
import { useTeamRematch } from './useTeamRematch'
import { usePageOperationScope } from '../components/usePageOperationScope'
import { beginUsageOperation } from '../usageStatistics/client'
import { planningScenarioSelection32 } from '../application/publicPlanningScenarioContract'
import type { TeamPlanProps } from './teamPlanProps'
import { orderTeamMembersForDisplay } from '../application/teamMemberDisplayOrder'
import { localizedRosterTitle } from './teamLoadoutI18n'
import { localizedTeamRatingLabel } from './teamRatingPresentation'
import { standardReferenceContinuation32 } from './standardReferenceContinuation32'
import { playerErrorMessage } from '../application/playerErrorMessage'

export function TeamPlan({
  warehouse,
  decision,
  analysisRunId,
  targetTeamFits,
  readOnly = false,
}: TeamPlanProps) {
  const { locale } = useI18n()
  const copy = useSecondarySurfaceCopy()
  const { teamKey = '' } = useParams()
  const navigate = useNavigate()
  const resolveProfile = useContext(PlanningProfileContext)
  const calculationClient = useContext(CalculationQueryClientContext)
  const explicitFitPending = useRef(false)
  const [params, setParams] = useSearchParams()
  const calculateFit = useTargetTeamWarehouseFitCalculation()
  const { retainedSession, route, routeStatus } = useTeamRoutePresentation({
    analysisRunId,
    warehouse,
    decision,
    teamKey,
    calculationClient,
  })
  const team = route?.team ?? null
  const sessionMatchesRun =
    retainedSession?.analysisRunId === analysisRunId &&
    retainedSession?.decisionSnapshot.fingerprint.inputHash === decision?.fingerprint.inputHash
  const retainedDefaultTargetTeamFit = team
    ? ((sessionMatchesRun ? retainedSession?.targetTeamFits?.[team.id] : undefined) ??
      targetTeamFits?.[team.id])
    : undefined
  const [targetFitState, setTargetFitState] = useState({
    runId: analysisRunId,
    fit: retainedDefaultTargetTeamFit,
  })
  const targetTeamFit = targetFitState.runId === analysisRunId ? targetFitState.fit : undefined
  const targetCandidateId = route?.targetCandidateId ?? null
  const {
    buildDirections,
    trials,
    best,
    comparingBuilds,
    developmentTeamDirection,
    automaticDirectionActive,
    fitForCandidate,
    directionFailure,
    currentTargetTeamFit,
    displayTargetTeamFit,
    switchingDirection,
    autoFallbackActive,
    selectBuildDirection,
  } = useTeamPlanDirectionState({
    params,
    setParams,
    teamAgentIds: team?.agentIds,
    roster: warehouse.roster,
    ratedTeamPlayId: route?.ratedTeamPlayId,
    analysisRunId,
    teamId: team?.id,
    targetCandidateId,
    targetTeamFit,
    retainedDefaultTargetTeamFit,
    allowComparison: !readOnly && sessionMatchesRun,
  })
  const calculateTargetTeamWarehouseFit = useCallback<typeof calculateFit>(
    (run, candidate, equipment, scenario, declarations, event, standard, saved, signal) =>
      calculateFit(
        run,
        candidate,
        equipment,
        scenario,
        declarations,
        event,
        standard,
        saved,
        signal,
        developmentTeamDirection &&
          equipment?.discFit &&
          (hasAgentDiscPreference(equipment.discFit, developmentTeamDirection.agentId) ||
            (automaticDirectionActive && hasAnyDiscPreference(equipment.discFit)))
          ? undefined
          : developmentTeamDirection,
      ),
    [calculateFit, developmentTeamDirection, automaticDirectionActive],
  )
  const retainedTargetTeamFit = !developmentTeamDirection ? retainedDefaultTargetTeamFit : undefined
  const setTargetTeamFit = (result: TargetTeamWarehouseFitQueryResult, keepDeployment = true) => {
    const previous =
      targetFitState.runId === analysisRunId &&
      targetFitState.fit?.candidateId === result.candidateId
        ? targetFitState.fit
        : retainedTargetTeamFit
    const fit = resolveTeamFitDeployment(result, previous, keepDeployment)
    if (
      team &&
      !fit.developmentTeamDirection &&
      currentTeamAnalysisSession &&
      currentTeamAnalysisSession?.result.analysisRunId === analysisRunId &&
      currentTeamAnalysisSession.result.decisionSnapshot.fingerprint.inputHash ===
        decision?.fingerprint.inputHash
    ) {
      setCurrentTeamAnalysisSession({
        ...currentTeamAnalysisSession,
        result: {
          ...currentTeamAnalysisSession.result,
          targetTeamFits: {
            ...currentTeamAnalysisSession.result.targetTeamFits,
            [team.id]: fit,
          },
        },
      })
    }
    setTargetFitState({ runId: analysisRunId, fit })
  }
  const [fitStatus, setFitStatus] = useState<'idle' | 'running' | 'error'>('idle')
  const [fitFailure, setFitFailure] = useState<string | null>(null)
  const [recoveryAttempt, setRecoveryAttempt] = useState(0)
  const [switchingAlternativeId, setSwitchingAlternativeId] = useState<string | null>(null)
  const [alternativeError, setAlternativeError] = useState<string | null>(null)
  const [equipmentParametersRequireRefresh, setEquipmentParametersRequireRefresh] = useState(false)
  const targetFitRequestGeneration = useRef(0)
  const alternativeAbortRef = useRef<AbortController | null>(null)
  const activeTargetFitRouteIdentity = useRef('')
  const teamRatingLabel = localizedTeamRatingLabel(route?.teamRatingLabel ?? '')
  const targetFitRouteIdentity = JSON.stringify([
    analysisRunId,
    team?.id,
    targetCandidateId,
    developmentTeamDirection?.agentId ?? null,
    developmentTeamDirection?.directionId ?? null,
  ])
  const capturePageScope = usePageOperationScope(
    JSON.stringify([
      warehouse.accountId,
      teamKey,
      analysisRunId,
      decision?.fingerprint.inputHash,
      readOnly,
      developmentTeamDirection?.agentId ?? null,
      developmentTeamDirection?.directionId ?? null,
    ]),
  )
  const automaticBangboo = route?.automaticBangboo ?? null
  const playerConfirmableBangbooOptions = route?.playerConfirmableBangbooOptions ?? []
  const scenarioSelection =
    currentTargetTeamFit?.scenarioSelection ?? planningScenarioSelection32('normalized-comparison')
  const { rematching, rematchTeam } = useTeamRematch({
    teamKey,
    warehouse,
    decision,
    analysisRunId,
    team,
    currentTargetTeamFit,
    setTargetFitState,
    setAlternativeError,
    readOnly,
  })
  const workspaceReadOnly = readOnly || rematching || Boolean(switchingAlternativeId)
  const confirmedEquipment =
    fitForCandidate?.effectiveEquipmentParameters?.source === 'player_confirmed'
      ? fitForCandidate.effectiveEquipmentParameters
      : undefined
  const recoveryEquipment = useMemo(
    () => equipmentForDirection(confirmedEquipment, developmentTeamDirection?.agentId),
    [confirmedEquipment, developmentTeamDirection?.agentId],
  )
  const needsBangbooChoice =
    Boolean(targetCandidateId) &&
    playerConfirmableBangbooOptions.length > 0 &&
    !automaticBangboo &&
    !confirmedEquipment?.bangbooId
  const bangbooUnavailable =
    !route?.discOnlyCandidate &&
    !team?.bangbooId &&
    !automaticBangboo &&
    playerConfirmableBangbooOptions.length === 0
  const canRecoverTargetFit =
    Boolean(team && analysisRunId && targetCandidateId) &&
    !currentTargetTeamFit &&
    !comparingBuilds &&
    !directionFailure &&
    !readOnly &&
    !needsBangbooChoice &&
    !bangbooUnavailable
  const recoveryTeamId = team?.id ?? null
  const recoveryInputHash = decision?.fingerprint.inputHash ?? null
  const recoveryAccountId = warehouse.accountId
  useEffect(() => {
    // TeamPlan remains mounted when a same-core route changes. Invalidate both a
    // failed target and an in-flight old target so neither can block or write the
    // newly selected exact candidate.
    alternativeAbortRef.current?.abort()
    alternativeAbortRef.current = null
    targetFitRequestGeneration.current += 1
    activeTargetFitRouteIdentity.current = targetFitRouteIdentity
    queueMicrotask(() => {
      if (activeTargetFitRouteIdentity.current !== targetFitRouteIdentity) return
      setFitStatus('idle')
      setFitFailure(null)
      setEquipmentParametersRequireRefresh(false)
      setSwitchingAlternativeId(null)
      setAlternativeError(null)
    })
  }, [targetFitRouteIdentity])
  useEffect(
    () => () => {
      alternativeAbortRef.current?.abort()
      alternativeAbortRef.current = null
      targetFitRequestGeneration.current += 1
    },
    [],
  )
  useTeamTargetFitRecovery({
    analysisRunId,
    calculateTargetTeamWarehouseFit,
    canRecoverTargetFit,
    recoveryAccountId,
    recoveryAttempt,
    recoveryInputHash,
    recoveryTeamId: developmentTeamDirection ? null : recoveryTeamId,
    targetCandidateId,
    fitForCandidate,
    confirmedEquipment: recoveryEquipment,
    targetFitRequestGenerationRef: targetFitRequestGeneration,
    setTargetFitState,
    setFitStatus,
    setFitFailure,
  })
  const selectAlternative = useTeamAlternativeSelection({
    accountId: warehouse.accountId,
    decision,
    analysisRunId,
    calculationClient,
    readOnly,
    switchingAlternativeId,
    targetFitRequestGeneration,
    alternativeAbortRef,
    capturePageScope,
    setSwitchingAlternativeId,
    setAlternativeError,
    calculateTargetTeamWarehouseFit: (
      runId,
      candidateId,
      equipmentParameters,
      _scenarioSelection,
      _eventConditionDeclarationsByAgentId,
      _declaredEventComparison32,
      _standardReference32,
      _savedPlanReplay,
      signal,
    ) =>
      calculateTargetTeamWarehouseFit(
        runId,
        candidateId,
        equipmentParameters,
        scenarioSelection,
        undefined,
        undefined,
        undefined,
        undefined,
        signal,
      ),
    navigate,
  })
  const cancelAlternativeSwitch = () => {
    alternativeAbortRef.current?.abort()
    alternativeAbortRef.current = null
    targetFitRequestGeneration.current += 1
    setSwitchingAlternativeId(null)
    setAlternativeError(null)
  }
  if (!team)
    return routeStatus === 'loading' ? (
      <section className="panel result-empty" role="status" data-route-content-loading>
        <h1>{copy('正在读取队伍详情')}</h1>
      </section>
    ) : routeStatus === 'error' ? (
      <section className="panel result-empty" role="alert">
        <h1>{copy('队伍详情暂不可用')}</h1>
        <p>{copy('请返回当前队伍建议后重试；账户资产没有改变。')}</p>
        <button
          className="button button--secondary"
          type="button"
          onClick={() => navigate('/loadouts/team')}
        >
          {copy('返回当前队伍建议')}
        </button>
      </section>
    ) : (
      <InvalidPlan back="/loadouts/team" label={copy('队伍')} />
    )
  const buildSelectionControl = (
    <TeamPlanBuildSelector
      buildDirections={buildDirections}
      selection={developmentTeamDirection}
      comparingBuilds={comparingBuilds}
      trials={trials}
      best={switchingDirection ? undefined : best}
      discChanges={
        sessionMatchesRun && developmentTeamDirection && !switchingDirection
          ? teamPlanDiscChanges(retainedDefaultTargetTeamFit, currentTargetTeamFit)
          : null
      }
      disabled={workspaceReadOnly || fitStatus === 'running'}
      onSelect={(direction) => {
        if (explicitFitPending.current) return
        selectBuildDirection(direction)
      }}
    />
  )
  const confirmPlayerBangbooAndCalculate = async (selection: {
    bangbooId: string
    bangbooStars: 1 | 2 | 3 | 4 | 5
  }) => {
    if (
      !analysisRunId ||
      !targetCandidateId ||
      !calculationClient ||
      readOnly ||
      explicitFitPending.current
    )
      return
    explicitFitPending.current = true
    const finishUsage = beginUsageOperation('team_loadout')
    const isCurrentPage = capturePageScope()
    const requestGeneration = ++targetFitRequestGeneration.current
    setFitStatus('running')
    setFitFailure(null)
    try {
      const fit = await calculationClient.calculateTargetTeamWarehouseFit({
        contractVersion: calculationQueryContractVersion,
        kind: 'target_team_warehouse_fit',
        runId: analysisRunId,
        candidateId: targetCandidateId,
        scenarioSelection,
        eventConditionDeclarationsByAgentId:
          currentTargetTeamFit?.eventConditionDeclarationsByAgentId,
        playerBangbooSelection: { teamKey, ...selection },
        developmentTeamDirection,
        standardReference32: standardReferenceContinuation32(
          currentTargetTeamFit,
          targetCandidateId,
          {
            refreshMetadata: true,
          },
        ),
      })
      if (!isCurrentPage() || requestGeneration !== targetFitRequestGeneration.current) {
        finishUsage('cancelled')
        return
      }
      finishUsage(fit.status === 'ready' ? 'success' : 'incomplete')
      setTargetTeamFit(fit)
      setFitStatus('idle')
    } catch (error) {
      if (!isCurrentPage() || requestGeneration !== targetFitRequestGeneration.current) {
        finishUsage('cancelled')
        return
      }
      finishUsage('failure')
      setFitFailure(playerErrorMessage(error, '配装生成失败，请重试。'))
      setFitStatus('error')
    } finally {
      explicitFitPending.current = false
    }
  }
  const resolvedTeam =
    displayTargetTeamFit?.buildIntent.exactTeam.bangbooId === undefined
      ? team
      : { ...team, bangbooId: displayTargetTeamFit.buildIntent.exactTeam.bangbooId }
  if (!displayTargetTeamFit) {
    const displayOrder = orderTeamMembersForDisplay(
      team.agentIds,
      (id) => id,
      team.execution?.deploymentOrder,
      route?.ratedTeamPlayId,
    )
    return (
      <TeamPlanRecoveryView
        title={localizedRosterTitle(team.title, displayOrder)}
        teamRatingLabel={teamRatingLabel}
        usingRemainingBox={Boolean(
          currentTeamAnalysisSession?.result.reservations &&
          currentTeamAnalysisSession.result.analysisRunId === analysisRunId,
        )}
        buildSelectionControl={buildSelectionControl}
        onBack={() => navigate('/loadouts/team')}
        recoveryProps={{
          readOnly,
          fitStatus: directionFailure ? 'error' : fitStatus,
          fitFailure: directionFailure ?? fitFailure,
          canRecoverTargetFit: canRecoverTargetFit || Boolean(directionFailure),
          targetCandidateId,
          bangbooUnavailable,
          needsBangbooChoice,
          memberIds: team.agentIds,
          options: playerConfirmableBangbooOptions,
          onConfirm: (selection) => void confirmPlayerBangbooAndCalculate(selection),
          onResetDirection: developmentTeamDirection
            ? () => selectBuildDirection(undefined)
            : undefined,
          onRetry: () => {
            if (directionFailure) setTargetFitState({ runId: analysisRunId, fit: undefined })
            setFitStatus('idle')
            setRecoveryAttempt((current) => current + 1)
          },
        }}
      />
    )
  }
  const activeFit = displayTargetTeamFit
  const fitActions = createTeamPlanFitActions(() => ({
    analysisRunId,
    targetCandidateId,
    calculationClient,
    currentTargetTeamFit: activeFit,
    readOnly: readOnly || switchingDirection,
    explicitFitPending,
    targetFitRequestGeneration,
    capturePageScope,
    scenarioSelection,
    calculateTargetTeamWarehouseFit,
    setFitStatus,
    setEquipmentParametersRequireRefresh,
    setTargetTeamFit: (fit, keep) => {
      if (
        developmentTeamDirection &&
        !fit.developmentTeamDirection &&
        hasAgentDiscPreference(
          fit.effectiveEquipmentParameters?.discFit,
          developmentTeamDirection.agentId,
        )
      )
        selectBuildDirection(undefined)
      setTargetTeamFit(fit, keep)
    },
    setAlternativeError,
  }))
  const autoFallbackNotice = autoFallbackActive
    ? locale === 'en'
      ? 'No 6 discs match the team-specific set; using recommended loadout.'
      : '仓库暂无特化套装的 6 张盘，已自动切回通用推荐配装。'
    : undefined
  return (
    <PlanEditor
      key={`${warehouse.accountId}:team:${team.id}`}
      warehouse={warehouse}
      kind="team"
      team={resolvedTeam}
      buildSelectionControl={
        <>
          {buildSelectionControl}
          {!workspaceReadOnly &&
            sessionMatchesRun &&
            targetCandidateId === activeFit.candidateId && (
              <TeamPreview
                warehouse={warehouse}
                fit={activeFit}
                disabled={
                  switchingDirection || fitStatus === 'running' || equipmentParametersRequireRefresh
                }
                confirm={fitActions.confirmEquipmentParameters}
              />
            )}
        </>
      }
      teamRatingLabel={teamRatingLabel}
      ratedTeamPlayId={
        route?.targetCandidateId === activeFit?.candidateId ? route?.ratedTeamPlayId : undefined
      }
      profiles={team.agentIds.map(resolveProfile)}
      back="/loadouts/team"
      analysisRunId={analysisRunId}
      decision={decision}
      targetTeamFit={activeFit}
      onDeploymentOrderChange={(order) => {
        if (readOnly || switchingDirection || equipmentParametersRequireRefresh) return
        setTargetTeamFit(
          {
            ...activeFit,
            targetExecution: {
              ...activeFit.targetExecution,
              deploymentOrder: order,
            },
          },
          false,
        )
      }}
      readOnly={readOnly || rematching || switchingDirection || Boolean(switchingAlternativeId)}
      alternativeTeams={route?.alternativeTeams ?? [team]}
      onSelectAlternative={(candidateId) => void selectAlternative(candidateId)}
      transitionNotice={
        rematching
          ? copy('正在重新搭配装备…')
          : switchingDirection
            ? locale === 'en'
              ? 'Switching team loadout…'
              : '正在切换队伍配装…'
            : directionFailure
              ? copy(directionFailure)
              : switchingAlternativeId
                ? copy('正在搭配替换队伍…')
                : alternativeError
                  ? copy(alternativeError)
                  : autoFallbackNotice
      }
      onCancelTransition={switchingAlternativeId ? cancelAlternativeSwitch : undefined}
      cancelTransitionLabel={copy('取消切换')}
      equipmentParametersRequireRefresh={equipmentParametersRequireRefresh}
      onReanalyze={() => void rematchTeam()}
      onConfirmEquipmentParameters={fitActions.confirmEquipmentParameters}
    />
  )
}
