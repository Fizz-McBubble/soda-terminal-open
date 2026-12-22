import { developmentSkillRecommendations } from '../application/developmentSkillRecommendations'
import { workbenchSkillSlots } from '../features/agentDevelopmentGolden/workbenchSkillSlots'
import { developmentTrainingTargets } from './developmentTrainingTargets'
import { recordedWEngineLabel } from '../i18n/localizedRosterNames'
import type { RosterAgent } from '../assault/types'
import type { GoldenWorkbenchData } from '../features/agentDevelopmentGolden'
import type { DevelopmentWorkbenchRoutePresentation } from '../application/publicDevelopmentWorkbenchRoute'
import { createAgentDevelopmentPanelFacts } from './agentDevelopmentDecisionGuide'
import { developmentPanelSummary } from './agentDevelopmentPublicDisplay'

/** Refresh local skill advice with the saved record. Equipment candidates stay tied to the captured run. */
export function developmentCommittedCurrentDisplay(
  before: GoldenWorkbenchData,
  agent: RosterAgent,
  panel?: DevelopmentWorkbenchRoutePresentation,
): GoldenWorkbenchData {
  const { id, name } = agent.wEngineDetails
  const engineName = recordedWEngineLabel(id, name)
  const skills = before.skills.map((skill) => {
    const slot = workbenchSkillSlots.find((item) => item.short === skill.short)
    return slot ? { ...skill, value: agent.skillLevels[slot.key] } : skill
  })
  const changed =
    before.mindscape !== agent.mindscape ||
    before.potential !== (agent.potentialImage ?? undefined) ||
    skills.some((skill, index) => skill.value !== before.skills[index]?.value)
  return {
    ...before,
    level: agent.level,
    mindscape: agent.mindscape,
    potential: agent.potentialImage ?? undefined,
    skills,
    graduation: changed
      ? {
          ...before.graduation,
          ...developmentTrainingTargets(
            agent,
            developmentSkillRecommendations(agent),
            before.graduation.potentialSkillReference,
          ),
        }
      : before.graduation,
    engine: {
      ...before.engine,
      name: engineName ?? '未记录音擎',
      currentId: id,
      visual: id && engineName ? { entityId: id, name: engineName } : undefined,
      level: agent.wEngineDetails.level,
      refinement: agent.wEngineDetails.refinement,
    },
    panelFacts: panel
      ? createAgentDevelopmentPanelFacts(
          panel.workbench?.slices.currentPanel.facts ?? [],
          before.graduation.panel,
        )
      : before.panelFacts,
    currentPanel: {
      ...before.currentPanel,
      availability: panel
        ? (panel.workbench?.slices.currentPanel.availability ?? 'unavailable')
        : before.currentPanel.availability,
      refreshState: panel ? undefined : 'updating',
      refreshPlaceholderSummary: panel
        ? undefined
        : (before.currentPanel.refreshPlaceholderSummary ?? before.currentPanel.summary),
      summary: panel ? developmentPanelSummary(panel.panel) : '正在更新当前面板…',
    },
  }
}

export {
  developmentCommittedCurrentDisplayFailure,
  developmentAnalysisRecoveryDisplay,
  warehouseRefreshFor,
} from './developmentRefreshDisplay'
