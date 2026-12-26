import { admittedTeamBangbooOptions } from '../decision/admittedTeamBangbooOptions'
import { describeBangbooConditions } from '../decision/bangbooConditionPresentation'
import { resolveTargetTeamBangbooOption } from '../decision/targetTeamSourceBangbooOptions'
import type { TeamLoadoutOverviewItem } from './teamLoadoutOverviewTypes'

type Stars = NonNullable<TeamLoadoutOverviewItem['bangbooStars']>
type Suggestion = NonNullable<TeamLoadoutOverviewItem['bangbooSuggestions']>[number]

/** Use the same star and additional ability for the order, action and explanation.
 * A manual pick changes only the selection, never the position under the pointer. */
export function teamBangbooPreview(
  item: Pick<
    TeamLoadoutOverviewItem,
    'agentIds' | 'bangbooId' | 'bangbooSuggestions' | 'bangbooStars' | 'executionStatus' | 'kind'
  >,
  accountStars?: Readonly<Record<string, Stars>>,
) {
  // A readiness flag alone carries no Bangboo choice. Never fill a blank saved plan.
  const hasScheme = item.kind === 'saved' || (item.executionStatus != null && !!item.bangbooId)
  const pinnedId = hasScheme ? item.bangbooId : null
  const options: Suggestion[] = [...(item.bangbooSuggestions ?? [])]
  const conditions = new Map<string, ReturnType<typeof describeBangbooConditions>>()
  const starsFor = (id: string) =>
    id === pinnedId
      ? item.bangbooStars
      : (accountStars?.[id] ?? (id === item.bangbooId ? item.bangbooStars : undefined))
  if (
    item.bangbooId &&
    (pinnedId || !options.length) &&
    !options.some((o) => o.bangbooId === item.bangbooId)
  ) {
    const id = item.bangbooId
    const stars = starsFor(id)
    const resolved = resolveTargetTeamBangbooOption(
      {
        memberIds: item.agentIds,
        bangbooStarsById: stars ? { [id]: stars } : undefined,
      },
      id,
    )
    if (resolved) options.unshift(resolved)
  }
  const describe = (option: Suggestion) => {
    const stars = starsFor(option.bangbooId) ?? option.defaultStars
    if (stars)
      conditions.set(
        option.bangbooId,
        describeBangbooConditions({
          memberIds: item.agentIds,
          bangbooId: option.bangbooId,
          stars,
        }),
      )
  }
  options.forEach(describe)
  const active = (o: Suggestion) =>
    (conditions.get(o.bangbooId)?.activationStatus ?? o.activationStatus) === 'active'
  // Only a complete miss at the account's stars needs another shortlist.
  // Never replace the recorded Bangboo of a fit or a saved plan.
  if (
    !hasScheme &&
    accountStars &&
    item.agentIds.length === 3 &&
    options.some((o) => accountStars[o.bangbooId] !== undefined) &&
    options.every((o) => conditions.get(o.bangbooId)?.activationStatus === 'inactive')
  ) {
    const alternatives = admittedTeamBangbooOptions({
      memberIds: item.agentIds,
      bangbooStarsById: accountStars,
    })
    for (const alternative of alternatives) {
      if (!conditions.has(alternative.bangbooId)) describe(alternative)
    }
    const matches = alternatives.filter(active)
    if (matches.length) {
      // Keep base-skill choices in the free slots, including manual selections.
      const retained = options.filter((o) => !matches.some((a) => a.bangbooId === o.bangbooId))
      options.splice(0, options.length, ...[...matches, ...retained].slice(0, options.length))
    }
  }
  // Preserve measured order for peers and keep base-skill alternatives available.
  const first =
    pinnedId ?? options.find(active)?.bangbooId ?? item.bangbooId ?? options[0]?.bangbooId ?? null
  const index = options.findIndex((option) => option.bangbooId === first)
  if (index > 0) options.unshift(...options.splice(index, 1))
  const defaultId = hasScheme ? item.bangbooId : first
  return {
    options,
    conditions,
    starsFor,
    hasScheme,
    defaultId,
    selectedId: (manualId?: string) =>
      item.kind !== 'saved' && manualId && options.some((option) => option.bangbooId === manualId)
        ? manualId
        : defaultId,
  }
}
