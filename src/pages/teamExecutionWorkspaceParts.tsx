import { BuildGoalSwitch } from '../components/BuildGoalSwitch'
import { useTeamPanelGoal } from './useTeamPanelGoal'
import { TeamExecutionGraduationReference } from './TeamExecutionGraduationReference'
import { useSecondarySurfaceCopy } from './secondarySurfaceCopy'
import { TeamExecutionAttributeTable } from './TeamExecutionAttributeTable'
import { useRef, type ReactNode } from 'react'
import { useSlidingIndicator } from '../motion/useSlidingIndicator'
import { useI18n } from '../i18n'
import { visibleTeamAttributeRows } from './teamExecutionAttributeRows'
import type { CoreWarehouse } from '../accounts/coreFlow'
import { VisualEntityImage } from '../components/VisualEntityImage'
import type { CandidateWarehouseConstraint } from '../gameDataPacks/candidateWarehouseConstraints'
import {
  incompleteTeamLoadoutMessage,
  isIncompleteTeamDiscReason,
  playerFacingExecutionBlocker,
} from '@soda/team-execution-blocker-presentation'
import type { TeamExecutionAttributePanel } from './teamExecutionAttributePanel'
import { panelAdviceEnglish } from '../i18n/panelAdvice'
import {
  playerFacingTeamSchemeNote,
  teamAttackSupportMessage,
  teamPlanStatsMessage,
} from './teamExecutionPlayerText'

export { TeamExecutionDiscCard } from './teamExecutionDiscCard'
export { SavedPlanExecutionRefreshStatus } from './SavedPlanExecutionRefreshStatus'

export type TeamExecutionSelectedMember = ReturnType<
  typeof import('./teamExecutionPresentation').presentTeamExecution
>['members'][number]

export function MissingTeamDiscsNotice({ count }: { count: number }) {
  const { t } = useI18n()
  return count ? (
    <p className="team-execution__disc-missing" role="status">
      {t('teamExec.missingDiscs', { count })}
    </p>
  ) : null
}

export function TeamMemberVisual({
  agentId,
  name,
  className,
}: {
  agentId: string
  name: string
  className?: string
}) {
  return (
    <VisualEntityImage
      className={className}
      entityId={agentId}
      entityType="agent"
      name={name}
      slotId="agent.square-avatar"
      consumer="box.team-workspace"
    />
  )
}

export function WEngineVisual({
  engineId,
  name,
  className,
}: {
  engineId: string | null
  name: string
  className?: string
}) {
  if (!engineId) {
    return (
      <span
        aria-hidden="true"
        className={`team-execution__equipment-fallback ${className ?? ''}`}
      />
    )
  }
  return (
    <VisualEntityImage
      className={className}
      entityId={engineId}
      entityType="wengine"
      name={name}
      slotId="wengine.equipment-icon"
      consumer="box.team-workspace"
    />
  )
}

export function TeamExecutionLoadoutSummary({
  view,
  selectedMember,
  schemeWEngineControl,
  schemeDegradeReasons = [],
  hideEngine = false,
}: {
  view: ReturnType<typeof import('./teamExecutionPresentation').presentTeamExecution>
  selectedMember: TeamExecutionSelectedMember
  warehouse: CoreWarehouse
  onRosterChange: (roster: CoreWarehouse['roster']) => void
  readOnly?: boolean
  schemeWEngineControl?: ReactNode
  hideEngine?: boolean
  schemeDegradeReasons?: readonly string[]
  discRecommendation?: CandidateWarehouseConstraint | null
}) {
  const { locale, t } = useI18n()
  const hasCompleteTeamLoadout = view.members.every(
    (member) => member.discFacts.length === 6 && member.missingDiscIds.length === 0,
  )
  const blockers = view.blockers.filter(
    (blocker) => hasCompleteTeamLoadout || blocker !== incompleteTeamLoadoutMessage,
  )
  const degradeReasons = [
    ...new Set(
      schemeDegradeReasons
        .filter((reason) => hasCompleteTeamLoadout || !isIncompleteTeamDiscReason(reason))
        .map((reason) => playerFacingTeamSchemeNote(playerFacingExecutionBlocker(reason))),
    ),
  ].filter(Boolean)
  const notes = [
    ...new Set([
      ...blockers.map((reason) => playerFacingTeamSchemeNote(playerFacingExecutionBlocker(reason))),
      ...degradeReasons,
    ]),
  ].filter(Boolean)
  if (hideEngine && !notes.length) return null
  return (
    <section
      className="team-execution__loadout-summary"
      aria-label={t('teamExec.loadoutSummaryAria', { name: selectedMember.agentName })}
    >
      {!hideEngine ? (
        <>
          <div className="team-execution__summary-engine team-execution__engine-row">
            <div className="team-execution__engine-choice">
              {schemeWEngineControl ?? (
                <>
                  <WEngineVisual
                    className="team-execution__summary-engine-visual"
                    engineId={selectedMember.suggestedWEngineId}
                    name={selectedMember.suggestedWEngineLabel}
                  />
                  <span>
                    {t('teamExec.enginePrefix', { label: selectedMember.suggestedWEngineLabel })}
                  </span>
                </>
              )}
            </div>
          </div>
        </>
      ) : null}
      <div className="team-execution__summary-followup">
        {notes.length ? (
          <p className="team-execution__scheme-note">
            <span>
              {locale === 'en' ? notes.map(panelAdviceEnglish).join(' ') : notes.join('；')}
            </span>
          </p>
        ) : null}
      </div>
    </section>
  )
}

export function TeamExecutionAttributeInspector({
  selectedMember,
  attributePanel: originalPanel,
  accountId,
  matchedAttributeKeys,
  selectedAttributeKey,
  matchedSlots,
  onSelectAttribute,
  onDeselectAttribute,
}: {
  selectedMember: TeamExecutionSelectedMember
  attributePanel: TeamExecutionAttributePanel | null
  accountId?: string
  matchedAttributeKeys?: ReadonlySet<string>
  selectedAttributeKey?: string | null
  matchedSlots?: readonly number[]
  onSelectAttribute?: (keyOrLabel: string) => void
  onDeselectAttribute?: () => void
}) {
  const { t } = useI18n()
  const copy = useSecondarySurfaceCopy()
  const {
    panel: attributePanel,
    canSwitch,
    ready,
  } = useTeamPanelGoal(originalPanel, selectedMember.agentId)
  const hasCompleteSuggestedLoadout =
    selectedMember.discFacts.length === 6 && selectedMember.missingDiscIds.length === 0
  const availableRows =
    hasCompleteSuggestedLoadout || !attributePanel
      ? (attributePanel?.rows ?? [])
      : attributePanel.rows.filter(
          (row) =>
            row.outOfCombatStatus !== 'missing' ||
            row.currentStatus !== 'missing' ||
            row.targetStatus !== 'missing' ||
            row.contribution !== '无可证副词条',
        )
  const rows = visibleTeamAttributeRows(availableRows)
  const currentColumn =
    attributePanel?.source.current.status === 'exact'
      ? t('teamExec.colAfterPlan')
      : t('teamExec.colDiscContrib')
  const showAccountColumn = rows.some((row) => row.outOfCombatStatus !== 'missing')
  const showTargetColumn = rows.some((row) => row.targetStatus !== 'missing')
  const outOfCombatColumn =
    attributePanel?.source.outOfCombat.status === 'exact'
      ? t('teamExec.colOutAccount')
      : attributePanel?.source.outOfCombat.status === 'baseline'
        ? t('teamExec.colOutBaseline')
        : attributePanel?.source.outOfCombat.wEngineId
          ? t('teamExec.colOutPlain')
          : t('teamExec.colOutNoEngine')
  return (
    <aside className="team-execution__inspector" aria-label={t('teamExec.inspectorAria')}>
      <header className="team-execution__attribute-heading">
        <TeamMemberVisual
          agentId={selectedMember.agentId}
          className="team-execution__panel-avatar"
          name={selectedMember.agentName}
        />
        <div>
          <p className="team-execution__panel-kicker">{t('teamExec.inspectorKicker')}</p>
          <h3>{t('teamExec.inspectorTitle')}</h3>
        </div>
        <div className="team-execution__attribute-actions">
          {canSwitch && selectedMember.agentId ? (
            <BuildGoalSwitch agentId={selectedMember.agentId} />
          ) : null}
          {attributePanel ? (
            <TeamExecutionGraduationReference
              ready={ready}
              panel={attributePanel}
              identity={`${accountId ?? ''}:${selectedMember.agentId}`}
            />
          ) : null}
        </div>
      </header>
      {attributePanel && rows.length > 0 ? (
        <div className="team-execution__attribute-notes" role="status">
          {hasCompleteSuggestedLoadout &&
          attributePanel.source.outOfCombat.status === 'missing' &&
          !(
            attributePanel.source.outOfCombat.discIds.length < 6 &&
            attributePanel.source.current.status === 'exact'
          ) ? (
            <p>
              {attributePanel.source.outOfCombat.discIds.length < 6
                ? t('teamExec.incompleteDiscsNote', {
                    count: attributePanel.source.outOfCombat.discIds.length,
                  })
                : !attributePanel.source.outOfCombat.wEngineId
                  ? t('teamExec.noEngineNote')
                  : t('teamExec.panelUnavailable')}
            </p>
          ) : null}
          {!showTargetColumn ? <p>{t('teamExec.noTargetNote')}</p> : null}
          {hasCompleteSuggestedLoadout && attributePanel.source.current.status === 'missing' ? (
            <p>{t(teamPlanStatsMessage(attributePanel.source.current))}</p>
          ) : null}
        </div>
      ) : null}
      {attributePanel ? (
        <>
          {attributePanel.attackSupport ? (
            <p className="team-execution__attribute-notes">
              {copy('入场攻击支援：')}
              {attributePanel.attackSupport.suggested.status === 'supported'
                ? copy('全队 +{0} 攻击力{1}（不计入初始面板）', [
                    Math.round(attributePanel.attackSupport.suggested.value!),
                    attributePanel.attackSupport.delta !== null
                      ? copy('（较当前{0}）', [
                          `${attributePanel.attackSupport.delta >= 0 ? '+' : ''}${Math.round(attributePanel.attackSupport.delta)}`,
                        ])
                      : '',
                  ])
                : t(teamAttackSupportMessage(attributePanel.attackSupport.suggested))}
            </p>
          ) : null}
          <TeamExecutionAttributeTable
            rows={rows}
            label={t('teamExec.inspectorTableAria', { name: selectedMember.agentName })}
            accountLabel={outOfCombatColumn}
            proposedLabel={currentColumn}
            hasFinalPanel={attributePanel.source.current.status === 'exact'}
            showAccount={showAccountColumn}
            matchedKeys={matchedAttributeKeys}
            selectedKey={selectedAttributeKey}
            matchedSlots={matchedSlots}
            onSelectRow={onSelectAttribute}
            onDeselect={onDeselectAttribute}
          />
        </>
      ) : !attributePanel ? (
        <p className="team-execution__attribute-unavailable">{t('teamExec.noMemberPlan')}</p>
      ) : null}
    </aside>
  )
}

export function TeamExecutionViewToggle({
  activeView,
  activeKey,
  expectedDiscCount,
  onSelectMemberView,
  onSelectTeamView,
}: {
  activeView: 'member' | 'team'
  activeKey: string
  expectedDiscCount: number
  onSelectMemberView: () => void
  onSelectTeamView: () => void
}) {
  const copy = useSecondarySurfaceCopy()
  const containerRef = useRef<HTMLDivElement>(null)
  const indicatorRef = useRef<HTMLSpanElement>(null)
  useSlidingIndicator({
    containerRef,
    indicatorRef,
    activeSelector: 'button[aria-pressed="true"]',
    activeKey,
    axis: 'horizontal',
  })
  return (
    <div
      ref={containerRef}
      className="team-execution__view-toggle"
      role="group"
      aria-label={copy('完整配装视图')}
    >
      <span ref={indicatorRef} className="soda-segment-indicator" aria-hidden="true" />
      <button type="button" aria-pressed={activeView === 'member'} onClick={onSelectMemberView}>
        {copy('当前角色')}
      </button>
      <button type="button" aria-pressed={activeView === 'team'} onClick={onSelectTeamView}>
        {copy('全队驱动盘')}
        <span aria-hidden="true"> · {copy('{0}槽', [expectedDiscCount])}</span>
      </button>
    </div>
  )
}

export function TeamExecutionStaticWEngine({ member }: { member: TeamExecutionSelectedMember }) {
  const { t } = useI18n()
  return (
    <div className="team-execution__scheme-control team-execution__scheme-control--wengine team-execution__scheme-control--static">
      <WEngineVisual
        className="team-execution__scheme-image"
        engineId={member.suggestedWEngineId}
        name={member.suggestedWEngineLabel}
      />
      <span
        className="team-execution__scheme-static-copy"
        aria-label={t('teamExec.memberEngineAria', {
          name: member.agentName,
        })}
      >
        <small>{t('teamExec.wEngineLabel')}</small>
        <strong>{member.suggestedWEngineLabel}</strong>
      </span>
    </div>
  )
}
