import './comparisonChanges.css'
import { BuildGoalSwitch } from '../../components/BuildGoalSwitch'
import { useBuildGoal } from '../../components/useBuildGoal'
import { readinessValue } from '../../application/buildReadiness'
import { ShareButton } from '../../components/share/ShareButton'
import { useMemo, useRef, useState } from 'react'
import { Link, useInRouterContext } from 'react-router-dom'
import { playerErrorMessage } from '../../application/playerErrorMessage'
import { resolveAgentElement } from '../../application/agentElementAtmosphere'
import { useI18n } from '../../i18n'
import { useStateTransitionMotion } from '../../motion/useStateTransitionMotion'
import { BackNavigation } from '../../components/BackNavigation'
import { useTop10SaveFeedback } from './useTop10SaveFeedback'
import { ExplanationPopover } from '../../components/ExplanationPopover'
import { ComparisonDiscResult } from './ComparisonDiscResult'
import { Top10ComparisonMetrics, Top10StatTable } from './Top10StatTable'
import { SetSummary, Top10CandidateNav } from './Top10CandidateNav'
import { Top10BaselineOnlyView, Top10EmptyView } from './Top10FallbackViews'
import { orderTop10Candidates } from './top10CandidateOrder'
import type { AgentDevelopmentGoldenProps, GoldenTop10Data, JourneyScenario } from './types'
import {
  displayOptionLabel,
  isGeneratedReference,
  benchmarkConditionNote,
  benchmarkOverallReason,
  benchmarkScopeNote,
} from './top10Labels'

function Top10Content({
  back,
  scenario,
  data: original,
  onSavePlan,
  onSelectCandidatePlan,
  onReanalyzeWarehouse,
  comparisonScenarioControl,
  comparisonEquipmentControl,
  onComparisonDetailsOpen,
}: {
  back: () => void
  scenario: JourneyScenario
  data: GoldenTop10Data
  onSavePlan?: AgentDevelopmentGoldenProps['onSavePlan']
  onSelectCandidatePlan?: AgentDevelopmentGoldenProps['onSelectCandidatePlan']
  onReanalyzeWarehouse?: AgentDevelopmentGoldenProps['onReanalyzeWarehouse']
  comparisonScenarioControl?: AgentDevelopmentGoldenProps['comparisonScenarioControl']
  comparisonEquipmentControl?: AgentDevelopmentGoldenProps['comparisonEquipmentControl']
  onComparisonDetailsOpen?: AgentDevelopmentGoldenProps['onComparisonDetailsOpen']
}) {
  const { locale, t } = useI18n()
  const inRouter = useInRouterContext()
  const ready = useBuildGoal(original.agentId)
  const candidateGroups = useMemo(() => orderTop10Candidates(original), [original])
  const preferredRank =
    original.selectedCandidateRank ??
    (scenario === 'conflict' ? original.candidates[2]?.rank : undefined) ??
    candidateGroups[0]?.rows[0]?.rank ??
    0
  const [selection, setSelection] = useState({
    externalRank: original.selectedCandidateRank,
    rank: preferredRank,
  })
  // A saved/recomputed candidate can move to a new rank without remounting this view.
  const changedSelection = selection.externalRank !== original.selectedCandidateRank
  const selected = changedSelection ? preferredRank : selection.rank
  if (changedSelection) {
    setSelection({
      externalRank: original.selectedCandidateRank,
      rank: preferredRank,
    })
  }
  const resultRef = useRef<HTMLElement>(null)
  const agentElement = resolveAgentElement(original.agentId, original.agentName)
  const setSelected = (rank: number) => {
    setSelection({ externalRank: original.selectedCandidateRank, rank })
    if (resultRef.current) resultRef.current.scrollTop = 0
  }
  const [reanalyzing, setReanalyzing] = useState(false)
  const [reanalyzeMessage, setReanalyzeMessage] = useState<string | null>(null)
  const [conflictFreeOnly, setConflictFreeOnly] = useState(false)
  const visibleCandidates = candidateGroups
    .flatMap(({ rows }) => rows)
    .filter((row) => !conflictFreeOnly || !row.conflict)

  const retainedCurrent = original.currentLoadout ?? original.currentPlan
  const selectedRow =
    selected === 0 && retainedCurrent && (!conflictFreeOnly || !retainedCurrent.conflict)
      ? retainedCurrent
      : selected === -1 &&
          original.currentPlan &&
          (!conflictFreeOnly || !original.currentPlan.conflict)
        ? original.currentPlan
        : (visibleCandidates.find((row) => row.rank === selected) ?? visibleCandidates[0])

  const rowTargets = selectedRow && original.targetsByRank?.[selectedRow.rank]
  const contextual = useMemo(
    () => (rowTargets ? { ...original, ...rowTargets } : original),
    [original, rowTargets],
  )
  const selectable =
    contextual.statPresentation === 'static_panel' &&
    contextual.allStats.some((s) => s.target && s.readiness)
  const data = useMemo(
    () =>
      !ready || !selectable
        ? contextual
        : {
            ...contextual,
            allStats: contextual.allStats.map((stat) =>
              stat.readiness && stat.target
                ? { ...stat, target: readinessValue(stat.readiness) }
                : stat,
            ),
          },
    [contextual, ready, selectable],
  )
  const { save, saving, saveError, saveMessage, saveScope } = useTop10SaveFeedback(
    data,
    selected,
    selectedRow,
    onSavePlan,
  )
  const selectedBenchmark = selectedRow ? data.valueBenchmarks?.[selectedRow.rank - 1] : undefined
  const selectedConditionNote = data.snapshot?.stale
    ? null
    : benchmarkConditionNote(selectedBenchmark, data.comparisonConditions)
  const selectedSearch =
    data.candidateSearchByRank?.[selectedRow?.rank ?? 0] ?? data.candidateSearch
  const hasComparisonMethodDetails = Boolean(
    selectedRow &&
    selectedRow.rank > 0 &&
    !data.snapshot?.stale &&
    (onComparisonDetailsOpen || comparisonEquipmentControl),
  )
  const discsById = useMemo(() => new Map(data.discs.map((disc) => [disc.id, disc])), [data.discs])
  const selectedDiscs = selectedRow?.discIds?.flatMap((id) => {
    const disc = discsById.get(id)
    return disc ? [disc] : []
  })
  const baselineDiscs = (data.baseline.discIds ?? []).flatMap((id) => {
    const disc = discsById.get(id)
    return disc ? [disc] : []
  })
  const baselineBySlot = new Map(
    (data.baseline.discIds ?? []).flatMap((id) => {
      const disc = discsById.get(id)
      return disc ? [[disc.slot, disc] as const] : []
    }),
  )
  const baselineDiscIds = data.baseline.discIds
  const baselineHasCompleteDiscs =
    baselineDiscIds?.length === 6 &&
    new Set(baselineDiscIds).size === 6 &&
    baselineDiscs.length === 6 &&
    new Set(baselineDiscs.map((disc) => disc.slot)).size === 6 &&
    baselineDiscs.every((disc) => disc.slot >= 1 && disc.slot <= 6)
  const baselineDeclared =
    data.baselineAvailability === 'unavailable'
      ? false
      : data.baselineAvailability === 'available'
        ? true
        : data.baselineKind
          ? data.baselineKind !== 'none'
          : baselineHasCompleteDiscs
  const baselineAvailable = baselineDeclared && baselineHasCompleteDiscs
  const showDifference = baselineAvailable && !isGeneratedReference(data, selectedRow)
  const changedSlots =
    showDifference &&
    !data.snapshot?.stale &&
    selectedDiscs?.length === 6 &&
    new Set(selectedDiscs.map((disc) => disc.slot)).size === 6 &&
    selectedDiscs.every((disc) => baselineBySlot.has(disc.slot))
      ? selectedDiscs
          .filter((disc) => baselineBySlot.get(disc.slot)?.id !== disc.id)
          .map((disc) => disc.slot)
          .sort((a, b) => a - b)
      : []
  const actualBaseline =
    baselineAvailable && (data.baselineKind ? data.baselineKind === 'actual' : baselineDeclared)
  const baselineLabel =
    data.baselineLabel ??
    (actualBaseline
      ? t('compare.baseline.current')
      : baselineAvailable
        ? t('compare.baseline.plan')
        : t('compare.baseline.none'))
  const baselineDisplay = !baselineAvailable
    ? t('compare.baseline.none')
    : data.baselineKind === 'saved'
      ? t('compare.baseline.saved')
      : data.baselineKind === 'candidate'
        ? t('compare.baseline.plan1')
        : actualBaseline
          ? t('compare.baseline.current')
          : baselineLabel.length > 18
            ? t('compare.baseline.plan')
            : baselineLabel
  useStateTransitionMotion({
    scope: resultRef,
    stateKey: `${selectedRow?.rank ?? 0}:${selectedRow?.discIds?.join('|') ?? ''}`,
    target: '.comparison-disc-result',
    enabled: !reanalyzing,
    transition: 'result',
  })
  const reanalyze = async () => {
    if (!onReanalyzeWarehouse || reanalyzing) return
    setReanalyzing(true)
    setReanalyzeMessage(t('compare.rematchingMsg'))
    try {
      const outcome = await onReanalyzeWarehouse()
      setReanalyzeMessage(
        outcome === 'cancelled'
          ? null
          : t(
              outcome === 'equipped'
                ? 'compare.rematchEquipped'
                : outcome === 'same'
                  ? 'compare.rematchSame'
                  : 'compare.rematchDoneMsg',
            ),
      )
    } catch (error) {
      setReanalyzeMessage(playerErrorMessage(error, t('compare.rematchFailMsg')))
    } finally {
      setReanalyzing(false)
    }
  }

  if (!data.candidates.length && !baselineAvailable) {
    return (
      <Top10EmptyView
        agentName={data.agentName}
        comparisonScenarioControl={comparisonScenarioControl}
        reanalyzing={reanalyzing}
        reanalyzeMessage={reanalyzeMessage}
        back={back}
        onReanalyze={onReanalyzeWarehouse ? () => void reanalyze() : undefined}
      />
    )
  }

  if (!data.candidates.length) {
    return (
      <Top10BaselineOnlyView
        baseline={data.baseline}
        baselineDisplay={baselineDisplay}
        baselineDiscs={baselineDiscs}
        comparisonScenarioControl={comparisonScenarioControl}
        reanalyzing={reanalyzing}
        reanalyzeMessage={reanalyzeMessage}
        back={back}
        onReanalyze={onReanalyzeWarehouse ? () => void reanalyze() : undefined}
      />
    )
  }

  return (
    <section className="top10" data-agent-element={agentElement} aria-labelledby="top10-title">
      <header className="page-heading compact comparison-heading">
        <div className="comparison-heading__identity">
          <BackNavigation
            label={t('compare.backToDev')}
            className="back-navigation--heading"
            onClick={back}
          />
          <div className="comparison-heading__text">
            <h1 id="top10-title">{t('compare.title')}</h1>
            {baselineAvailable ? <p>{t('compare.subtitle')}</p> : null}
          </div>
        </div>
        <div className="comparison-heading__actions">
          {selectable && data.agentId ? <BuildGoalSwitch agentId={data.agentId} /> : null}
          {selectedRow && selectedDiscs?.length === 6 ? (
            <ShareButton
              source={{
                kind: 'build',
                name: data.agentName,
                discs: selectedDiscs,
                rank: selectedRow.rank,
                contribution: data.statPresentation === 'disc_contribution',
              }}
              disabled={Boolean(data.snapshot?.stale) || reanalyzing}
            />
          ) : null}
          {comparisonScenarioControl}
          {onReanalyzeWarehouse ? (
            <button
              className="comparison-reanalyze"
              type="button"
              disabled={reanalyzing}
              onClick={() => void reanalyze()}
            >
              {reanalyzing ? t('compare.matching') : t('compare.rematch')}
            </button>
          ) : null}
        </div>
      </header>

      <div className="top10-layout comparison-workbench">
        <Top10CandidateNav
          data={data}
          conflictFreeOnly={conflictFreeOnly}
          setConflictFreeOnly={setConflictFreeOnly}
          selected={selected}
          selectedRow={selectedRow}
          candidateGroups={candidateGroups}
          baselineAvailable={baselineAvailable}
          baselineLabel={baselineLabel}
          baselineDisplay={baselineDisplay}
          onSelectCandidatePlan={onSelectCandidatePlan}
          setSelected={setSelected}
        />

        <section
          hidden={!selectedRow}
          ref={resultRef}
          className="comparison-detail"
          aria-label={t('compare.detailActionsAria')}
          tabIndex={0}
        >
          <header className="comparison-detail__summary comparison-detail__summary--inline">
            <div className="comparison-summary-intro">
              <h2 id="comparison-discs-title">
                {t('compare.sixDiscsHeading', {
                  label: selectedRow
                    ? displayOptionLabel(selectedRow.label, locale)
                    : t('compare.defaultPlanLabel'),
                })}
              </h2>
              <span className="comparison-summary-intro__sets">
                {selectedRow?.sets ? (
                  <SetSummary text={selectedRow.sets} />
                ) : locale === 'en' ? (
                  'No set bonus found'
                ) : (
                  '未找到套装组合'
                )}
              </span>
              {changedSlots.length > 0 && (
                <span className="comparison-changes">
                  {locale === 'en' ? 'Changed slots' : '换盘位置'}
                  {changedSlots.map((slot) => (
                    <b key={slot}>{slot}</b>
                  ))}
                </span>
              )}
              {selectedRow?.mainStatDifferences?.length ? (
                <span className="comparison-main-stat-diff">
                  {t('compare.mainStatDiff', {
                    items: selectedRow.mainStatDifferences.join(locale === 'en' ? '; ' : '；'),
                  })}
                </span>
              ) : null}
              {selectedConditionNote ? (
                <span className="comparison-summary-intro__note">{selectedConditionNote}</span>
              ) : !data.snapshot?.stale &&
                (selectedSearch?.rankingMethod === 'prepared_anomaly_settlement' ||
                  (selectedBenchmark &&
                    (selectedBenchmark.coverage.domain === 'fixed_event_direct_damage' ||
                      benchmarkOverallReason(selectedBenchmark)))) ? (
                <span className="comparison-summary-intro__note">
                  {selectedSearch?.rankingMethod === 'prepared_anomaly_settlement'
                    ? t('compare.anomalyTieNote')
                    : benchmarkScopeNote(selectedBenchmark, locale)}
                </span>
              ) : null}
              {baselineAvailable &&
              !data.snapshot?.stale &&
              selectedBenchmark?.status === 'supported' &&
              selectedBenchmark.comparisonBasis.changedDimensions.length > 1 ? (
                <span className="comparison-summary-intro__note">
                  {t('compare.multiDimNote', {
                    dims: selectedBenchmark.comparisonBasis.changedDimensions
                      .map((dimension) =>
                        dimension === 'disc_loadout'
                          ? t('compare.dim.discLoadout')
                          : dimension === 'w_engine'
                            ? t('compare.dim.wEngine')
                            : dimension === 'bangboo'
                              ? t('compare.dim.bangboo')
                              : dimension === 'potential'
                                ? t('compare.dim.potential')
                                : dimension,
                      )
                      .join(locale === 'en' ? ', ' : '、'),
                  })}
                </span>
              ) : null}
              {hasComparisonMethodDetails ? (
                <ExplanationPopover
                  key={selectedRow?.rank}
                  label={t('compare.settings')}
                  title={t('compare.settings')}
                  className="comparison-method-popover"
                  onOpenChange={(open) => {
                    if (open && selectedRow) onComparisonDetailsOpen?.(selectedRow.rank)
                  }}
                >
                  <div className="comparison-method-popover__content">
                    {selectedRow && selectedRow.rank > 0 ? comparisonEquipmentControl : null}
                  </div>
                </ExplanationPopover>
              ) : null}
            </div>
            <Top10ComparisonMetrics
              baselineDisplay={showDifference ? baselineDisplay : null}
              selectedRow={selectedRow}
              benchmark={selectedBenchmark}
              stale={Boolean(data.snapshot?.stale)}
              reanalyzing={reanalyzing}
            />
            {data.snapshot?.stale && !saving ? (
              <span className="comparison-status" role="status">
                {data.snapshot.staleReason === 'session_unavailable'
                  ? t('compare.staleSession')
                  : t('compare.staleEquipment')}
              </span>
            ) : null}
            <strong className="comparison-disc-count">{selectedDiscs?.length ?? 0} / 6</strong>
            <button
              className="button primary"
              type="button"
              disabled={
                saving ||
                reanalyzing ||
                Boolean(data.snapshot?.stale) ||
                !onSavePlan ||
                !selectedRow ||
                selectedRow.rank <= 0
              }
              onClick={save}
            >
              {saving
                ? t('compare.saving')
                : selectedRow?.rank === 0 && data.currentLoadout
                  ? t('compare.keepCurrent')
                  : (selectedRow?.rank ?? 1) <= 0
                    ? t('compare.savedPlan')
                    : t('compare.saveAsDevPlan')}
            </button>
          </header>

          {reanalyzeMessage ? (
            <p className="comparison-feedback" role="status" aria-live="polite">
              {reanalyzeMessage}
            </p>
          ) : null}
          {saveError ? (
            <p className="error-message" role="alert">
              {saveError}
            </p>
          ) : null}
          {saveMessage?.key ===
          `${saveScope}:${selectedRow?.rank ?? 0}:${selectedRow?.discIds?.join('|') ?? ''}` ? (
            <p className="development-save-success" role="status" aria-live="polite">
              {saveMessage.message}
              {saveMessage.savedPlanUrl ? (
                inRouter ? (
                  <Link to={saveMessage.savedPlanUrl}>{t('compare.viewSavedPlan')}</Link>
                ) : (
                  <a href={saveMessage.savedPlanUrl}>{t('compare.viewSavedPlan')}</a>
                )
              ) : null}
            </p>
          ) : null}

          <section className="comparison-evidence" aria-labelledby="comparison-discs-title">
            <div className="comparison-disc-strip">
              {selectedDiscs?.map((disc) => (
                <ComparisonDiscResult
                  key={disc.id}
                  disc={disc}
                  baseline={showDifference ? baselineBySlot.get(disc.slot) : undefined}
                  baselineLabel={baselineDisplay}
                />
              ))}
            </div>
          </section>

          <Top10StatTable
            data={data}
            selectedRow={selectedRow}
            baselineAvailable={showDifference}
            baselineLabel={baselineDisplay}
          />
        </section>
      </div>
    </section>
  )
}

export function Top10(props: Parameters<typeof Top10Content>[0]) {
  return (
    <Top10Content
      key={`${props.data.panelScopeKey ?? ''}:${props.data.agentId ?? props.data.agentName}`}
      {...props}
    />
  )
}
