import { type useAccountDecisionWorld } from '../../application/accountDecisionWorldHooks'

import { type LastCompleteAnalysis, type TeamAnalysisResult } from '../teamAnalysisSession'

export function teamOverviewSelection(
  analysis: LastCompleteAnalysis,
  decisionWorld: ReturnType<typeof useAccountDecisionWorld>,
  runLost: boolean,
  requestedSelectedId: string | null,
) {
  const { result } = analysis
  const fitsAreCurrent =
    analysis.kind === 'complete' &&
    !runLost &&
    decisionWorld.status === 'current' &&
    decisionWorld.run.input.warehouse.accountId === result.warehouse.accountId &&
    decisionWorld.liveFingerprint === result.inputFingerprint &&
    (result.sourceRunId
      ? decisionWorld.run.runId === result.sourceRunId
      : decisionWorld.run.runId === result.analysisRunId &&
        result.decisionSnapshot.fingerprint.inputHash === result.inputFingerprint)

  const visibleOverviewModel = fitsAreCurrent
    ? (result.fitOverviewModel ?? result.overviewModel)
    : result.overviewModel
  const visibleGroups = visibleOverviewModel.groups
  const availableIds = new Set(visibleGroups.flatMap((group) => group.items.map((item) => item.id)))
  const selectedId =
    requestedSelectedId && availableIds.has(requestedSelectedId)
      ? requestedSelectedId
      : result.overviewModel.initialSelectedId
  const hasExecutableRecommendation = result.overviewModel.groups.some(
    (group) => group.kind === 'recommended',
  )
  const restrictedByHardConstraints =
    result.decisionSnapshot.hardConstraints.active.length > 0 && !hasExecutableRecommendation
  return { fitsAreCurrent, visibleGroups, selectedId, restrictedByHardConstraints }
}
export function ownedBangbooStars(bangboos: TeamAnalysisResult['warehouse']['roster']['bangboos']) {
  return Object.fromEntries(
    bangboos.flatMap((bangboo) =>
      bangboo.owned && bangboo.stars && bangboo.stars >= 1 && bangboo.stars <= 5
        ? [[bangboo.bangbooId, bangboo.stars as 1 | 2 | 3 | 4 | 5]]
        : [],
    ),
  )
}
