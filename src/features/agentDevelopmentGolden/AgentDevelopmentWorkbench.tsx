import { SodaFoam } from '../../components/SodaFoam'
import { SodaOrbit } from '../../components/SodaOrbit'
import { GameRank } from '../../components/GameRank'
import { useEffect, useId, useRef, useState, type CSSProperties } from 'react'
import { ChevronDown } from 'lucide-react'
import { WorkbenchCurrentOverview } from './WorkbenchCurrentOverview'
import { DevelopmentDiscGuide } from './DevelopmentDiscGuide'
import { localizedTeamGuideText } from '../../pages/reviewedTeamGuideEnglish'
import { VisualEntityImage } from '../../components/VisualEntityImage'
import { getAgentSignatureHex } from '../../components/share/agentSignatureColors'
import { usePointerSpotlight } from '../../motion/usePointerSpotlight'
import { AgentVisualSlot } from './agentVisualSlot'
import { BackNavigation } from '../../components/BackNavigation'
import { specialtyIconIds } from './agentDevelopmentWorkbenchPresentation'
import type { AgentDevelopmentGoldenProps, GoldenWorkbenchData, JourneyScenario } from './types'
import { carryPersonalFit } from './pendingPersonalFits'
import { DecisionLoadoutSection } from './DecisionLoadoutSection'
import { usePageOperationScope } from '../../components/usePageOperationScope'
import { useStateTransitionMotion } from '../../motion/useStateTransitionMotion'
import { publicAssetCatalog } from '../../application/publicAssetCatalog'
import { resolveAgentElement } from '../../application/agentElementAtmosphere'
import {
  bangbooBaseSkillLevelForStars,
  bangbooReferenceLevel,
  bangbooReferenceStars,
} from '../../gameDataPacks/bangbooPlanningBaseline'
import { useEntityLocalization, useI18n } from '../../i18n'
import {
  formatWorkbenchTeamRatingNote,
  localizeConditionalBuildDirection,
} from '../../pages/workbenchTeamAdvicePresentation'

const bangbooRarityById = new Map(
  publicAssetCatalog.bangboos.map(({ stableId, rarity }) => [stableId, rarity]),
)

export function Workbench({
  toOverview,
  toTop10,
  onContinueOptimization,
  scenario,
  data,
  onSavePlan,
  onEditCurrent,
  currentUpdate,
  workbenchComparisonConditions,
  onAnalyzeWarehouse,
  onCancelWarehouseAnalysis,
  selectedBuildId,
  onSelectBuild,
  onOpenRecommendedTeam,
}: {
  toOverview: () => void
  toTop10: () => void
  onContinueOptimization?: () => void
  scenario: JourneyScenario
  data: GoldenWorkbenchData
  onEditCurrent?: () => void
  currentUpdate?: AgentDevelopmentGoldenProps['currentUpdate']
  workbenchComparisonConditions?: AgentDevelopmentGoldenProps['workbenchComparisonConditions']
  onSavePlan?: AgentDevelopmentGoldenProps['onSavePlan']
  onAnalyzeWarehouse?: AgentDevelopmentGoldenProps['onAnalyzeWarehouse']
  onCancelWarehouseAnalysis?: () => void
  selectedBuildId?: string | null
  onSelectBuild?: (buildId: string | null) => void
  onOpenRecommendedTeam?: AgentDevelopmentGoldenProps['onOpenRecommendedTeam']
}) {
  const { locale, t } = useI18n()
  const { agentName, bangbooName, specialtyLabel } = useEntityLocalization()
  const workbenchRef = useRef<HTMLElement>(null)
  const sceneRef = useRef<HTMLElement>(null)
  usePointerSpotlight(sceneRef)
  useEffect(() => {
    const owner = workbenchRef.current?.closest<HTMLElement>('[data-f5-scroll-owner]')
    if (owner) owner.scrollTop = 0
  }, [data.agentId])
  const subject = data
  const buildScope = subject.panelScopeKey ?? subject.agentId
  const captureDirectionScope = usePageOperationScope(buildScope)
  const buildGuideId = useId()
  const [buildSelection, setBuildSelection] = useState<{
    scope: string
    id: string | null
  } | null>(null)
  const baseGuide = subject.graduation.discs
  const buildDirections = (baseGuide.teamDirections ?? []).map((direction) =>
    localizeConditionalBuildDirection(direction, subject.agentId, locale, agentName),
  )
  const activeId =
    selectedBuildId !== undefined
      ? selectedBuildId
      : buildSelection?.scope === buildScope
        ? buildSelection.id
        : undefined
  const selectedBuild = buildDirections.find((direction) => direction.id === activeId)
  const chooseBuild = (id: string | null) => {
    carryPersonalFit(subject)
    if (onSelectBuild) onSelectBuild(id)
    else setBuildSelection({ scope: buildScope, id })
  }
  const recommendedTeams = selectedBuild
    ? selectedBuild.teamAdvice
      ? [selectedBuild.teamAdvice]
      : []
    : subject.graduation.teams.slice(0, 3)
  const teamScopeSource = selectedBuild ? undefined : recommendedTeams[0]?.source
  const teamGuidanceMeta =
    recommendedTeams.length === 3
      ? teamScopeSource === 'account'
        ? t('dev.workbench.teamScopeOwnedTop3')
        : teamScopeSource === 'catalog'
          ? t('dev.workbench.teamScopeCatalogTop3')
          : t('dev.workbench.teamScopeTop3')
      : teamScopeSource === 'account'
        ? t('dev.workbench.teamScopeOwnedCount', { count: recommendedTeams.length })
        : teamScopeSource === 'catalog'
          ? t('dev.workbench.teamScopeCatalogCount', { count: recommendedTeams.length })
          : recommendedTeams.length === 1
            ? t('dev.workbench.teamScopeRefOne')
            : t('dev.workbench.teamScopeRefCount', { count: recommendedTeams.length })
  const analyzeDirection: AgentDevelopmentGoldenProps['onAnalyzeWarehouse'] = selectedBuild
    ? onAnalyzeWarehouse && selectedBuild.selection
      ? (intent, parameters, declarations) =>
          onAnalyzeWarehouse(
            intent,
            { ...parameters, independentDirection: selectedBuild.selection },
            declarations,
          )
      : undefined
    : onAnalyzeWarehouse
  const buildGuideRef = useRef<HTMLElement>(null)
  useStateTransitionMotion({
    scope: buildGuideRef,
    stateKey: selectedBuild?.id ?? 'general',
    target: '.loadout-main-stat-priority, .disc-guide__groups, .loadout-team-options',
    enabled: activeId !== undefined && buildDirections.length > 0,
    transition: 'result',
  })
  const [openingTeam, setOpeningTeam] = useState<string | null>(null)
  const [teamFeedback, setTeamFeedback] = useState<{ label: string; message: string } | null>(null)
  const openTeam = async (
    label: string,
    memberIds: readonly [string, string, string],
    directionId?: string,
  ) => {
    if (!onOpenRecommendedTeam || openingTeam) return
    const isCurrent = captureDirectionScope()
    setOpeningTeam(label)
    setTeamFeedback(null)
    try {
      if (directionId) await onOpenRecommendedTeam(memberIds, directionId)
      else await onOpenRecommendedTeam(memberIds)
    } catch (error) {
      if (isCurrent()) {
        setTeamFeedback({
          label,
          message: error instanceof Error ? error.message : t('dev.workbench.teamUnavailable'),
        })
      }
    } finally {
      if (isCurrent()) setOpeningTeam(null)
    }
  }
  const specialtyIcon = specialtyIconIds[subject.specialty]
  const agentElement = resolveAgentElement(subject.agentId, subject.name)
  const displayName = agentName(subject.agentId, subject.name)
  const displaySpecialty =
    locale === 'en' ? specialtyLabel(subject.specialty) : (specialtyIcon?.name ?? subject.specialty)
  return (
    <section
      ref={workbenchRef}
      className="workbench workbench--single-page"
      data-agent-element={agentElement}
      aria-labelledby="workbench-title"
    >
      <aside
        ref={sceneRef}
        className="agent-scene"
        style={{ '--agent-sig': getAgentSignatureHex(subject.agentId) } as CSSProperties}
      >
        <SodaOrbit />
        <BackNavigation
          label={t('dev.workbench.back')}
          className="back-navigation--overlay"
          onClick={toOverview}
          data-player-route="/development"
        />
        <div className="agent-identity">
          <div className="agent-identity__name-line">
            <span className={`rarity rarity--${subject.rarity.toLowerCase()} large`}>
              <GameRank rank={subject.rarity} />
            </span>
            <h1 id="workbench-title">{displayName}</h1>
          </div>
          <p>
            {specialtyIcon ? (
              <span className="agent-identity__trait-icon" title={displaySpecialty}>
                <VisualEntityImage
                  entityType="illustration"
                  entityId={specialtyIcon.entityId}
                  variant="icon"
                  name={displaySpecialty}
                />
              </span>
            ) : (
              displaySpecialty
            )}{' '}
            ·{' '}
            {t('dev.workbench.heroMeta', {
              mindscape: subject.mindscape,
              level: subject.level,
            })}{' '}
            <small>/ 60</small>
          </p>
        </div>
        <AgentVisualSlot
          className="agent-art"
          slot="hero-agent"
          agentId={subject.agentId}
          name={displayName}
        />
        <SodaFoam />
      </aside>
      <div className="workbench-main">
        <WorkbenchCurrentOverview
          subject={subject}
          onEditCurrent={onEditCurrent}
          currentUpdate={currentUpdate}
          comparisonConditions={workbenchComparisonConditions}
          conditionalTarget={selectedBuild}
        />

        <section
          ref={buildGuideRef}
          className="loadout-recommendations"
          data-conditional-build={selectedBuild ? '' : undefined}
          aria-label={t('dev.workbench.recommendationsAria')}
        >
          {scenario === 'incomplete' && (
            <div className="scenario-note" role="status">
              <b>{t('dev.workbench.incompleteTitle')}</b>
              <span>{t('dev.workbench.incompleteDesc')}</span>
            </div>
          )}
          <div id={buildGuideId} className="loadout-recommendation-grid" data-motion-scheme-content>
            <DevelopmentDiscGuide
              key={buildScope}
              guide={
                selectedBuild
                  ? { sets: selectedBuild.sets, mainStats: selectedBuild.mainStats, subStats: '' }
                  : baseGuide
              }
              buildChoices={
                buildDirections.length ? (
                  <div
                    className="disc-guide__build-choices"
                    role="group"
                    aria-label={t('dev.workbench.buildDirectionAria')}
                  >
                    <button
                      type="button"
                      aria-pressed={!selectedBuild}
                      aria-controls={buildGuideId}
                      disabled={openingTeam !== null}
                      onClick={() => {
                        if (selectedBuild) chooseBuild(null)
                      }}
                    >
                      {t('dev.workbench.generalBuild')}
                    </button>
                    {buildDirections.map((direction) => (
                      <button
                        type="button"
                        key={direction.id}
                        aria-pressed={selectedBuild?.id === direction.id}
                        aria-controls={buildGuideId}
                        disabled={openingTeam !== null}
                        onClick={() => chooseBuild(direction.id)}
                      >
                        {direction.title}
                      </button>
                    ))}
                  </div>
                ) : undefined
              }
              onSelectDirection={
                onAnalyzeWarehouse && !selectedBuild
                  ? async (directionId) => {
                      const isCurrent = captureDirectionScope()
                      await onAnalyzeWarehouse('compare', {
                        independentDirection: {
                          directionId,
                          conditionState: 'met',
                        },
                      })
                      if (isCurrent()) toTop10()
                    }
                  : undefined
              }
            />
          </div>
          {recommendedTeams.length > 0 && (
            <details
              key={selectedBuild?.id ?? 'general'}
              className="workbench-team-guidance"
              open={Boolean(selectedBuild)}
            >
              <summary className="workbench-team-guidance__summary">
                <span className="workbench-team-guidance__title">
                  {t('dev.workbench.teamGuidance')}
                </span>
                <span className="workbench-team-guidance__meta">{teamGuidanceMeta}</span>
                <ChevronDown
                  className="workbench-team-guidance__chevron"
                  size={16}
                  strokeWidth={2}
                  aria-hidden="true"
                />
              </summary>
              <ul className="loadout-team-options" aria-label={t('dev.workbench.teamGuidance')}>
                {recommendedTeams.map((team) => {
                  const agents = team.visuals.filter((visual) => visual.entityType === 'agent')
                  const members =
                    agents.length === 3 ? agents.map(({ name }) => name).join(' · ') : team.members
                  const bangboo = team.visuals.find((entry) => entry.entityType === 'bangboo')
                  const stars = bangboo
                    ? bangbooReferenceStars(bangbooRarityById.get(bangboo.entityId))
                    : null
                  const memberIds = selectedBuild?.selectableDirectionId
                    ? selectedBuild.memberIds
                    : team.ownedMemberIds
                  const resolvedNote =
                    selectedBuild?.note ??
                    formatWorkbenchTeamRatingNote(team.rating, team.note, locale)
                  return (
                    <li key={team.label} className="workbench-team-guidance__item">
                      <div className="recommendation-square-group">
                        {agents.map((visual) => (
                          <VisualEntityImage
                            key={visual.entityId}
                            entityType="agent"
                            entityId={visual.entityId}
                            slotId="agent.square-avatar"
                            consumer="agent-development.workbench"
                            name={agentName(visual.entityId, visual.name)}
                            className="recommendation-avatar"
                          />
                        ))}
                      </div>
                      <div className="workbench-team-guidance__body">
                        <strong>
                          {locale === 'en' && agents.length
                            ? agents
                                .map((visual) => agentName(visual.entityId, visual.name))
                                .join(' · ')
                            : members}
                        </strong>
                        {bangboo && stars !== null ? (
                          <p>
                            {t('dev.workbench.bangbooRef', {
                              name: bangbooName(bangboo.entityId, bangboo.name),
                              level: bangbooReferenceLevel,
                              stars,
                              skillLevel: bangbooBaseSkillLevelForStars(stars) ?? 1,
                            })}
                          </p>
                        ) : null}
                        {selectedBuild?.engines.length ? (
                          <p>{selectedBuild.engines.join(' · ')}</p>
                        ) : null}
                        {resolvedNote && <p>{resolvedNote}</p>}
                        {/* Worker results can still carry the original reviewed text. */}
                        {team.conditions?.map((condition) => (
                          <p key={condition}>{localizedTeamGuideText(condition, locale)}</p>
                        ))}
                      </div>
                      {memberIds && onOpenRecommendedTeam ? (
                        <div className="workbench-team-guidance__actions">
                          <button
                            className="workbench-team-guidance__action"
                            type="button"
                            disabled={openingTeam !== null}
                            onClick={() =>
                              void openTeam(
                                team.label,
                                memberIds,
                                selectedBuild?.selectableDirectionId,
                              )
                            }
                          >
                            {openingTeam === team.label
                              ? t('dev.workbench.teamLoading')
                              : t('dev.workbench.openTeamLoadout')}
                          </button>
                          {teamFeedback?.label === team.label ? (
                            <p role="status">{teamFeedback.message}</p>
                          ) : null}
                        </div>
                      ) : teamFeedback?.label === team.label ? (
                        <div className="workbench-team-guidance__actions">
                          <p role="status">{teamFeedback.message}</p>
                        </div>
                      ) : null}
                    </li>
                  )
                })}
              </ul>
            </details>
          )}
        </section>
      </div>

      <DecisionLoadoutSection
        key={JSON.stringify([
          subject.panelScopeKey ?? subject.agentId,
          selectedBuild?.id,
          subject.mode,
        ])}
        subject={subject}
        scenario={scenario}
        toTop10={toTop10}
        onContinueOptimization={onContinueOptimization}
        onSavePlan={onSavePlan}
        onAnalyzeWarehouse={analyzeDirection}
        onCancelWarehouseAnalysis={onCancelWarehouseAnalysis}
      />
    </section>
  )
}
