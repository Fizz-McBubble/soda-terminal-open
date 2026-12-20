import { reviewedActiveTeamDiscDirections } from '../gameDataPacks/active/releasedTeamDiscDirections'
import { secondarySurfaceText } from '../pages/secondarySurfaceCopy'
import type { AccountPlanningDraft } from '../accounts/types'
import { getAgentName as sourceAgentName } from './publicRosterNames'
import { generatedBuildName } from '../i18n/generatedBuildName'
import { getAppLocale } from '../i18n/locale'
import { getAgentName } from '../i18n/localizedRosterNames'

/** Localize known member aliases only; preserve the user's remaining title and stored record. */
export function localizedAgentNames(text: string, memberIds: readonly string[]) {
  return memberIds.reduce((label, id) => {
    const name = getAgentName(id)
    if (name === id || !id.startsWith('agent-')) return label
    const escape = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const alias = id.slice(6).split('-').map(escape).join('[\\s_-]*')
    return label.replace(
      new RegExp(`(?<![a-z0-9])(?:${escape(id)}|${alias})(?![a-z0-9])`, 'gi'),
      name,
    )
  }, text)
}

export function savedPlanDisplayName(
  plan: Pick<
    AccountPlanningDraft,
    'name' | 'selection' | 'teamExecutionSnapshot' | 'solutionContext'
  >,
) {
  const ids = plan.selection.agentIds
  const direction = plan.solutionContext?.developmentTeamDirection
  // Use the saved version: two guides can have the same owner and the same trio.
  const title =
    direction && plan.solutionContext
      ? reviewedActiveTeamDiscDirections(plan.solutionContext.gameVersion).find(
          (row) =>
            row.agentId === direction.agentId && direction.directionId === 'guide-disc:' + row.id,
        )?.development?.title
      : undefined
  const rating = direction?.directionId.startsWith('rated-disc:')
  const label = title
    ? secondarySurfaceText(title)
    : getAppLocale() === 'en'
      ? rating
        ? 'Rating build'
        : 'Variant'
      : rating
        ? '评级配装'
        : '特化'
  const suffix =
    direction && ids.length === 3 && ids.includes(direction.agentId)
      ? ' · ' + getAgentName(direction.agentId) + ' · ' + label
      : ''
  if (
    getAppLocale() === 'en' &&
    ids.length === 3 &&
    generatedBuildName(
      plan.name,
      ids.map((id) => [sourceAgentName(id), getAgentName(id)]),
    )
  ) {
    const order = plan.teamExecutionSnapshot?.deploymentOrder
    return (
      (order?.length === 3 && new Set(order).size === 3 && ids.every((id) => order.includes(id))
        ? order
        : ids
      )
        .map(getAgentName)
        .join(' · ') + suffix
    )
  }
  return playerFacingPlanName(plan.name, ids) + suffix
}

export function playerFacingPlanName(name: string, memberIds: readonly string[]) {
  if (getAppLocale() === 'en' && memberIds.length === 1) {
    const id = memberIds[0]!
    const english = getAgentName(id)
    if (generatedBuildName(name, [[english, sourceAgentName(id)]])) return english + ' · Build'
  }
  return localizedAgentNames(name, memberIds).replace(
    /(^|[·：:]\s*)当前单人(?:参考)?方案\s*$/u,
    '$1养成方案',
  )
}
