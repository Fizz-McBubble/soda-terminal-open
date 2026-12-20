import type { TeamExecutionWorkspaceSurfaceProps } from './teamExecutionWorkspaceTypes'

import { useI18n } from '../i18n'

import { incompleteTeamLoadoutMessage, isSpecificTeamDiscReason } from './teamExecutionPresentation'

import { teamDiscCompletion } from '../domain/teamDiscCompletion'
import { targetTeamBuildDirectionConditions } from '../application/targetTeamEffectivePotentialConditions'

type Props = TeamExecutionWorkspaceSurfaceProps
export function useTeamExecutionProgress(
  view: Props['view'],
  warehouse: Props['warehouse'],
  targetTeamFit: Props['targetTeamFit'],
  memberIds: string[],
) {
  const { locale, t } = useI18n()
  const expectedDiscCount = 18
  const completion = teamDiscCompletion(
    targetTeamFit?.memberIds ?? memberIds,
    view.members,
    warehouse.discs,
  )
  const displayedDiscCount = completion.matchedSlots
  const hasCompleteTeamLoadout = completion.complete
  const specificTeamDiscReasons = [
    ...new Set(
      (targetTeamFit?.warehousePlan.gaps ?? []).filter((reason) =>
        isSpecificTeamDiscReason(reason),
      ),
    ),
  ]
  const loadoutProgressLabel = hasCompleteTeamLoadout
    ? t('teamExec.progressComplete', { matched: displayedDiscCount, total: expectedDiscCount })
    : specificTeamDiscReasons.length
      ? specificTeamDiscReasons.join(locale === 'en' ? '; ' : '；')
      : incompleteTeamLoadoutMessage
  return { expectedDiscCount, hasCompleteTeamLoadout, loadoutProgressLabel }
}
export function executionBuildConditions(
  {
    warehouse,
    targetTeamFit,
    savedPotentialByAgentId,
  }: Pick<Props, 'warehouse' | 'targetTeamFit' | 'savedPotentialByAgentId'>,
  memberIds: string[],
) {
  const baseInput = {
    memberIds,
    roster: warehouse.roster,
    potentialByAgentId:
      targetTeamFit?.effectiveEquipmentParameters?.potentialByAgentId ?? savedPotentialByAgentId,
  }
  if (!targetTeamFit?.developmentTeamDirection) return targetTeamBuildDirectionConditions(baseInput)
  try {
    return targetTeamBuildDirectionConditions({
      ...baseInput,
      developmentTeamDirection: targetTeamFit.developmentTeamDirection,
    })
  } catch {
    return targetTeamBuildDirectionConditions(baseInput)
  }
}
