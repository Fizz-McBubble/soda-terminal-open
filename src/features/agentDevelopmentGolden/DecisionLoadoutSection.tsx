import { ComparisonSaveAction } from './ComparisonSaveAction'
import { WarehouseFitControls } from './WarehouseFitControls'
import { type FitDraft, fitDraft, fitChanged } from './warehouseFitDraft'
import { useBuildGoal } from '../../components/useBuildGoal'
import { useRef, useState } from 'react'
import { Link, useInRouterContext } from 'react-router-dom'
import { playerErrorMessage } from '../../application/playerErrorMessage'
import {
  warehouseActionFeedback,
  type WarehouseMatchFeedback,
} from '../../application/warehouseMatchFeedback'
import { WarehouseMatchMessage } from '../../components/WarehouseMatchMessage'
import { usePageOperationScope } from '../../components/usePageOperationScope'
import { useChangedValueHighlight } from '../../motion/useChangedValueHighlight'
import { summarizeActiveDiscSets } from '../../application/agentElementAtmosphere'
import { VisualEntityImage } from '../../components/VisualEntityImage'
import { DevelopmentDiscCard } from './DevelopmentDiscCard'
import { getAppLocale, translate, useEntityLocalization, useI18n } from '../../i18n'
import './DecisionLoadoutSection.css'
import type {
  AgentDevelopmentGoldenProps,
  GoldenWorkbenchData,
  JourneyScenario,
  WarehouseAnalysisIntent,
} from './types'

const sixDiscSlots = [1, 2, 3, 4, 5, 6] as const

type LoadoutState = 'saved' | 'candidate' | 'plan' | 'actual' | 'empty'

function loadoutPresentation(subject: GoldenWorkbenchData) {
  const locale = getAppLocale()
  const state: LoadoutState =
    subject.mode === 'saved'
      ? 'saved'
      : subject.discSource === '仓库候选'
        ? 'candidate'
        : subject.discSource === '当前方案'
          ? 'plan'
          : subject.discs.length
            ? 'actual'
            : 'empty'
  const label =
    state === 'saved'
      ? translate('dev.loadout.stateSaved', undefined, locale)
      : state === 'plan'
        ? translate('dev.loadout.statePlan', undefined, locale)
        : null
  return { state, label }
}

function planIdentity(subject: GoldenWorkbenchData) {
  return JSON.stringify([
    subject.agentId,
    subject.saveScopeKey,
    subject.selectedCandidateRank,
    subject.discs.map((disc) => [disc.slot, disc.id]),
    subject.level,
    subject.mindscape,
    subject.skills,
    subject.engine.currentId,
  ])
}

function DecisionLoadoutSectionContent({
  subject,
  scenario,
  toTop10,
  onContinueOptimization,
  onSavePlan,
  onAnalyzeWarehouse,
  onCancelWarehouseAnalysis,
}: {
  subject: GoldenWorkbenchData
  scenario: JourneyScenario
  toTop10: () => void
  onContinueOptimization?: () => void
  onSavePlan?: AgentDevelopmentGoldenProps['onSavePlan']
  onAnalyzeWarehouse?: AgentDevelopmentGoldenProps['onAnalyzeWarehouse']
  onCancelWarehouseAnalysis?: () => void
}) {
  const { locale, t } = useI18n()
  const { driveDiscSetName } = useEntityLocalization()
  const routed = useInRouterContext()
  const [dismissedPlanId, setDismissedPlanId] = useState<string | null>(null)
  const [savingPlanScope, setSavingPlanScope] = useState<string | null>(null)
  const [savePlanErrorState, setSavePlanError] = useState<{
    scope: string
    message: string
  } | null>(null)
  const [savePlanNotice, setSavePlanNotice] = useState<{
    planKey: string
    message: string
    savedPlanId?: string
  } | null>(null)
  const [warehouseAction, setWarehouseAction] = useState<{
    agentId: string
    state: 'idle' | 'running' | 'error'
    error: WarehouseMatchFeedback | null
  }>({ agentId: subject.agentId, state: 'idle', error: null })
  const warehouseRequestRunning = useRef<{ agentId: string; token: symbol } | null>(null)
  const captureActionScope = usePageOperationScope(subject.panelScopeKey ?? subject.agentId)
  const discResultsRef = useRef<HTMLDivElement>(null)
  const { state: loadoutState, label: loadoutStateLabel } = loadoutPresentation(subject)
  const isSavedView = subject.mode === 'saved'
  const ready = useBuildGoal(subject.agentId)
  const goal = ready ? 'ready' : 'graduation'
  const installed = subject.warehouseFit
  const [draft, setDraft] = useState<FitDraft | null>(null)
  const initial = fitDraft(
    installed?.idleOnly,
    installed?.sets,
    installed?.secondarySetIds,
    installed?.mainStats,
  )
  const fit = draft ?? initial
  const sets = fit.sets
  const secondarySetIds = fit.secondarySetIds
  const mainStats = fit.mainStats
  const [incomplete, setIncomplete] = useState(false)
  const changed = fitChanged(fit, initial) || goal !== (installed?.goal ?? 'graduation')
  const canCompare = subject.hasComparablePlan && !changed
  const planKey = planIdentity(subject)
  const captureSaveScope = usePageOperationScope(planKey)
  const savingPlan = savingPlanScope === planKey
  const savePlanError = savePlanErrorState?.scope === planKey ? savePlanErrorState.message : null
  // A successful save reopens the inventory under a new session. Only the
  // verified matching candidate may inherit the previous save confirmation.
  const savedNotice =
    savePlanNotice?.planKey === planKey
      ? savePlanNotice
      : subject.justSavedPlanId && subject.justSavedPlanId !== dismissedPlanId && !changed
        ? { savedPlanId: subject.justSavedPlanId, message: t('dev.loadout.savedSuccess') }
        : null
  const planSaved = !!savedNotice
  const warehouseActionState =
    warehouseAction.agentId === subject.agentId ? warehouseAction.state : 'idle'
  const warehouseActionError =
    warehouseAction.agentId === subject.agentId ? warehouseAction.error : null
  const discsBySlot = new Map(
    subject.discs
      .filter((disc) => disc.slot >= 1 && disc.slot <= 6)
      .map((disc) => [disc.slot, disc] as const),
  )
  const activeSetCombo = summarizeActiveDiscSets(subject.discs)

  useChangedValueHighlight({
    scope: discResultsRef,
    selectorAttribute: 'data-slot',
    values: Object.fromEntries(
      sixDiscSlots.map((slot) => [slot, discsBySlot.get(slot)?.id ?? null]),
    ),
    enabled: warehouseActionState !== 'running',
  })

  const runWarehouseAnalysis = async (intent: WarehouseAnalysisIntent) => {
    if (!onAnalyzeWarehouse || warehouseRequestRunning.current?.agentId === subject.agentId) return
    const isCurrentAction = captureActionScope()
    const token = Symbol()
    warehouseRequestRunning.current = { agentId: subject.agentId, token }
    setWarehouseAction({ agentId: subject.agentId, state: 'running', error: null })
    setSavePlanNotice(null)
    setDismissedPlanId(subject.justSavedPlanId ?? null)
    setSavePlanError(null)
    try {
      await onAnalyzeWarehouse(intent, {
        warehouseFit: {
          idleOnly: fit.idleOnly,
          goal,
          ...(sets ? { sets } : {}),
          ...(secondarySetIds ? { secondarySetIds } : {}),
          ...(mainStats ? { mainStats } : {}),
        },
      })
      if (!isCurrentAction() || warehouseRequestRunning.current?.token !== token) return
      setDraft(null)
      setWarehouseAction({ agentId: subject.agentId, state: 'idle', error: null })
      return true
    } catch (error) {
      if (!isCurrentAction()) return
      setWarehouseAction({
        agentId: subject.agentId,
        state: 'error',
        error: warehouseActionFeedback(error),
      })
    } finally {
      if (warehouseRequestRunning.current?.token === token) warehouseRequestRunning.current = null
    }
  }

  const savePlan = async () => {
    if (!onSavePlan || savingPlan) return
    const isCurrentAction = captureSaveScope()
    setSavingPlanScope(planKey)
    setSavePlanError(null)
    try {
      const result = await onSavePlan(subject.selectedCandidateRank)
      if (!isCurrentAction()) return
      setSavePlanNotice({
        planKey,
        message:
          result && result.refreshPending
            ? t('dev.loadout.savedRefreshPending')
            : t('dev.loadout.savedSuccess'),
        savedPlanId: result ? result.savedPlanId : undefined,
      })
    } catch (error) {
      if (!isCurrentAction()) return
      setSavePlanError({
        scope: planKey,
        message: playerErrorMessage(error, t('dev.loadout.saveFailed')),
      })
    } finally {
      if (isCurrentAction()) setSavingPlanScope(null)
    }
  }

  return (
    <section
      className={`disc-section disc-section--workbench decision-loadout-result is-${loadoutState}`}
      aria-labelledby="workbench-discs-title"
      data-loadout-state={loadoutState}
    >
      <header className="disc-workbench-header decision-loadout-result__header">
        <div className="disc-workbench-title decision-loadout-result__title">
          <h3 id="workbench-discs-title">
            {isSavedView ? t('dev.loadout.savedTitle') : t('dev.loadout.discsTitle')}{' '}
            <span>
              · {loadoutState === 'actual' ? t('dev.loadout.equippedPrefix') : ''}
              {subject.discs.length} / 6{isSavedView ? t('dev.loadout.savedDiscUnit') : ''}
            </span>
          </h3>
          {loadoutStateLabel ? (
            <span className={`disc-loadout-state is-${loadoutState}`}>{loadoutStateLabel}</span>
          ) : null}
          {activeSetCombo.length > 0 ? (
            <span
              className="disc-set-combo-strip"
              aria-label={locale === 'en' ? 'Active Drive Disc sets' : '已激活驱动盘套装'}
            >
              {activeSetCombo.map((entry) => {
                const displaySetName = entry.entityId
                  ? driveDiscSetName(entry.entityId, entry.name)
                  : entry.name
                return (
                  <span
                    className={`disc-set-combo-pill is-${entry.count}pc`}
                    key={`${entry.name}:${entry.count}`}
                  >
                    {entry.entityId ? (
                      <span className="disc-set-combo-pill__icon" aria-hidden="true">
                        <VisualEntityImage
                          entityType="drive_disc_set"
                          entityId={entry.entityId}
                          name={displaySetName}
                          slotId="drive-disc-set.icon"
                          consumer="agent-development.workbench"
                          compactFallback
                        />
                      </span>
                    ) : null}
                    <span>{displaySetName}</span>
                    <em>{locale === 'en' ? `${entry.count}pc` : `${entry.count}件`}</em>
                  </span>
                )
              })}
            </span>
          ) : null}
        </div>

        <div className="disc-workbench-metrics" aria-label={t('dev.loadout.metricsAria')}>
          <span className="disc-metric">
            <small>{t('dev.loadout.scoreLabel')}</small>
            <strong>{subject.warehouseAnalysis.totalScore ?? '—'}</strong>
          </span>
          {subject.warehouseAnalysis.effectiveEnhancements !== undefined &&
          subject.warehouseAnalysis.effectiveLines !== undefined ? (
            <span className="disc-metric">
              <small>{t('dev.loadout.effectiveSubstats')}</small>
              <strong>
                {t('dev.loadout.hitsCount', {
                  count:
                    subject.warehouseAnalysis.effectiveEnhancements +
                    subject.warehouseAnalysis.effectiveLines,
                })}
              </strong>
            </span>
          ) : null}
          {subject.warehouseAnalysis.replacementCount !== undefined && (
            <span className="disc-metric">
              <small>{t('dev.loadout.swapsLabel')}</small>
              <strong>{`${subject.warehouseAnalysis.replacementCount} / 6`}</strong>
            </span>
          )}
        </div>

        {warehouseActionState === 'running' && (
          <div className="decision-loadout-result__progress">
            <span role="status">{t('dev.loadout.runningStatus')}</span>
            {onCancelWarehouseAnalysis && (
              <button
                className="button button--quiet"
                type="button"
                onClick={() => {
                  warehouseRequestRunning.current = null
                  onCancelWarehouseAnalysis()
                  setWarehouseAction({ agentId: subject.agentId, state: 'idle', error: null })
                }}
              >
                {locale === 'en' ? 'Cancel' : '取消搭配'}
              </button>
            )}
          </div>
        )}
        {(onAnalyzeWarehouse || warehouseActionState === 'running') && (
          <WarehouseFitControls
            onEditing={setIncomplete}
            agentId={subject.agentId}
            goal={
              subject.discGoalAccount && !isSavedView
                ? {
                    accountId: subject.discGoalAccount,
                    agentId: subject.agentId,
                    target: subject.discSetGoal,
                  }
                : undefined
            }
            value={fit}
            disabled={savingPlan || warehouseActionState === 'running'}
            change={(v) => {
              setDraft(v)
              setWarehouseAction({ agentId: subject.agentId, state: 'idle', error: null })
            }}
          />
        )}
        <div className="disc-workbench-actions decision-loadout-result__actions">
          {isSavedView && (
            <button
              type="button"
              className="button button--quiet"
              onClick={onContinueOptimization}
              disabled={!onContinueOptimization}
            >
              {t('dev.loadout.continueOpt')}
            </button>
          )}
          <button
            className="warehouse-action warehouse-action--primary button primary"
            data-player-route={`/development/${subject.agentId}/loadouts`}
            type="button"
            disabled={
              savingPlan ||
              warehouseActionState === 'running' ||
              incomplete ||
              (!canCompare && !onAnalyzeWarehouse)
            }
            onClick={async () => {
              if (canCompare || (await runWarehouseAnalysis('compare'))) toTop10()
            }}
          >
            {(canCompare || isSavedView) && !changed
              ? t('dev.loadout.compareOthers')
              : subject.warehouseAnalysis.status === 'idle'
                ? t('dev.loadout.matchAndCompare')
                : t('dev.loadout.rematchAndCompare')}
          </button>
          {canCompare ? (
            <div className="warehouse-actions">
              <button
                className="warehouse-action warehouse-action--secondary"
                type="button"
                disabled={savingPlan || warehouseActionState === 'running'}
                onClick={() => void runWarehouseAnalysis('generate')}
              >
                {warehouseActionState === 'running'
                  ? t('dev.loadout.matchingShort')
                  : t('dev.loadout.rematch')}
              </button>
            </div>
          ) : null}
          {!canCompare && !isSavedView ? (
            <button
              className="warehouse-action warehouse-action--secondary"
              type="button"
              disabled={incomplete || !onAnalyzeWarehouse || warehouseActionState === 'running'}
              onClick={() => void runWarehouseAnalysis('generate')}
            >
              {warehouseActionState === 'running'
                ? t('dev.loadout.matchingLong')
                : subject.warehouseAnalysis.status === 'idle'
                  ? sets
                    ? locale === 'en'
                      ? 'Build loadout'
                      : '生成搭配'
                    : t('dev.loadout.generateOnly')
                  : t('dev.loadout.rematchFromWarehouse')}
            </button>
          ) : null}
          {!isSavedView && canCompare && (onSavePlan || savingPlan || planSaved) ? (
            <ComparisonSaveAction
              className="button primary save-plan-action"
              agentName={subject.name}
              candidate={
                locale === 'en'
                  ? `Build ${subject.selectedCandidateRank}`
                  : `方案 ${subject.selectedCandidateRank}`
              }
              overwriteKey={
                subject.overwriteScopeKey && JSON.stringify([subject.overwriteScopeKey, planKey])
              }
              disabled={!onSavePlan || savingPlan || warehouseActionState === 'running'}
              onSave={savePlan}
            >
              {savingPlan
                ? t('dev.loadout.saving')
                : scenario === 'save-recovery'
                  ? t('dev.loadout.continueSave')
                  : scenario === 'stale'
                    ? t('dev.loadout.refreshRecalc')
                    : planSaved
                      ? t('dev.loadout.alreadySaved')
                      : t('dev.loadout.saveAction')}
            </ComparisonSaveAction>
          ) : null}
        </div>
      </header>

      <div className="decision-loadout-result__feedback" aria-live="polite">
        {warehouseActionState === 'running' ? null : warehouseActionError ? (
          <div className="warehouse-match-feedback" role="status">
            <WarehouseMatchMessage feedback={warehouseActionError} />
            {routed ? (
              <Link className="button button--quiet" to="/assets/discs">
                {t('dev.loadout.viewWarehouse')}
              </Link>
            ) : (
              <a className="button button--quiet" href="/assets/discs">
                {t('dev.loadout.viewWarehouse')}
              </a>
            )}
          </div>
        ) : subject.warehouseAnalysis.inventoryTransition ||
          (!isSavedView && subject.warehouseAnalysis.status === 'unavailable') ? (
          <span className="analysis-state-copy">{subject.warehouseAnalysis.summary}</span>
        ) : null}
        {savePlanError ? (
          <span className="warehouse-action-feedback" role="alert">
            {savePlanError}
          </span>
        ) : null}
        {savedNotice ? (
          <span className="development-save-success" role="status" aria-live="polite">
            {savedNotice.message}
            {savedNotice.savedPlanId && routed ? (
              <>
                {' '}
                <Link
                  to={`/development/${subject.agentId}?plan=${encodeURIComponent(savedNotice.savedPlanId)}`}
                >
                  {t('dev.loadout.viewSavedPlan')}
                </Link>
              </>
            ) : null}
          </span>
        ) : null}
        {!isSavedView && subject.candidateDifferences?.length ? (
          <p
            className="disc-main-stat-differences"
            role="status"
            aria-label={t('dev.loadout.mainStatDiffAria')}
          >
            {subject.candidateDifferences.join('；')}
          </p>
        ) : null}
        {scenario === 'empty-discs' && discsBySlot.size < 6 ? (
          <span className="empty-discs" role="status">
            {t('dev.loadout.emptyDiscsHint', { count: discsBySlot.size })}
          </span>
        ) : null}
      </div>

      <div
        className="disc-grid decision-loadout-result__grid"
        ref={discResultsRef}
        aria-busy={warehouseActionState === 'running'}
        data-loadout-state={loadoutState}
      >
        {sixDiscSlots.map((slot) => {
          const disc = discsBySlot.get(slot)
          return disc ? (
            <DevelopmentDiscCard key={slot} disc={disc} showGrade={false} />
          ) : (
            <article
              className="disc-card development-disc-empty-slot"
              data-slot={slot}
              data-result-layer={slot}
              key={slot}
              aria-label={t('dev.loadout.emptySlotAria', { slot })}
            >
              <header>
                <span>{t('assets.card.slotFull', { slot })}</span>
                <small>{t('dev.panel.unrecorded')}</small>
              </header>
              <div aria-hidden="true">
                <span className="development-disc-empty-slot__mark">+</span>
              </div>
              <strong>{t('dev.loadout.emptySlotTitle')}</strong>
              <p>{t('dev.loadout.emptySlotDesc', { slot })}</p>
            </article>
          )
        })}
      </div>
    </section>
  )
}

export function DecisionLoadoutSection(props: Parameters<typeof DecisionLoadoutSectionContent>[0]) {
  return (
    <DecisionLoadoutSectionContent
      key={`${props.subject.panelScopeKey ?? ''}:${props.subject.agentId}`}
      {...props}
    />
  )
}
