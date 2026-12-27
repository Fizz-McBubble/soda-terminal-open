import type { CalculationQueryClient } from '../application/calculationQueryContract'
import { calculationQueryContractVersion } from '../application/calculationQueryContract'
import { saveCurrentAgentBuild } from '../accounts/planningDrafts'
import { loadPersonalDevelopmentInput } from '../application/personalDevelopmentInput'
import { contentHash } from '../application/contentHash'
import { isCurrentPersonalDevelopmentCapture } from './personalDevelopmentSessionStore'
import {
  createPersonalSavedBuild,
  refreshPersonalAfterSave,
} from './personalDevelopmentComparisonActions'
import type { Props } from './agentDevelopmentWorkbenchViewState'
import type { useNavigate } from 'react-router-dom'
import type { AgentDevelopmentGoldenProps } from '../features/agentDevelopmentGolden/types'
import { acceptTeamRoutePresentation } from './publicTeamRoutePresentation'

export function createPersonalWorkbenchActions(
  options: Pick<
    Props,
    | 'expectedCurrent'
    | 'personalCapture'
    | 'decisionWorld'
    | 'candidateSnapshotStale'
    | 'savingThisAgent'
    | 'retainingDuringSave'
    | 'accountId'
    | 'agentId'
    | 'workbenchData'
    | 'setSaveRefresh'
    | 'setAnalysisVersion'
  > & {
    personalClient: CalculationQueryClient | null
    capturePageScope: () => () => boolean
    captureRecommendedTeamScope: () => () => boolean
    navigate: ReturnType<typeof useNavigate>
  },
) {
  const {
    personalCapture,
    decisionWorld,
    personalClient,
    candidateSnapshotStale,
    savingThisAgent,
    retainingDuringSave,
    accountId,
    agentId,
    workbenchData,
    setSaveRefresh,
    setAnalysisVersion,
    capturePageScope,
    captureRecommendedTeamScope,
    navigate,
  } = options
  const savePersonalPlan =
    personalCapture &&
    personalClient &&
    !candidateSnapshotStale &&
    !savingThisAgent &&
    !retainingDuringSave
      ? async (rank: number) => {
          const isCurrent = capturePageScope()
          const latest = await loadPersonalDevelopmentInput()
          if (
            !isCurrent() ||
            !personalClient.hasPersonalDevelopmentSession?.(personalCapture.session.sessionId) ||
            !isCurrentPersonalDevelopmentCapture(personalCapture, latest)
          )
            throw new Error('仓库或账户资料已更新，请先重新匹配；尚未保存。')
          const loadout = personalCapture.result.candidates[rank - 1]?.loadouts[0]
          if (!loadout || loadout.discs.length !== 6)
            throw new Error('所选仓库方案不可用，请重新匹配后再保存。')
          if (!personalClient.queryPersonalDevelopmentCandidates)
            throw new Error('个人搭配服务不可用。')
          const verified = await personalClient.queryPersonalDevelopmentCandidates({
            contractVersion: calculationQueryContractVersion,
            kind: 'personal_development_candidates',
            operationId: crypto.randomUUID(),
            sessionId: personalCapture.session.sessionId,
            accountId,
            inputFingerprint: personalCapture.session.inputFingerprint,
            agentId,
            mode: 'generate',
            candidateParametersByRank: personalCapture.generationParameters,
            scenarioSelection: personalCapture.result.scenarioSelection,
            eventConditionDeclarationsByAgentId:
              personalCapture.result.eventConditionDeclarationsByAgentId,
            resourceGrantDeclaration32: personalCapture.result.resourceGrantDeclaration32,
          })
          if (
            !isCurrent() ||
            verified.generationIdentity !== personalCapture.result.generationIdentity ||
            contentHash(verified.candidates[rank - 1]?.loadouts[0]) !== contentHash(loadout)
          )
            throw new Error('个人搭配来源或六盘已变化，请重新搭配；尚未保存。')
          const latestBeforeSave = await loadPersonalDevelopmentInput()
          if (
            !isCurrent() ||
            !isCurrentPersonalDevelopmentCapture(personalCapture, latestBeforeSave)
          )
            throw new Error('仓库或账户资料已更新，请先重新匹配；尚未保存。')
          setSaveRefresh({ accountId, agentId, presentation: workbenchData })
          let saved
          try {
            saved = await saveCurrentAgentBuild(
              accountId,
              createPersonalSavedBuild(agentId, rank, personalCapture),
              undefined,
              { expectedCurrent: options.expectedCurrent },
            )
          } catch (error) {
            if (isCurrent()) setSaveRefresh(null)
            throw error
          }
          if (!isCurrent()) return
          try {
            const refreshed = await refreshPersonalAfterSave({
              client: personalClient,
              capture: personalCapture,
              rank,
              discIds: loadout.discs.map((row) => row.disc.id),
              isCurrent,
            })
            if (!isCurrent()) return
            if (!refreshed) {
              setSaveRefresh(null)
              return { savedPlanId: saved.id, refreshPending: true as const }
            }
            setSaveRefresh({
              accountId,
              agentId,
              presentation: workbenchData,
              expectedPersonalSessionId: refreshed.capture.session.sessionId,
            })
            setAnalysisVersion((version) => version + 1)
            navigate(`/development/${agentId}?candidate=${refreshed.rank}`, {
              replace: true,
              state: {
                preserveWorkbenchPosition: true,
                savedPersonal: {
                  id: saved.id,
                  sessionId: refreshed.capture.session.sessionId,
                  rank: refreshed.rank,
                },
              },
            })
          } catch {
            if (isCurrent()) setSaveRefresh(null)
            return { savedPlanId: saved.id, refreshPending: true as const }
          }
        }
      : undefined
  const openRecommendedTeam: NonNullable<
    AgentDevelopmentGoldenProps['onOpenRecommendedTeam']
  > = async (memberIds, buildDirectionId) => {
    if (!personalClient) throw new Error('暂时无法读取该队伍。')
    const isCurrent = captureRecommendedTeamScope()
    const run =
      decisionWorld.status === 'current' ? decisionWorld.run : await decisionWorld.refresh()
    if (!isCurrent()) return
    if (!run || run.input.warehouse.accountId !== accountId)
      throw new Error('当前账户分析暂不可用。')
    const route = await personalClient.queryTeamRoutePresentation({
      contractVersion: calculationQueryContractVersion,
      kind: 'team_route_presentation',
      runId: run.runId,
      candidateId: '',
      developmentMemberIds: memberIds,
    })
    if (!isCurrent()) return
    const accepted = acceptTeamRoutePresentation(route, {
      runId: run.runId,
      accountId,
      inputFingerprint: run.inputFingerprint,
      candidateId: route.candidateId,
    })
    if (
      !accepted?.targetCandidateId ||
      !memberIds.every((id) => accepted.team?.agentIds.includes(id))
    )
      throw new Error('该阵容暂未纳入当前仓库配装。')
    const params = new URLSearchParams({ from: 'development' })
    if (buildDirectionId) {
      params.set('buildAgent', agentId)
      params.set('buildDirection', buildDirectionId)
    }
    navigate(`/loadouts/team/${encodeURIComponent(accepted.candidateId)}?${params}`)
  }
  return { savePersonalPlan, openRecommendedTeam }
}
