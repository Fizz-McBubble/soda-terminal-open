import type { AccountPlanningDraft } from './types'
import type { AccountRoster } from '../assault/types'
import { isPersonalCurrentReference } from './personalCurrentReference'
import type { DiscSetSelection } from './developmentComparisonParametersSchema'
import { discSetTarget } from './discSetTarget'

/** Derive intent from the saved selection, never from the six discs alone.
 * Deleting/replacing a plan therefore also retires its target on restore and reimport. */
export function savedDiscTarget(
  draft: AccountPlanningDraft,
  agentId: string,
  accountId: string,
  activePlanId?: string | null,
): DiscSetSelection | undefined {
  if (
    draft.accountId !== accountId ||
    draft.state !== 'saved' ||
    draft.savedRole === 'history' ||
    !draft.selection?.agentIds?.includes(agentId)
  )
    return
  const sets =
    draft.kind === 'agent'
      ? activePlanId === draft.id && isPersonalCurrentReference(draft, agentId)
        ? draft.solutionContext?.comparisonParameters?.warehouseFit?.sets
        : undefined
      : draft.kind === 'team' &&
          draft.selection.agentIds.length === 3 &&
          new Set(draft.selection.agentIds).size === 3
        ? draft.teamEquipmentParameters?.discFit?.byAgent[agentId]
        : undefined
  return sets && discSetTarget(sets) ? sets : undefined
}

// Compare at preview and immediately before starting a mark task. An unchanged
// inventory alone cannot prove the same decision if another tab changed the target.
export function discTargetIdentity(
  roster: AccountRoster | undefined,
  drafts: readonly AccountPlanningDraft[],
) {
  const goals =
    roster?.agents.flatMap((a) =>
      a.owned && a.discSetGoal ? [[a.agentId, ...a.discSetGoal]] : [],
    ) ?? []
  const choices = drafts.flatMap((d) => {
    if (d.state !== 'saved' || d.savedRole === 'history' || !d.selection?.agentIds?.length)
      return []
    const sets =
      d.kind === 'agent'
        ? d.solutionContext?.comparisonParameters?.warehouseFit?.sets
        : d.teamEquipmentParameters?.discFit?.byAgent
    if (!sets || !Object.keys(sets).length) return []
    return [
      JSON.stringify([
        d.id,
        d.revision,
        d.savedRole,
        ...d.selection.agentIds,
        Object.entries(sets).sort(([a], [b]) => a.localeCompare(b)),
      ]),
    ]
  })
  if (!goals.length && !choices.length) return ''
  const agents = roster?.agents
    .filter((a) => a.owned)
    .map((a) =>
      JSON.stringify([
        a.agentId,
        a.mindscape,
        a.potentialImage,
        ...(a.equippedDiscIds ?? []).slice().sort(),
      ]),
    )
    .sort()
  return JSON.stringify([goals.sort(([a], [b]) => a!.localeCompare(b!)), choices.sort(), agents])
}
