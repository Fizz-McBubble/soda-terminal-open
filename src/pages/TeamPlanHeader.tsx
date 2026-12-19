import { SavedEditProgress } from './optimizer/SavedEditScope'
import { useSavedEdit } from './optimizer/useSavedEdit'
import { useSecondarySurfaceCopy } from './secondarySurfaceCopy'
import { PlayerSelect } from '../components/PlayerSelect'
import { ExplanationPopover } from '../components/ExplanationPopover'
import type { teamPlanBuildDirections } from './teamPlanBuildDirections'
import type { RefObject } from 'react'
import { localizedRosterTitle } from './teamLoadoutI18n'
import { useI18n } from '../i18n'
import type { TeamExecutionPresentation } from './teamExecutionPresentation'
import type { DecisionTeamViewModel } from './teamLoadoutDecisionViewModel'
import { TeamPlanHeaderIdentity } from './TeamPlanHeaderIdentity'

type TeamPlanHeaderProps = {
  buildSelectionControl?: import('react').ReactNode
  deleteAction?: import('react').ReactNode
  comparisonScenarioControl?: import('react').ReactNode
  standardReferenceControl?: import('react').ReactNode
  team: DecisionTeamViewModel
  displayOrder: readonly string[]
  executionPresentation: TeamExecutionPresentation | null
  headingRef: RefObject<HTMLHeadingElement | null>
  backButtonRef: RefObject<HTMLButtonElement | null>
  readOnly: boolean
  savedPlanState?: 'saved' | 'stale' | 'refreshing'
  usingRemainingBox?: boolean
  teamRatingLabel?: string
  transitionNotice?: import('react').ReactNode
  onBack: () => void
  onReanalyze: () => void
  onSave: () => void
}

/**
 * The routed team workspace owns this header so the accepted Golden surface
 * stays independent of the legacy agent-plan editor below it.
 */
export function TeamPlanHeader({
  buildSelectionControl,
  deleteAction,
  comparisonScenarioControl,
  standardReferenceControl,
  team,
  displayOrder,
  executionPresentation,
  headingRef,
  backButtonRef,
  readOnly,
  savedPlanState,
  usingRemainingBox = false,
  teamRatingLabel,
  transitionNotice,
  onBack,
  onReanalyze,
  onSave,
}: TeamPlanHeaderProps) {
  const edit = useSavedEdit()
  const { locale, t } = useI18n()
  const copy = useSecondarySurfaceCopy()
  return (
    <header className="optimizer-plan__team-heading">
      <TeamPlanHeaderIdentity
        title={savedPlanState ? team.title : localizedRosterTitle(team.title, displayOrder)}
        headingRef={headingRef}
        backButtonRef={backButtonRef}
        teamRatingLabel={teamRatingLabel}
        transitionNotice={transitionNotice}
        onBack={onBack}
      />
      <div className="optimizer-plan__team-actions">
        {edit?.active && savedPlanState ? (
          <SavedEditProgress />
        ) : (
          <>
            {buildSelectionControl}
            {comparisonScenarioControl}
            {standardReferenceControl}
            {usingRemainingBox ? (
              <span className="f5v-remaining-box-badge">{t('planHeader.anotherTeam')}</span>
            ) : null}
            {savedPlanState && savedPlanState !== 'stale' ? (
              <span className="optimizer-plan__stale-state">
                {savedPlanState === 'saved'
                  ? t('planHeader.savedLoadout')
                  : t('planHeader.updatingLoadout')}
              </span>
            ) : null}
            {executionPresentation &&
            !savedPlanState &&
            executionPresentation.status !== 'adjust' ? (
              <span
                className={`optimizer-plan__execution-state is-${executionPresentation.status}`}
              >
                {copy(executionPresentation.statusLabel)}
              </span>
            ) : null}
            <button
              className="button button--secondary"
              type="button"
              onClick={edit && savedPlanState ? () => edit.set(true) : onReanalyze}
            >
              {t('planHeader.rematch')}
            </button>
            <button
              className="button button--primary primary-action"
              type="button"
              aria-label={t('planHeader.saveCurrentAria')}
              title={
                readOnly
                  ? locale === 'en'
                    ? 'Read-only view. Rematch to save changes.'
                    : '当前为只读状态，重新搭配后可保存'
                  : undefined
              }
              disabled={readOnly}
              onClick={onSave}
            >
              {t('planHeader.saveCurrent')}
            </button>
            {deleteAction}
          </>
        )}
      </div>
    </header>
  )
}

type TeamPlanBuildDirection = ReturnType<typeof teamPlanBuildDirections>[number]
type BuildTrials = ReturnType<typeof import('./useWarehouseBuildPair').useWarehouseBuilds>

export function TeamPlanBuildSelector({
  buildDirections,
  selection,
  trials,
  best,
  comparingBuilds,
  discChanges,
  disabled,
  onSelect,
}: {
  buildDirections: TeamPlanBuildDirection[]
  selection?: Pick<TeamPlanBuildDirection, 'agentId' | 'directionId'>
  comparingBuilds?: boolean
  trials: BuildTrials['trials']
  best?: BuildTrials['best']
  discChanges?: string | null
  disabled: boolean
  onSelect: (direction: TeamPlanBuildDirection | undefined) => void
}) {
  const copy = useSecondarySurfaceCopy()
  const { locale } = useI18n()
  const en = locale === 'en'
  const activeDirection = buildDirections.find(
    ({ agentId, directionId }) =>
      selection?.agentId === agentId && selection.directionId === directionId,
  )
  const selected = trials.find((row) => row.option === activeDirection)
  const fact = selection ? selected : best
  const comparison = fact?.comparison
  const positive = comparison?.winner === 'candidate'
  const label = positive ? fact?.option.label : copy('推荐配装')
  const prefix = (positive && selected) || (!positive && !selection) ? '' : label + ' · '
  const unavailable = new Set(trials.filter((row) => row.failure).map((row) => row.option))
  const missing =
    !selection && trials.length && trials.every((row) => row.failure) ? trials[0]?.failure : null
  const status = comparingBuilds
    ? en
      ? 'Comparing builds…'
      : '对比配装中…'
    : missing ||
      (!comparison || comparison.winner === 'unknown'
        ? null
        : comparison.winner === 'tie'
          ? comparison.difference === null
            ? en
              ? 'Same benchmark'
              : '同条件持平'
            : en
              ? 'Equal rolls'
              : '有效词条持平'
          : comparison.difference === null
            ? label + (en ? ' leads this benchmark' : '同条件更优')
            : prefix + (en ? 'Effective rolls +' : '有效词条 +') + Math.abs(comparison.difference))
  return buildDirections.length > 0 || selection ? (
    <>
      {status && (
        <span role="status" className="optimizer-plan__transition-notice">
          {status}
        </span>
      )}
      <PlayerSelect
        aria-label={copy('队伍配装方案')}
        value={
          activeDirection
            ? String(buildDirections.indexOf(activeDirection))
            : selection
              ? 'previous'
              : ''
        }
        onChange={(value) => {
          onSelect(value === '' ? undefined : buildDirections[Number(value)])
        }}
        disabled={disabled}
      >
        <option value="">{copy('推荐配装')}</option>
        {!activeDirection && selection ? (
          <option value="previous" disabled>
            {copy('当前配装')}
          </option>
        ) : null}
        {buildDirections.map(({ agentId, directionId, label }, index) => (
          <option
            key={agentId + ':' + directionId}
            value={index}
            disabled={unavailable.has(buildDirections[index]!)}
          >
            {copy(label)}
            {unavailable.has(buildDirections[index]!) ? (en ? ' · Missing discs' : ' · 缺盘') : ''}
          </option>
        ))}
      </PlayerSelect>
      {activeDirection && (activeDirection.note || discChanges) ? (
        <ExplanationPopover label={copy('配装说明')} title={copy('配装说明')}>
          {discChanges && <p>{discChanges}</p>}
          {activeDirection.note && <p>{copy(activeDirection.note)}</p>}
        </ExplanationPopover>
      ) : null}
    </>
  ) : null
}
