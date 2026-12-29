import { useSlidingIndicator } from '../motion/useSlidingIndicator'
import { DiscPositionSignal } from '../components/SodaPlatter'
import { SodaFoam } from '../components/SodaFoam'
import { SodaOrbit } from '../components/SodaOrbit'
import { TeamDiscFit } from './TeamDiscFit'
import { TeamDiscComparison } from './TeamDiscComparison'
import { useSavedEdit } from './optimizer/useSavedEdit'
import { useTeamExecutionProgress, executionBuildConditions } from './useTeamExecutionProgress'

import { SquadShareButton } from '../components/share/SquadShareButton'
import type { TeamExecutionWorkspaceSurfaceProps } from './teamExecutionWorkspaceTypes'
import { teamEquipmentSelectionErrorMessage } from './teamEquipmentSelectionFeedback'
import { useId, useLayoutEffect, useRef, useState } from 'react'
import { useI18n } from '../i18n'
import type { TargetTeamEquipmentParameterSelection } from '../application/calculationQueryContract'
import { VisualEntityImage } from '../components/VisualEntityImage'
import { TeamDeploymentControl } from './TeamDeploymentControl'
import { playerFacingBangbooLabel } from '../application/playerFacingLabels'
import { currentTeamCultivation } from '../application/formedCultivationGaps'
import { TeamExecutionMemberStrip } from './TeamExecutionMemberStrip'
import { createTeamExecutionAttributePanel } from './teamExecutionAttributePanel'

import { resolveAgentElement } from '../application/agentElementAtmosphere'
import { useStateTransitionMotion } from '../motion/useStateTransitionMotion'
import {
  TeamExecutionAttributeInspector,
  TeamExecutionDiscCard,
  TeamExecutionLoadoutSummary,
  TeamExecutionViewToggle,
  TeamExecutionStaticWEngine,
  MissingTeamDiscsNotice,
} from './teamExecutionWorkspaceParts'
import { TeamExecutionAllMembersView } from './TeamExecutionAllMembersView'
import {
  equipmentParameterSelection,
  TeamSchemeBangbooControl,
  TeamSchemeWEngineControl,
} from './TeamEquipmentParameterForm'
import { useTeamDiscAttributeLinkage } from './useTeamDiscAttributeLinkage'
import './team-loadout-reference-badges.css'
import './team-loadout-execution.visual.css'

// Vary the spacing and phase without a per-frame render or a random hydration mismatch.
const sceneBubbles = [
  [1, 25],
  [4, 69],
  [9, 22],
  [17, 8],
  [20, 50],
  [23, 14],
  [38, 43],
  [47, 25],
  [58, 35],
  [69, 28],
  [3, 12],
  [8, 44],
  [19, 15],
  [71, 10],
  [14, 41],
  [2, 25],
].map(([position, diameter], i) => (
  <i
    key={position}
    style={{
      left: `${position}%`,
      width: diameter,
      animationDuration: `${11 + ((i * 3) % 8)}s`,
      animationDelay: `-${(i * 5) % 12}s`,
    }}
  />
))

export function TeamExecutionWorkspaceSurface({
  view,
  bangbooId,
  warehouse,
  alternate,
  execution,
  playId,
  onRosterChange,
  targetTeamFit,
  savedPotentialByAgentId,
  discRecommendations,
  onConfirmEquipmentParameters,
  onDeploymentOrderChange,
  evidence,
  readOnly = false,
}: TeamExecutionWorkspaceSurfaceProps) {
  const { t } = useI18n()
  const savedSnapshot = Boolean(useSavedEdit() && !targetTeamFit)
  const [selectedMemberId, setSelectedMemberId] = useState(view.members[0]?.agentId ?? '')
  const [loadoutView, setLoadoutView] = useState<'member' | 'team'>('member')
  const [equipmentPending, setEquipmentPending] = useState(false)
  const [equipmentError, setEquipmentError] = useState('')
  const loadoutHeadingRef = useRef<HTMLHeadingElement>(null)
  const loadoutMotionScope = useRef<HTMLElement>(null)
  const headingId = useId()
  const descriptionId = useId()
  const previousLoadoutView = useRef(loadoutView)
  const selectedMember =
    view.members.find((member) => member.agentId === selectedMemberId) ?? view.members[0]

  const linkage = useTeamDiscAttributeLinkage(view, selectedMemberId, setSelectedMemberId)
  const {
    focusPendingMember,
    selectedDiscId,
    selectedAttributeKey,
    matchedAttributeKeys,
    isDiscHighlighted,
    handleDiscSelect,
    handleAttributeSelect,
    handleDeselect,
  } = linkage
  const currentCultivation = currentTeamCultivation(
    view.members.map((member) => member.agentId),
    warehouse.roster,
  )
  const selectedExecutionMember = execution?.members.find(
    (member) => member.agentId === selectedMember?.agentId,
  )
  const selectedAccountAgent = warehouse.roster.agents.find(
    (agent) => agent.agentId === selectedMember?.agentId,
  )
  const bangbooLabel = bangbooId ? playerFacingBangbooLabel(bangbooId) : t('teamExec.notRecorded')
  const bangbooStarLabel = execution?.bangbooStar
    ? t('teamExec.starSuffix', { star: execution.bangbooStar })
    : ''
  const memberIds = view.members.map((member) => member.agentId)
  const { expectedDiscCount, hasCompleteTeamLoadout, loadoutProgressLabel } =
    useTeamExecutionProgress(view, warehouse, targetTeamFit, memberIds)
  const schemeSelection = targetTeamFit
    ? equipmentParameterSelection({
        memberIds: targetTeamFit.memberIds,
        recommendations: targetTeamFit.equipmentRecommendations,
        effectiveParameters: targetTeamFit.effectiveEquipmentParameters,
      })
    : null
  const applyEquipmentSelection = (selection: TargetTeamEquipmentParameterSelection) => {
    if (!onConfirmEquipmentParameters || equipmentPending) return
    setEquipmentPending(true)
    setEquipmentError('')
    void onConfirmEquipmentParameters(selection)
      .catch((error: unknown) => setEquipmentError(teamEquipmentSelectionErrorMessage(error)))
      .finally(() => setEquipmentPending(false))
  }
  const applyEquipmentEdit = (selection: TargetTeamEquipmentParameterSelection) =>
    applyEquipmentSelection({ ...selection, koledaFixedEventConditions32: undefined })
  const attributePanel =
    selectedExecutionMember && selectedAccountAgent
      ? createTeamExecutionAttributePanel({
          agent: selectedAccountAgent,
          member: selectedExecutionMember,
          equippedDiscIds: readOnly ? (selectedAccountAgent.equippedDiscIds ?? []) : undefined,
          discs: warehouse.discs,
          wEngines: warehouse.roster.wEngines,
          memberIds: memberIds,
          buildDirectionConditions: executionBuildConditions(
            { warehouse, targetTeamFit, savedPotentialByAgentId },
            memberIds,
          ),
        })
      : null
  const sceneRef = useRef<HTMLDivElement>(null)
  const discFinderRef = useRef<HTMLSpanElement>(null)
  const currentSlot = selectedMember?.discFacts.find((disc) => disc.id === selectedDiscId)?.slot
  useSlidingIndicator({
    containerRef: sceneRef,
    indicatorRef: discFinderRef,
    activeSelector: '.team-execution__disc-slots > .is-selected',
    activeKey: `${loadoutView}:${selectedMember?.agentId}:${selectedDiscId}`,
    axis: 'both',
    enabled: loadoutView === 'member',
  })
  useStateTransitionMotion({
    scope: loadoutMotionScope,
    stateKey: `${loadoutView}:${selectedMember?.agentId ?? 'empty'}:${selectedMember?.discFacts.map((disc) => disc.id).join('|') ?? ''}`,
    target: '.team-execution__workspace',
    enabled: !equipmentPending,
    transition: 'result',
  })
  useLayoutEffect(() => {
    if (
      !focusPendingMember(selectedMember?.agentId) &&
      previousLoadoutView.current !== loadoutView
    ) {
      loadoutHeadingRef.current?.focus()
    }
    previousLoadoutView.current = loadoutView
  }, [focusPendingMember, selectedMember?.agentId, loadoutView])
  const shareTeam = (
    <SquadShareButton
      view={view}
      bangbooId={bangbooId}
      bangbooLabel={bangbooLabel}
      execution={execution}
      schemeSelection={schemeSelection}
      equipmentPending={equipmentPending}
    />
  )
  if (!selectedMember) return null
  const discComparison = hasCompleteTeamLoadout && (
    <TeamDiscComparison
      members={loadoutView === 'team' ? view.members : [selectedMember]}
      execution={execution}
      snapshot={savedSnapshot}
    />
  )
  return (
    <section className={`team-execution is-${view.status}`} aria-labelledby={headingId}>
      <section className="team-execution__loadout" ref={loadoutMotionScope}>
        <div className="team-scene__bubbles" aria-hidden="true">
          {sceneBubbles}
        </div>
        <div className="team-execution__top-rail">
          <div className="team-execution__formation">
            <TeamExecutionMemberStrip
              view={view}
              alternate={alternate}
              targetTeamFit={targetTeamFit}
              headingId={headingId}
              selectedMemberId={selectedMember.agentId}
              currentCultivation={currentCultivation}
              linkage={linkage}
              onShowMember={() => setLoadoutView('member')}
              onSelectMember={(agentId) => {
                setSelectedMemberId(agentId)
                setLoadoutView('member')
                handleDeselect()
              }}
            />
            <TeamDeploymentControl
              memberIds={view.members.map((member) => member.agentId)}
              customOrder={execution?.deploymentOrder}
              playId={playId}
              disabled={readOnly || equipmentPending}
              onChange={onDeploymentOrderChange}
            />
          </div>
          <div
            className="team-execution__bangboo"
            aria-label={t('teamExec.bangbooAria', { label: bangbooLabel, star: bangbooStarLabel })}
          >
            {bangbooId && targetTeamFit && schemeSelection ? (
              <TeamSchemeBangbooControl
                recommendations={targetTeamFit.equipmentRecommendations}
                selection={schemeSelection}
                pending={equipmentPending || !onConfirmEquipmentParameters}
                onChange={applyEquipmentEdit}
              />
            ) : (
              <div className="team-execution__scheme-control team-execution__scheme-control--bangboo team-execution__scheme-control--static">
                {bangbooId && (
                  <VisualEntityImage
                    className="team-execution__scheme-image"
                    entityId={bangbooId}
                    entityType="bangboo"
                    name={bangbooLabel}
                    slotId="bangboo.team-icon"
                    consumer="box.team-workspace"
                  />
                )}
                <span className="team-execution__scheme-static-copy">
                  <small>{t('teamExec.bangbooLabel')}</small>
                  <strong>{bangbooLabel}</strong>
                </span>
                <span className="team-execution__scheme-static-meta">
                  {bangbooId
                    ? bangbooStarLabel.replace(/^ · /, '') || t('teamExec.starUnrecorded')
                    : ''}
                </span>
              </div>
            )}
          </div>
        </div>
        <div
          className="team-execution__workspace"
          id={`${headingId}-panel`}
          role="tabpanel"
          aria-labelledby={`${headingId}-${selectedMember.agentId}`}
        >
          {loadoutView === 'member' ? (
            <article
              className="team-execution__member-workspace"
              data-agent-element={resolveAgentElement(
                selectedMember.agentId,
                selectedMember.agentName,
              )}
              aria-label={t('teamExec.memberWorkspaceAria', { name: selectedMember.agentName })}
            >
              <header className="team-execution__loadout-heading">
                <div>
                  <div className="team-disc-title">
                    <h2 ref={loadoutHeadingRef} id={headingId} tabIndex={-1}>
                      {t('teamExec.memberLoadoutTitle', { name: selectedMember.agentName })}
                    </h2>
                    {!readOnly && onConfirmEquipmentParameters && schemeSelection && (
                      <TeamDiscFit
                        key={selectedMember.agentId + JSON.stringify(schemeSelection.discFit)}
                        agentId={selectedMember.agentId}
                        collection={
                          selectedAccountAgent?.owned ? selectedAccountAgent.discSetGoal : undefined
                        }
                        selection={schemeSelection}
                        disabled={equipmentPending}
                        apply={applyEquipmentEdit}
                      />
                    )}
                    {selectedMember.discFacts.length > 0 && (
                      <DiscPositionSignal slots={currentSlot ? [currentSlot] : []} />
                    )}
                  </div>
                  <div className="team-execution__heading-meta">
                    {discComparison}
                    {hasCompleteTeamLoadout ? null : (
                      <p id={descriptionId}>{loadoutProgressLabel}</p>
                    )}
                    <TeamExecutionLoadoutSummary
                      key={selectedMember.agentId}
                      selectedMember={selectedMember}
                      view={view}
                      warehouse={warehouse}
                      onRosterChange={onRosterChange ?? (() => undefined)}
                      readOnly={readOnly}
                      discRecommendation={
                        (targetTeamFit?.buildIntent.recommendations ?? discRecommendations)?.find(
                          (item) => item.agentId === selectedMember.agentId,
                        )?.constraint
                      }
                      hideEngine
                      schemeDegradeReasons={
                        targetTeamFit?.warehousePlan.loadouts.find(
                          (loadout) => loadout.agentId === selectedMember.agentId,
                        )?.degradeReasons.length
                          ? [
                              ...new Set(
                                targetTeamFit.warehousePlan.loadouts.find(
                                  (loadout) => loadout.agentId === selectedMember.agentId,
                                )?.degradeReasons,
                              ),
                            ]
                          : []
                      }
                    />
                  </div>
                </div>
                <div className="team-execution__header-engine">
                  {bangbooId && targetTeamFit && schemeSelection ? (
                    <TeamSchemeWEngineControl
                      agentId={selectedMember.agentId}
                      recommendations={targetTeamFit.equipmentRecommendations}
                      selection={schemeSelection}
                      pending={equipmentPending || !onConfirmEquipmentParameters}
                      onChange={applyEquipmentEdit}
                    />
                  ) : (
                    <TeamExecutionStaticWEngine member={selectedMember} />
                  )}
                </div>
                <div className="soda-squad-actions">
                  {shareTeam}
                  <TeamExecutionViewToggle
                    activeView="member"
                    activeKey={`${loadoutView}:${selectedMember.agentId}`}
                    expectedDiscCount={expectedDiscCount}
                    onSelectMemberView={() => setLoadoutView('member')}
                    onSelectTeamView={() => setLoadoutView('team')}
                  />
                </div>
              </header>
              {evidence && hasCompleteTeamLoadout ? (
                <div className="team-execution__evidence">{evidence}</div>
              ) : null}
              {equipmentError ? (
                <p className="team-execution__scheme-error" role="alert">
                  {equipmentError}
                </p>
              ) : null}
              {selectedMember.discFacts.length > 0 ? (
                <div className="team-scene-layout" ref={sceneRef}>
                  <span ref={discFinderRef} className="disc-finder" aria-hidden="true" />
                  <div className="team-scene" aria-hidden="true">
                    <SodaOrbit key={selectedMember.agentId} slot={currentSlot} />
                    <VisualEntityImage
                      className="team-scene__art"
                      entityType="agent"
                      entityId={selectedMember.agentId}
                      name={selectedMember.agentName}
                      slotId="agent.team-scene"
                      consumer="box.team-workspace"
                    />
                    <SodaFoam />
                    <div className="team-scene__ink">
                      <span className="team-scene__index">
                        {[1, 2, 3, 4, 5, 6].map((slot) => (
                          <i key={slot} data-active={currentSlot === slot || undefined} />
                        ))}
                      </span>
                      <b>{selectedMember.agentName}</b>
                    </div>
                  </div>
                  <ol
                    className="team-execution__disc-slots"
                    aria-label={t('teamExec.memberDiscsAria', { name: selectedMember.agentName })}
                  >
                    {selectedMember.discFacts.map((disc) => (
                      <TeamExecutionDiscCard
                        disc={disc}
                        key={disc.id}
                        selected={selectedDiscId === disc.id}
                        highlighted={isDiscHighlighted(disc, selectedMember.agentId)}
                        onSelect={() => handleDiscSelect(disc, selectedMember.agentId)}
                        onDeselect={handleDeselect}
                      />
                    ))}
                  </ol>
                </div>
              ) : null}
              <MissingTeamDiscsNotice count={selectedMember.missingDiscIds.length} />
            </article>
          ) : (
            <TeamExecutionAllMembersView
              discComparison={discComparison}
              shareTeam={shareTeam}
              view={view}
              headingId={headingId}
              descriptionId={descriptionId}
              loadoutHeadingRef={loadoutHeadingRef}
              hasCompleteTeamLoadout={hasCompleteTeamLoadout}
              loadoutProgressLabel={loadoutProgressLabel}
              expectedDiscCount={expectedDiscCount}
              selectedDiscId={selectedDiscId}
              isDiscHighlighted={isDiscHighlighted}
              onSelectDisc={handleDiscSelect}
              onDeselect={handleDeselect}
              onSelectMemberView={(memberId) => {
                if (memberId) {
                  setSelectedMemberId(memberId)
                  handleDeselect()
                }
                setLoadoutView('member')
              }}
              onSelectTeamView={() => setLoadoutView('team')}
            />
          )}
          <TeamExecutionAttributeInspector
            accountId={warehouse.accountId ?? undefined}
            selectedMember={selectedMember}
            attributePanel={attributePanel}
            matchedAttributeKeys={matchedAttributeKeys}
            selectedAttributeKey={selectedAttributeKey}
            onSelectAttribute={handleAttributeSelect}
            onDeselectAttribute={handleDeselect}
          />
        </div>
      </section>
    </section>
  )
}

export type * from './teamExecutionWorkspaceTypes'
