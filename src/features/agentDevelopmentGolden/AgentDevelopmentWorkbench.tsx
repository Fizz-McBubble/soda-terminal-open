import { useEffect, useRef, useState } from 'react'
import { WorkbenchCurrentOverview } from './WorkbenchCurrentOverview'
import { DevelopmentDiscGuide } from './DevelopmentDiscGuide'
import { VisualEntityImage } from '../../components/VisualEntityImage'
import { AgentVisualSlot } from './agentVisualSlot'
import { BackNavigation } from '../../components/BackNavigation'
import { specialtyIconIds } from './agentDevelopmentWorkbenchPresentation'
import type { AgentDevelopmentGoldenProps, GoldenWorkbenchData, JourneyScenario } from './types'
import { DecisionLoadoutSection } from './DecisionLoadoutSection'
import { usePageOperationScope } from '../../components/usePageOperationScope'
import { SelectMenu } from '../../components/assets/r6/SelectMenu'
import { publicAssetCatalog } from '../../application/publicAssetCatalog'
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
}) {
  const workbenchRef = useRef<HTMLElement>(null)
  useEffect(() => {
    const owner = workbenchRef.current?.closest<HTMLElement>('[data-f5-scroll-owner]')
    if (owner) owner.scrollTop = 0
  }, [data.agentId])
  const subject = data
  const captureDirectionScope = usePageOperationScope(subject.panelScopeKey ?? subject.agentId)
  const [selectedTeamDirectionId, setSelectedTeamDirectionId] = useState('')
  const teamDiscDirections = subject.graduation.teamDiscDirections ?? []
  const selectedTeamDirection = teamDiscDirections.find(({ id }) => id === selectedTeamDirectionId)
  const specialtyIcon = specialtyIconIds[subject.specialty]
  return (
    <section
      ref={workbenchRef}
      className="workbench workbench--single-page"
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
          comparisonConditions={workbenchComparisonConditions}
        />

        <section className="loadout-recommendations" aria-label="配装建议">
          {scenario === 'incomplete' && (
            <div className="scenario-note" role="status">
              <b>还没有可靠的培养目标</b>
              <span>当前属性仍可查看；暂时无法给出可靠的培养目标。</span>
            </div>
          )}
          <div className="loadout-recommendation-grid" data-motion-scheme-content>
            {teamDiscDirections.length > 0 ? (
              <div className="disc-guide__choices">
                <SelectMenu
                  label="配队配装方案"
                  value={selectedTeamDirection?.id ?? ''}
                  options={[
                    { value: '', label: '通用配装' },
                    ...teamDiscDirections.map(({ id, label }) => ({ value: id, label })),
                  ]}
                  onChange={setSelectedTeamDirectionId}
                />
                {selectedTeamDirection ? (
                  <a href={selectedTeamDirection.sourceUrl} target="_blank" rel="noreferrer">
                    配队配装来源
                  </a>
                ) : null}
              </div>
            ) : null}
            <DevelopmentDiscGuide
              key={selectedTeamDirection?.id ?? subject.agentId}
              guide={selectedTeamDirection?.guide ?? subject.graduation.discs}
              onSelectDirection={
                onAnalyzeWarehouse && !selectedTeamDirection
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
          {subject.graduation.teams.length > 0 && (
            <details className="workbench-team-guidance">
              <summary>配队建议</summary>
              <ul className="loadout-team-options" aria-label="配队建议">
                {subject.graduation.teams.map((team) => {
                  const bangboo = team.visuals.find((entry) => entry.entityType === 'bangboo')
                  const stars = bangboo
                    ? bangbooReferenceStars(bangbooRarityById.get(bangboo.entityId))
                    : null
                  return (
                    <li key={team.label}>
                      <div className="recommendation-square-group">
                        {team.visuals
                          .filter((visual) => visual.entityType === 'agent')
                          .map((visual) => (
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
                      <div>
                        <strong>{team.members}</strong>
                        {bangboo && stars !== null ? (
                          <p>
                            邦布参考 · {bangboo.name} · Lv.{bangbooReferenceLevel} · {stars}星 ·
                            技能 Lv.{bangbooBaseSkillLevelForStars(stars)}
                          </p>
                        ) : null}
                        {team.note && <p>{team.note}</p>}
                        {team.conditions?.length ? <p>{team.conditions.join(' ')}</p> : null}
                      </div>
                    </li>
                  )
                })}
              </ul>
            </details>
          )}
        </section>
      </div>

      <DecisionLoadoutSection
        subject={subject}
        scenario={scenario}
        toTop10={toTop10}
        onContinueOptimization={onContinueOptimization}
        onSavePlan={onSavePlan}
        onAnalyzeWarehouse={onAnalyzeWarehouse}
        onCancelWarehouseAnalysis={onCancelWarehouseAnalysis}
      />
    </section>
  )
}
