import { useEffect, useId, useRef, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { WorkbenchCurrentOverview } from './WorkbenchCurrentOverview'
import { DevelopmentDiscGuide } from './DevelopmentDiscGuide'
import { VisualEntityImage } from '../../components/VisualEntityImage'
import { AgentVisualSlot } from './agentVisualSlot'
import { BackNavigation } from '../../components/BackNavigation'
import { specialtyIconIds } from './agentDevelopmentWorkbenchPresentation'
import type { AgentDevelopmentGoldenProps, GoldenWorkbenchData, JourneyScenario } from './types'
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
  onCancelWarehouseAnalysis?: AgentDevelopmentGoldenProps['onCancelWarehouseAnalysis']
  onOpenRecommendedTeam?: AgentDevelopmentGoldenProps['onOpenRecommendedTeam']
}) {
  const workbenchRef = useRef<HTMLElement>(null)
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
  const buildDirections = baseGuide.teamDirections ?? []
  const selectedBuild =
    buildSelection?.scope === buildScope
      ? buildDirections.find((direction) => direction.id === buildSelection.id)
      : undefined
  const recommendedTeams = selectedBuild ? [] : subject.graduation.teams.slice(0, 3)
  const buildGuideRef = useRef<HTMLElement>(null)
  useStateTransitionMotion({
    scope: buildGuideRef,
    stateKey: selectedBuild?.id ?? 'general',
    target: '.loadout-main-stat-priority, .disc-guide__groups, .workbench-team-guidance__build',
    enabled: buildSelection?.scope === buildScope && buildDirections.length > 0,
    transition: 'route',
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
          message: error instanceof Error ? error.message : '队伍配装暂不可用。',
        })
      }
    } finally {
      if (isCurrent()) setOpeningTeam(null)
    }
  }
  const specialtyIcon = specialtyIconIds[subject.specialty]
  const agentElement = resolveAgentElement(subject.agentId, subject.name)
  return (
    <section
      ref={workbenchRef}
      className="workbench workbench--single-page"
      data-agent-element={agentElement}
      aria-labelledby="workbench-title"
    >
      <aside className="agent-scene">
        <BackNavigation
          label="返回养成"
          className="back-navigation--overlay"
          onClick={toOverview}
          data-player-route="/development"
        />
        <div className="agent-identity">
          <div className="agent-identity__name-line">
            <span className={`rarity rarity--${subject.rarity.toLowerCase()} large`}>
              {subject.rarity}
            </span>
            <h1 id="workbench-title">{subject.name}</h1>
          </div>
          <p>
            {specialtyIcon ? (
              <span className="agent-identity__trait-icon" title={specialtyIcon.name}>
                <VisualEntityImage
                  entityType="illustration"
                  entityId={specialtyIcon.entityId}
                  variant="icon"
                  name={specialtyIcon.name}
                />
              </span>
            ) : (
              subject.specialty
            )}{' '}
            · {subject.mindscape} 影 · Lv.{subject.level} <small>/ 60</small>
          </p>
        </div>
        <AgentVisualSlot
          className="agent-art"
          slot="hero-agent"
          agentId={subject.agentId}
          name={subject.name}
        />
      </aside>
      <div className="workbench-main">
        <WorkbenchCurrentOverview
          subject={subject}
          onEditCurrent={onEditCurrent}
          currentUpdate={currentUpdate}
          comparisonConditions={selectedBuild ? undefined : workbenchComparisonConditions}
          conditionalTarget={selectedBuild}
        />

        <section
          ref={buildGuideRef}
          className="loadout-recommendations"
          data-conditional-build={selectedBuild ? '' : undefined}
          aria-label="配装建议"
        >
          {scenario === 'incomplete' && (
            <div className="scenario-note" role="status">
              <b>还没有可靠的培养目标</b>
              <span>当前属性仍可查看；暂时无法给出可靠的培养目标。</span>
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
                  <div className="disc-guide__build-choices" role="group" aria-label="配装方向">
                    <button
                      type="button"
                      aria-pressed={!selectedBuild}
                      aria-controls={buildGuideId}
                      disabled={openingTeam !== null}
                      onClick={() => {
                        if (selectedBuild) setBuildSelection({ scope: buildScope, id: null })
                      }}
                    >
                      普适配装
                    </button>
                    {buildDirections.map((direction) => (
                      <button
                        type="button"
                        key={direction.id}
                        aria-pressed={selectedBuild?.id === direction.id}
                        aria-controls={buildGuideId}
                        disabled={openingTeam !== null}
                        onClick={() => setBuildSelection({ scope: buildScope, id: direction.id })}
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
          {selectedBuild && (
            <p className="workbench-team-guidance__build">
              <strong>{[selectedBuild.team, ...selectedBuild.engines].join(' · ')}</strong>
              {selectedBuild.note && <span>{selectedBuild.note}</span>}
            </p>
          )}
          {recommendedTeams.length > 0 && (
            <details className="workbench-team-guidance">
              <summary className="workbench-team-guidance__summary">
                <span className="workbench-team-guidance__title">配队建议</span>
                <span className="workbench-team-guidance__meta">
                  {recommendedTeams.length === 3
                    ? '推荐前 3'
                    : `${recommendedTeams.length} 支参考队伍`}
                </span>
                <ChevronDown
                  className="workbench-team-guidance__chevron"
                  size={16}
                  strokeWidth={2}
                  aria-hidden="true"
                />
              </summary>
              <ul className="loadout-team-options" aria-label="配队建议">
                {recommendedTeams.map((team) => {
                  const agents = team.visuals.filter((visual) => visual.entityType === 'agent')
                  const members =
                    agents.length === 3 ? agents.map(({ name }) => name).join(' · ') : team.members
                  const bangboo = team.visuals.find((entry) => entry.entityType === 'bangboo')
                  const stars = bangboo
                    ? bangbooReferenceStars(bangbooRarityById.get(bangboo.entityId))
                    : null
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
                            name={visual.name}
                            className="recommendation-avatar"
                          />
                        ))}
                      </div>
                      <div className="workbench-team-guidance__body">
                        <strong>{members}</strong>
                        {bangboo && stars !== null ? (
                          <p>
                            邦布参考 · {bangboo.name} · Lv.{bangbooReferenceLevel} · {stars}星 ·
                            技能 Lv.{bangbooBaseSkillLevelForStars(stars)}
                          </p>
                        ) : null}
                        {team.note && <p>{team.note}</p>}
                        {team.conditions?.map((condition) => (
                          <p key={condition}>{condition}</p>
                        ))}
                        {team.ownedMemberIds && onOpenRecommendedTeam ? (
                          <button
                            className="workbench-team-guidance__action"
                            type="button"
                            disabled={openingTeam !== null}
                            onClick={() =>
                              team.ownedMemberIds && void openTeam(team.label, team.ownedMemberIds)
                            }
                          >
                            {openingTeam === team.label ? '正在读取队伍…' : '去队伍配装'}
                          </button>
                        ) : null}
                        {teamFeedback?.label === team.label ? (
                          <p role="status">{teamFeedback.message}</p>
                        ) : null}
                      </div>
                    </li>
                  )
                })}
              </ul>
            </details>
          )}
        </section>
      </div>

      {selectedBuild ? (
        <section
          className="disc-section disc-section--workbench"
          aria-labelledby="workbench-discs-title"
        >
          <header className="disc-workbench-header">
            <div className="disc-workbench-title">
              <h3 id="workbench-discs-title">
                驱动盘 <span>· {selectedBuild.title}</span>
              </h3>
            </div>
            {onOpenRecommendedTeam && selectedBuild.selectableDirectionId ? (
              <button
                className="warehouse-action warehouse-action--primary button primary"
                type="button"
                disabled={openingTeam !== null}
                onClick={() =>
                  void openTeam(
                    selectedBuild.id,
                    selectedBuild.memberIds,
                    selectedBuild.selectableDirectionId,
                  )
                }
              >
                {openingTeam === selectedBuild.id ? '正在读取队伍…' : '按此方向搭配'}
              </button>
            ) : (
              <span>满足阵容与装备条件后可搭配。</span>
            )}
          </header>
          {teamFeedback?.label === selectedBuild.id && <p role="status">{teamFeedback.message}</p>}
        </section>
      ) : (
        <DecisionLoadoutSection
          subject={subject}
          scenario={scenario}
          toTop10={toTop10}
          onContinueOptimization={onContinueOptimization}
          onSavePlan={onSavePlan}
          onAnalyzeWarehouse={onAnalyzeWarehouse}
          onCancelWarehouseAnalysis={onCancelWarehouseAnalysis}
        />
      )}
    </section>
  )
}
