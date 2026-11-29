import { boxGuidePreferenceFacts } from './boxGuidePreferenceFacts'
import {
  teamGuidePreferencePresentationSchema,
  type TeamGuidePreferencePresentation,
} from '../domain/teamGuidePreferencePresentation'
import type {
  TeamLoadoutOverviewGroup,
  TeamLoadoutOverviewFamily,
} from '../pages/teamLoadoutOverviewTypes'
export function projectTeamGuidePreferencePresentation(
  memberIds: readonly string[],
): TeamGuidePreferencePresentation {
  const sorted = [...memberIds].sort()
  return teamGuidePreferencePresentationSchema.parse(
    boxGuidePreferenceFacts.guides[JSON.stringify(sorted)] ?? {
      contract: 'soda-team-guide-preference-presentation/v1',
      memberKey: sorted.join('|'),
      facts: [],
      cautions: [],
    },
  )
}
export function withTeamGuidePreferencePresentations(
  groups: readonly TeamLoadoutOverviewGroup[],
): TeamLoadoutOverviewGroup[] {
  const family = (value: TeamLoadoutOverviewFamily): TeamLoadoutOverviewFamily => ({
    ...value,
    variants: value.variants.map((item) => ({
      ...item,
      guidePreference: projectTeamGuidePreferencePresentation(item.agentIds),
    })),
  })
  return groups.map((group) => ({
    ...group,
    items: group.items.map(family),
    ...(group.referenceItems ? { referenceItems: group.referenceItems.map(family) } : {}),
  }))
}
