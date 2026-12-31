import { teamEquipmentSelectionErrorMessage } from './teamEquipmentSelectionFeedback'
import { TeamDiscFit } from './TeamDiscFit'
import { TeamDiscComparison } from './TeamDiscComparison'
import { useStateTransitionMotion } from '../motion/useStateTransitionMotion'
import { useSecondarySurfaceCopy } from './secondarySurfaceCopy'
import { useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import type { CoreWarehouse } from '../accounts/coreFlow'
import { teamDiscCompletion } from '../domain/teamDiscCompletion'
import type {
  TargetTeamEquipmentParameterSelection,
  TargetTeamWarehouseFitQueryResult,
} from '../application/calculationQueryContract'
import {
  equipmentParameterSelection,
  wEngineOptions,
} from '../application/equipmentParameterSelection'
import {
  isTeamDeploymentOrder,
  type TeamDeploymentOrder,
} from '../application/publicTeamDeploymentOrder'
import { preparedTeamDeployment } from '../application/preparedTeamDeployment'
import { useI18n } from '../i18n'
import { useSlidingIndicator } from '../motion/useSlidingIndicator'
import { getAgentName } from '../i18n/localizedRosterNames'
import { resolveWEngineName } from '../i18n/entityDictionary'
import type { TeamExecutionPresentation } from './teamExecutionPresentation'
import type { TeamExecutionAttributePanel } from './teamExecutionAttributePanel'
import { PublicTeamAttributeInspector } from './PublicTeamAttributeInspector'
import { PublicTeamExecutionBangbooControl } from './PublicTeamExecutionBangbooControl'
import type { TeamExecutionWorkspaceAlternate } from './TeamExecutionWorkspaceSurface'
import { substitutesForMember } from './teamExecutionWorkspaceSubstitutes'
import { TeamExecutionDiscCard } from './teamExecutionDiscCard'
import { PlayerSelect } from '../components/PlayerSelect'
import { currentTeamCultivation } from '../application/formedCultivationGaps'
import { resolveMemberMindscapeDisplay } from './teamMemberMindscapePresentation'
import { TeamLoadoutMindscapeSuggestion } from './TeamLoadoutMindscapeBadge'
import { useTeamDiscAttributeLinkage } from './useTeamDiscAttributeLinkage'
import './team-equipment-parameters.css'

/** The public browser renders only the private Query's accepted player-facing facts. */
export function PublicTeamExecutionPanel({
  view,
  attributePanelsByAgent,
  alternate,
  warehouse,
  targetTeamFit,
  onConfirmEquipmentParameters,
  onDeploymentOrderChange,
  deploymentOrder,
  playId,
  readOnly = false,
  evidence,
}: {
  view: TeamExecutionPresentation
  attributePanelsByAgent?: Record<string, TeamExecutionAttributePanel>
  alternate?: TeamExecutionWorkspaceAlternate
  warehouse: CoreWarehouse
  targetTeamFit?: TargetTeamWarehouseFitQueryResult
  onConfirmEquipmentParameters?: (selection: TargetTeamEquipmentParameterSelection) => Promise<void>
  onDeploymentOrderChange?: (order: TeamDeploymentOrder | undefined) => void
  deploymentOrder?: TeamDeploymentOrder
  playId?: string
  readOnly?: boolean
  evidence?: ReactNode
}) {
  const copy = useSecondarySurfaceCopy()
  const { locale, t } = useI18n()
  const headingId = useId()
  const [selectedMemberId, setSelectedMemberId] = useState(view.members[0]?.agentId ?? '')
  const [showWholeTeam, setShowWholeTeam] = useState(false)
  const viewToggleRef = useRef<HTMLDivElement>(null)
  const viewToggleIndicatorRef = useRef<HTMLSpanElement>(null)
  useSlidingIndicator({
    containerRef: viewToggleRef,
    indicatorRef: viewToggleIndicatorRef,
    activeSelector: 'button[aria-pressed="true"]',
    activeKey: `${locale}:${showWholeTeam ? 'team' : 'member'}`,
    axis: 'horizontal',
  })
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const selectedMember =
    view.members.find((member) => member.agentId === selectedMemberId) ?? view.members[0]

  const loadoutMotionScope = useRef<HTMLElement>(null)
  useStateTransitionMotion({
    scope: loadoutMotionScope,
    stateKey: JSON.stringify([showWholeTeam, selectedMember?.agentId]),
    target: '.team-execution__workspace',
    transition: 'result',
  })
  const memberIds = view.members.map((member) => member.agentId)
  const currentCultivation = currentTeamCultivation(memberIds, warehouse.roster)

  const {
    selectedDiscId,
    selectedAttributeKey,
    matchedAttributeKeys,
    discStatMatches,
    matchedSlots,
    handleDiscSelect,
    handleAttributeSelect,
    handleDeselect,
    memberTabProps,
    focusPendingMember,
    handleMemberTabKey,
  } = useTeamDiscAttributeLinkage(view, selectedMemberId, setSelectedMemberId)
  const expectedDiscCount = 18
  const completion = teamDiscCompletion(
    targetTeamFit?.memberIds ?? memberIds,
    view.members,
    warehouse.discs,
  )
  const actualDiscCount = completion.matchedSlots
  const selection = targetTeamFit
    ? equipmentParameterSelection({
        memberIds: targetTeamFit.memberIds,
        recommendations: targetTeamFit.equipmentRecommendations,
        effectiveParameters: targetTeamFit.effectiveEquipmentParameters,
      })
    : null
  const fittedOrder = targetTeamFit?.targetExecution.deploymentOrder
  const explicitOrder = isTeamDeploymentOrder(deploymentOrder, memberIds)
    ? deploymentOrder
    : isTeamDeploymentOrder(fittedOrder, memberIds)
      ? fittedOrder
      : undefined
  const currentOrder =
    explicitOrder ?? preparedTeamDeployment(memberIds, playId)?.order ?? memberIds
  const orderedMembers = [...new Set(currentOrder), ...memberIds].flatMap((agentId, index, all) => {
    if (all.indexOf(agentId) !== index) return []
    const member = view.members.find((item) => item.agentId === agentId)
    return member ? [member] : []
  })
  const orderedNames = currentOrder.map(getAgentName)

  useLayoutEffect(() => {
    focusPendingMember(selectedMember?.agentId)
  }, [focusPendingMember, selectedMember?.agentId, showWholeTeam])

  const apply = async (next: TargetTeamEquipmentParameterSelection) => {
    if (!onConfirmEquipmentParameters || pending || readOnly) return
    setPending(true)
    setError('')
    try {
      await onConfirmEquipmentParameters({ ...next, koledaFixedEventConditions32: undefined })
    } catch (failure) {
      setError(teamEquipmentSelectionErrorMessage(failure))
    } finally {
      setPending(false)
    }
  }

  if (!selectedMember) return null
  const engineRecommendation = targetTeamFit?.equipmentRecommendations.wEngines.find(
    (item) => item.agentId === selectedMember.agentId,
  )
  const engineOptions = engineRecommendation ? wEngineOptions(engineRecommendation) : []
  const selectedEngine = selection?.wEngines.find((item) => item.agentId === selectedMember.agentId)
  const memberDiscCount = selectedMember.discFacts.length
  return (
    <section className={`team-execution is-${view.status}`} aria-label={copy('队伍配装')}>
      <section className="team-execution__loadout" ref={loadoutMotionScope}>
        <div className="team-execution__top-rail">
          <div className="team-execution__formation">
            <div
              className="team-execution__member-strip"
              role="tablist"
              aria-label={t('teamExec.selectMemberAria')}
            >
              {orderedMembers.map((member, index) => {
                const mindscape = resolveMemberMindscapeDisplay(
                  member.agentId,
                  targetTeamFit?.formedTeamReference,
                  currentCultivation[member.agentId],
                )
                return (
                  <div className="team-execution__member-slot" key={member.agentId}>
                    <button
                      {...memberTabProps(headingId, member.agentId)}
                      aria-selected={selectedMember.agentId === member.agentId}
                      aria-controls={`${headingId}-panel`}
                      tabIndex={selectedMember.agentId === member.agentId ? 0 : -1}
                      className={selectedMember.agentId === member.agentId ? 'is-selected' : ''}
                      onKeyDown={(event) => {
                        if (handleMemberTabKey(event, orderedMembers, index))
                          setShowWholeTeam(false)
                      }}
                      onClick={() => {
                        setSelectedMemberId(member.agentId)
                        setShowWholeTeam(false)
                        handleDeselect()
                      }}
                    >
                      <span className="team-execution__member-copy">
                        <strong>{member.agentName}</strong>
                        <span>{copy('{0}号位 · {1}', [index + 1, copy(member.statusLabel)])}</span>
                        <TeamLoadoutMindscapeSuggestion display={mindscape} />
                      </span>
                    </button>
                    {substitutesForMember(member, alternate).length ? (
                      <div
                        className="team-execution__replacement"
                        aria-label={copy('{0}的替补', [member.agentName])}
                      >
                        <span>{copy('替补')}</span>
                        <div className="team-execution__replacement-list">
                          {substitutesForMember(member, alternate).map((replacement) => (
                            <button
                              key={`${replacement.targetAgentId}:${replacement.agentId}`}
                              type="button"
                              disabled={!replacement.onSelect}
                              aria-label={copy('用{0}替换{1}', [
                                replacement.agentName,
                                member.agentName,
                              ])}
                              onClick={replacement.onSelect}
                            >
                              {replacement.agentName}
                            </button>
                          ))}
                        </div>
                      </div>
                    ) : null}
                  </div>
                )
              })}
            </div>
            <div className="team-execution__deployment" aria-label={t('teamDeploy.aria')}>
              <span>
                {t('teamDeploy.current')} · {orderedNames.join(' → ')}
              </span>
              {onDeploymentOrderChange && !readOnly && currentOrder.length === 3 ? (
                <div role="group" aria-label={t('teamDeploy.controlsAria')}>
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() =>
                      onDeploymentOrderChange([currentOrder[1], currentOrder[2], currentOrder[0]])
                    }
                  >
                    {t('teamDeploy.rotateLead')}
                  </button>
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() =>
                      onDeploymentOrderChange([currentOrder[0], currentOrder[2], currentOrder[1]])
                    }
                  >
                    {t('teamDeploy.swap23')}
                  </button>
                </div>
              ) : null}
            </div>
          </div>
          <PublicTeamExecutionBangbooControl
            targetTeamFit={targetTeamFit}
            selection={selection}
            disabled={readOnly || pending || !onConfirmEquipmentParameters}
            apply={apply}
          />
        </div>
        <div
          className="team-execution__workspace"
          id={`${headingId}-panel`}
          role="tabpanel"
          aria-labelledby={`${headingId}-${selectedMember.agentId}`}
        >
          <div className="team-execution__main">
            <header className="team-execution__loadout-heading">
              <div>
                <div className="team-disc-title">
                  <h2>
                    {showWholeTeam
                      ? t('teamExec.allMembersTitle')
                      : t('teamExec.memberLoadoutTitle', { name: selectedMember.agentName })}
                  </h2>
                  {!showWholeTeam && !readOnly && onConfirmEquipmentParameters && selection && (
                    <TeamDiscFit
                      key={selectedMember.agentId + JSON.stringify(selection.discFit)}
                      agentId={selectedMember.agentId}
                      collection={
                        warehouse.roster.agents.find(
                          (a) => a.agentId === selectedMember.agentId && a.owned,
                        )?.discSetGoal
                      }
                      selection={selection}
                      disabled={pending}
                      apply={apply}
                    />
                  )}
                </div>
                <p>
                  {completion.complete
                    ? t('teamExec.progressComplete', {
                        matched: actualDiscCount,
                        total: expectedDiscCount,
                      })
                    : copy('已匹配 {0}/{1} 张驱动盘', [actualDiscCount, expectedDiscCount])}
                </p>
                {completion.complete && (
                  <TeamDiscComparison
                    members={showWholeTeam ? orderedMembers : [selectedMember]}
                    execution={targetTeamFit?.targetExecution}
                  />
                )}
              </div>
              {!showWholeTeam ? (
                <div className="team-execution__header-engine">
                  {selection && engineRecommendation ? (
                    <div className="team-execution__scheme-control team-execution__scheme-control--wengine">
                      <label>
                        <span>{copy('音擎')}</span>
                        <PlayerSelect
                          aria-label={copy('{0} 方案音擎', [selectedMember.agentName])}
                          value={selectedEngine?.engineId ?? ''}
                          disabled={readOnly || pending || !onConfirmEquipmentParameters}
                          onChange={(value) => {
                            const option = engineOptions.find((item) => item.engineId === value)
                            void apply({
                              ...selection,
                              wEngines: selection.wEngines.map((item) =>
                                item.agentId === selectedMember.agentId
                                  ? {
                                      ...item,
                                      engineId: value,
                                      level: option?.level,
                                      ascension: option?.ascension,
                                      refinement: option?.refinement ?? item.refinement,
                                    }
                                  : item,
                              ),
                            })
                          }}
                        >
                          {engineOptions.map((option) => (
                            <option key={option.engineId} value={option.engineId}>
                              {resolveWEngineName(option.engineId, option.name)}
                            </option>
                          ))}
                        </PlayerSelect>
                      </label>
                      <label>
                        <span>{copy('精炼')}</span>
                        <PlayerSelect
                          aria-label={copy('{0} 方案音擎精炼', [selectedMember.agentName])}
                          value={selectedEngine?.refinement ?? 1}
                          disabled={readOnly || pending || !onConfirmEquipmentParameters}
                          onChange={(value) =>
                            void apply({
                              ...selection,
                              wEngines: selection.wEngines.map((item) =>
                                item.agentId === selectedMember.agentId
                                  ? { ...item, refinement: Number(value) }
                                  : item,
                              ),
                            })
                          }
                        >
                          {[1, 2, 3, 4, 5].map((rank) => (
                            <option key={rank} value={rank}>
                              P{rank}
                            </option>
                          ))}
                        </PlayerSelect>
                      </label>
                    </div>
                  ) : (
                    <p>
                      {copy('音擎：')}
                      {selectedMember.suggestedWEngineLabel}
                    </p>
                  )}
                </div>
              ) : null}
              <div
                ref={viewToggleRef}
                className="team-execution__view-toggle"
                role="group"
                aria-label={t('teamExec.viewToggleAria')}
              >
                <span
                  ref={viewToggleIndicatorRef}
                  className="soda-segment-indicator"
                  aria-hidden="true"
                />
                <button
                  type="button"
                  aria-pressed={!showWholeTeam}
                  onClick={() => setShowWholeTeam(false)}
                >
                  {t('teamExec.currentMember')}
                </button>
                <button
                  type="button"
                  aria-pressed={showWholeTeam}
                  onClick={() => setShowWholeTeam(true)}
                >
                  {t('teamExec.allTeamDiscs')}
                </button>
              </div>
            </header>
            {error ? (
              <p role="alert" className="team-execution__scheme-error">
                {copy(error)}
              </p>
            ) : null}
            {view.blockers.length ? (
              <p className="team-execution__scheme-note">
                <strong>{copy('配装提示')}</strong>
                <span>
                  {view.blockers
                    .map((blocker) => copy(blocker))
                    .join(locale === 'en' ? ' · ' : '；')}
                </span>
              </p>
            ) : null}
            {evidence && completion.complete ? (
              <div className="team-execution__evidence">{evidence}</div>
            ) : null}
            {showWholeTeam ? (
              <div
                className="team-execution__all-members"
                aria-label={t('teamExec.allMembersAria')}
              >
                {orderedMembers.map((member) => (
                  <article key={member.agentId}>
                    <header>
                      <h3>{member.agentName}</h3>
                      <span>{member.suggestedWEngineLabel}</span>
                    </header>
                    <ol aria-label={t('teamExec.memberDiscsAria', { name: member.agentName })}>
                      {member.discFacts.map((disc) => (
                        <TeamExecutionDiscCard
                          key={disc.id}
                          disc={disc}
                          condensed
                          selected={selectedDiscId === disc.id}
                          statMatch={discStatMatches.get(disc)}
                          onSelect={() => handleDiscSelect(disc, member.agentId)}
                          onDeselect={handleDeselect}
                        />
                      ))}
                    </ol>
                    {member.missingDiscIds.length ? (
                      <p role="status">
                        {t('teamExec.missingDiscs', { count: member.missingDiscIds.length })}
                      </p>
                    ) : null}
                  </article>
                ))}
              </div>
            ) : (
              <article
                className="team-execution__member-workspace"
                aria-label={t('teamExec.memberWorkspaceAria', { name: selectedMember.agentName })}
              >
                <ol
                  className="team-execution__disc-slots"
                  aria-label={t('teamExec.memberDiscsAria', { name: selectedMember.agentName })}
                >
                  {selectedMember.discFacts.map((disc) => (
                    <TeamExecutionDiscCard
                      key={disc.id}
                      disc={disc}
                      selected={selectedDiscId === disc.id}
                      statMatch={discStatMatches.get(disc)}
                      onSelect={() => handleDiscSelect(disc, selectedMember.agentId)}
                      onDeselect={handleDeselect}
                    />
                  ))}
                </ol>
                {selectedMember.missingDiscIds.length ? (
                  <p role="status">
                    {t('teamExec.missingDiscs', { count: selectedMember.missingDiscIds.length })}
                  </p>
                ) : null}
                {memberDiscCount === 0 && warehouse.discs.length === 0 ? (
                  <p>{copy('当前仓库没有驱动盘记录。')}</p>
                ) : null}
              </article>
            )}
          </div>
          <PublicTeamAttributeInspector
            accountId={warehouse.accountId ?? ''}
            agentId={selectedMember.agentId}
            agentName={selectedMember.agentName}
            panel={attributePanelsByAgent?.[selectedMember.agentId] ?? null}
            matchedAttributeKeys={matchedAttributeKeys}
            selectedAttributeKey={selectedAttributeKey}
            matchedSlots={matchedSlots}
            onSelectAttribute={handleAttributeSelect}
            onDeselectAttribute={handleDeselect}
          />
        </div>
      </section>
    </section>
  )
}
