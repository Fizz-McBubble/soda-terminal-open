import type { AccountPlanningDraft } from './types'
import type { AccountRoster } from '../assault/types'
import { isPersonalCurrentReference } from './personalCurrentReference'
import {
  discGoal,
  memberPreference,
  preferenceOf,
  preferenceKey,
  type DiscGoal,
} from './discPreference'

/** Derive intent from the saved selection, never from the six discs alone.
 * Deleting/replacing a plan therefore also retires its target on restore and reimport. */
export function savedDiscTarget(
  draft: AccountPlanningDraft,
  agentId: string,
  accountId: string,
  activePlanId?: string | null,
): DiscGoal | undefined {
  if (
    draft.accountId !== accountId ||
    draft.state !== 'saved' ||
    draft.savedRole === 'history' ||
    !draft.selection?.agentIds?.includes(agentId)
  )
    return
  if (
    draft.kind === 'agent' &&
    activePlanId === draft.id &&
    isPersonalCurrentReference(draft, agentId)
  )
    return discGoal(draft.solutionContext?.comparisonParameters?.warehouseFit ?? {})
  if (
    draft.kind === 'team' &&
    draft.selection.agentIds.length === 3 &&
    new Set(draft.selection.agentIds).size === 3
  )
    return discGoal(memberPreference(draft.teamEquipmentParameters?.discFit, agentId))
}

// Compare at preview and immediately before starting a mark task. An unchanged
// inventory alone cannot prove the same decision if another tab changed the target.
export function discTargetIdentity(
  roster: AccountRoster | undefined,
  drafts: readonly AccountPlanningDraft[],
) {
  const goals =
    roster?.agents.flatMap((a) =>
      a.owned && a.discSetGoal ? [[a.agentId, preferenceKey(preferenceOf(a.discSetGoal))]] : [],
    ) ?? []
  const choices = drafts.flatMap((d) => {
    if (d.state !== 'saved' || d.savedRole === 'history' || !d.selection?.agentIds?.length)
      return []
    const targets = d.selection.agentIds.flatMap((agentId) => {
      const fit =
        d.kind === 'agent'
          ? d.solutionContext?.comparisonParameters?.warehouseFit
          : memberPreference(d.teamEquipmentParameters?.discFit, agentId)
      return fit?.sets || fit?.mainStats ? [[agentId, preferenceKey(fit)]] : []
    })
    if (!targets.length) return []
    return [JSON.stringify([d.id, d.revision, d.savedRole, ...d.selection.agentIds, targets])]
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
