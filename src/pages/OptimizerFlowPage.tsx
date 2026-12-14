import {
  lazy,
  Suspense,
  useContext,
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
  useState,
} from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { loadCoreWarehouse } from '../accounts/coreWarehouse'
import {
  CalculationQueryClientContext,
  useAccountDecisionWorld,
} from '../application/accountDecisionWorldHooks'
import { useF5AccountSummary } from '../components/f5AccountSummaryContext'
import { AccountRequiredState } from '../components/ui/AccountRequiredState'
import { AppLoadingState } from '../components/AppEntryState'
import { useI18n } from '../i18n'
import { LegacyOptimizerRouteRedirect, LegacyResultRedirect } from './OptimizerFlowSupport'
import {
  canRestoreCurrentTeamAnalysisSession,
  currentDecisionWorldForRecovery,
  currentTeamOverviewFromQuery,
  loadCurrentTeamOverviewFromQuery,
  reconcileEquivalentTeamAnalysis,
  restoreCurrentTeamAnalysisSession,
} from './teamAnalysisRecovery'
import {
  currentTeamAnalysisSession,
  setCurrentTeamAnalysisSession,
  type LastCompleteAnalysis,
} from './teamAnalysisSession'
import { useTeamAnalysisSession } from './useTeamAnalysisSession'

import './team-loadout-analysis-entry.css'
import './team-loadout-journey.css'
import './team-loadout-remaining-box.css'

const AgentPicker = lazy(() =>
  import('./AgentLoadoutRoutes').then((module) => ({ default: module.AgentPicker })),
)
const TeamPicker = lazy(() =>
  import('./optimizer/TeamPicker').then((module) => ({ default: module.TeamPicker })),
)
const AgentPlan = lazy(() =>
  import('./AgentPlanRoute').then((module) => ({ default: module.AgentPlan })),
)
const TeamPlan = lazy(() => import('./TeamPlan').then((module) => ({ default: module.TeamPlan })))
const SavedPlan = lazy(() =>
  import('./optimizer/SavedPlanRoute').then((module) => ({ default: module.SavedPlanRoute })),
)

export function OptimizerFlowPage() {
  const { t } = useI18n()
  const location = useLocation()
  if (location.pathname.startsWith('/optimizer')) return <LegacyOptimizerRouteRedirect />
  if (location.pathname.startsWith('/loadouts/plans/'))
    return (
      <Suspense fallback={<AppLoadingState title={t('flow.loadingSaved')} />}>
        <SavedPlan />
      </Suspense>
    )
  if (location.pathname === '/loadouts/team')
    return (
      <Suspense fallback={<AppLoadingState title={t('flow.openingTeam')} />}>
        <TeamPicker />
      </Suspense>
    )
  return (
    <Suspense fallback={<AppLoadingState title={t('flow.openingPage')} />}>
      <OptimizerFlowWorkspace />
    </Suspense>
  )
}

function OptimizerFlowWorkspace() {
  const { t } = useI18n()
  const location = useLocation()
  const accountSummary = useF5AccountSummary()
  const decisionWorld = useAccountDecisionWorld()
  const calculationClient = useContext(CalculationQueryClientContext)
  const storedSession = useTeamAnalysisSession()
  const liveWarehouse = useLiveQuery(() => loadCoreWarehouse(), [])
  const isTeamDetail =
    location.pathname.startsWith('/loadouts/team/') && !location.pathname.endsWith('/result')
  const currentDecisionWorld = useMemo(
    () => currentDecisionWorldForRecovery(decisionWorld),
    [decisionWorld],
  )
  const teamKey = isTeamDetail
    ? decodeURIComponent(location.pathname.slice('/loadouts/team/'.length).split('/')[0] ?? '')
    : null
  const recoverTeamKey =
    new URLSearchParams(location.search).get('from') === 'development' ? null : teamKey
  const sessionFromMemory =
    isTeamDetail &&
    accountSummary &&
    storedSession?.result.appSessionId === accountSummary.appSessionId &&
    storedSession.result.warehouse.accountId === accountSummary.accountId
      ? storedSession
      : null
  const canRestoreCurrentRun =
    isTeamDetail && canRestoreCurrentTeamAnalysisSession(accountSummary, currentDecisionWorld)
  const memoryCanRebind = Boolean(
    sessionFromMemory &&
    canRestoreCurrentRun &&
    currentDecisionWorld &&
    accountSummary?.accountId &&
    reconcileEquivalentTeamAnalysis(
      sessionFromMemory,
      { accountId: accountSummary.accountId, appSessionId: accountSummary.appSessionId },
      currentDecisionWorld,
      sessionFromMemory.result.overviewModel,
    ),
  )
  const eagerRestoredSession = useMemo(() => {
    if (!canRestoreCurrentRun || !currentDecisionWorld || !accountSummary?.accountId) return null
    if (!sessionFromMemory)
      return restoreCurrentTeamAnalysisSession(accountSummary, currentDecisionWorld, recoverTeamKey)
    if (!memoryCanRebind) return null
    const sourceId = sessionFromMemory.result.sourceRunId ?? sessionFromMemory.result.analysisRunId
    const overview =
      sourceId === currentDecisionWorld.run.runId
        ? sessionFromMemory.result.overviewModel
        : currentTeamOverviewFromQuery(currentDecisionWorld.run)
    return overview
      ? reconcileEquivalentTeamAnalysis(
          sessionFromMemory,
          { accountId: accountSummary.accountId, appSessionId: accountSummary.appSessionId },
          currentDecisionWorld,
          overview,
        )
      : null
  }, [
    accountSummary,
    canRestoreCurrentRun,
    currentDecisionWorld,
    memoryCanRebind,
    sessionFromMemory,
    recoverTeamKey,
  ])
  const recoveryKey =
    (!sessionFromMemory || memoryCanRebind) &&
    !eagerRestoredSession &&
    canRestoreCurrentRun &&
    currentDecisionWorld &&
    calculationClient
      ? JSON.stringify([
          accountSummary?.accountId,
          accountSummary?.appSessionId,
          currentDecisionWorld.run.runId,
          currentDecisionWorld.liveFingerprint,
          teamKey,
          recoverTeamKey,
        ])
      : null
  const [asyncRecovery, setAsyncRecovery] = useState<{
    key: string
    client: typeof calculationClient
    session: LastCompleteAnalysis | null
    failed?: true
  }>()
  const pendingRecovery = useRef(
    new Map<
      string,
      {
        client: typeof calculationClient
        promise: ReturnType<typeof loadCurrentTeamOverviewFromQuery>
      }
    >(),
  )
  const finishedRecovery =
    asyncRecovery && asyncRecovery.key === recoveryKey && asyncRecovery.client === calculationClient
      ? asyncRecovery
      : undefined
  const requestRecoveryOverview = useEffectEvent(
    () =>
      currentDecisionWorld &&
      loadCurrentTeamOverviewFromQuery(currentDecisionWorld.run, calculationClient),
  )
  const finishRecovery = useEffectEvent(
    (
      key: string,
      client: typeof calculationClient,
      overviewModel: Awaited<ReturnType<typeof loadCurrentTeamOverviewFromQuery>>,
    ) => {
      if (
        key !== recoveryKey ||
        client !== calculationClient ||
        !currentDecisionWorld ||
        !accountSummary
      )
        return
      if (!overviewModel) {
        setAsyncRecovery({ key, client, session: null, failed: true })
        return
      }
      const restored =
        sessionFromMemory && accountSummary.accountId
          ? reconcileEquivalentTeamAnalysis(
              sessionFromMemory,
              { accountId: accountSummary.accountId, appSessionId: accountSummary.appSessionId },
              currentDecisionWorld,
              overviewModel,
            )
          : restoreCurrentTeamAnalysisSession(
              accountSummary,
              currentDecisionWorld,
              recoverTeamKey,
              overviewModel,
            )
      setAsyncRecovery({ key, client, session: restored })
    },
  )
  const recoveryFinished = Boolean(finishedRecovery)
  useEffect(() => {
    if (!recoveryKey || recoveryFinished) return
    const requests = pendingRecovery.current
    let request = requests.get(recoveryKey)
    if (!request || request.client !== calculationClient) {
      const promise = requestRecoveryOverview()
      if (!promise) return
      const submitted = { client: calculationClient, promise }
      requests.set(recoveryKey, submitted)
      const release = () => {
        if (requests.get(recoveryKey) === submitted) requests.delete(recoveryKey)
      }
      void promise.then(release, release)
      request = submitted
    }
    let active = true
    void request.promise
      .then((overviewModel) => {
        if (active) finishRecovery(recoveryKey, calculationClient, overviewModel)
      })
      .catch(() => {
        if (active) finishRecovery(recoveryKey, calculationClient, null)
      })
    return () => {
      active = false
    }
  }, [calculationClient, recoveryFinished, recoveryKey])
  const asyncRestoredSession = finishedRecovery?.session ?? null
  const session = eagerRestoredSession ?? asyncRestoredSession ?? sessionFromMemory
  const restorationPending = Boolean(recoveryKey) && !recoveryFinished
  useEffect(() => {
    const restored = eagerRestoredSession ?? asyncRestoredSession
    if (
      restored &&
      (currentTeamAnalysisSession === sessionFromMemory || !currentTeamAnalysisSession)
    )
      setCurrentTeamAnalysisSession(restored)
  }, [asyncRestoredSession, eagerRestoredSession, sessionFromMemory])
  if (
    isTeamDetail &&
    (!accountSummary ||
      accountSummary.hydrating ||
      (!session && decisionWorld.status === 'loading'))
  )
    return (
      <section className="panel result-empty" aria-live="polite">
        <h1>{t('flow.readingAccount')}</h1>
      </section>
    )
  if (isTeamDetail && restorationPending && !sessionFromMemory)
    return (
      <section className="panel result-empty" aria-live="polite">
        <h1>{t('flow.restoringTeam')}</h1>
      </section>
    )
  if (isTeamDetail && !session)
    return (
      <section className="f5v-box-analysis-entry f5v-box-analysis-entry--exception" role="status">
        <h1>
          {finishedRecovery?.failed
            ? t('teamRecovery.titleUnavailable')
            : canRestoreCurrentRun
              ? t('flow.notInRunTitle')
              : t('flow.endedTitle')}
        </h1>
        <p>{canRestoreCurrentRun ? t('flow.notInRunDesc') : t('flow.endedDesc')}</p>
        <div className="f5v-box-analysis-entry__button-row">
          {finishedRecovery?.failed ? (
            <button
              className="button button--primary"
              type="button"
              onClick={() => setAsyncRecovery(undefined)}
            >
              {t('common.retry')}
            </button>
          ) : null}
          <Link
            className={
              finishedRecovery?.failed ? 'button button--secondary' : 'button button--primary'
            }
            to="/loadouts/team"
          >
            {canRestoreCurrentRun ? t('flow.backCurrentTeam') : t('flow.backTeamLoadout')}
          </Link>
        </div>
      </section>
    )
  const warehouse = session?.result.warehouse ?? decisionWorld.run?.input.warehouse ?? liveWarehouse
  if (!warehouse)
    return (
      <section className="panel result-empty" aria-live="polite">
        <h1>{t('flow.readingAccount')}</h1>
      </section>
    )
  if (!warehouse.accountId) return <AccountRequiredState />
  if (location.pathname === '/loadouts/agent') return <AgentPicker warehouse={warehouse} />
  if (location.pathname.includes('/result')) return <LegacyResultRedirect />
  return location.pathname.startsWith('/loadouts/team/') ? (
    <TeamPlan
      warehouse={warehouse}
      decision={session?.result.decisionSnapshot}
      analysisRunId={session?.result.analysisRunId}
      targetTeamFits={session?.result.targetTeamFits}
      readOnly={
        session?.kind === 'stale' ||
        decisionWorld.status !== 'current' ||
        !session ||
        (session.result.sourceRunId ?? session.result.analysisRunId) !== decisionWorld.run?.runId ||
        session.result.inputFingerprint !== decisionWorld.liveFingerprint
      }
    />
  ) : (
    <AgentPlan warehouse={warehouse} />
  )
}
