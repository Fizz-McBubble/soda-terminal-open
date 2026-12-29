import { resolvePlanningDiscReferences } from '../accounts/planningDiscReferences'
import type { AccountPlanningDraft } from '../accounts/types'
import type { TeamExecution } from '../decision/teamExecutionProjection'
import type { DriveDisc } from '../domain/schemas'
import { hasSavedTeamDiscAllocation, savedTeamDiscCompletion } from './savedTeamDiscCompletion'

export type TeamDiscProposal = {
  execution: TeamExecution
  discs: readonly DriveDisc[]
}

/** Compare the exact overwrite target. A shared set of 18 IDs alone does not establish wearers. */
export function savedTeamDiscChanges(plan: AccountPlanningDraft, proposal?: TeamDiscProposal) {
  const saved = plan.teamExecutionSnapshot
  if (
    !proposal?.execution ||
    !saved ||
    plan.teamPortfolioSnapshot ||
    savedTeamDiscCompletion(plan).status !== 'complete' ||
    !hasSavedTeamDiscAllocation([saved, proposal.execution], proposal.discs) ||
    !resolvePlanningDiscReferences(plan).consistent
  )
    return null

  const changes = []
  for (const { agentId, suggested } of proposal.execution.members) {
    const before = saved.members.find((member) => member.agentId === agentId)?.suggested.discIds
    const allocation = plan.candidateWarehouse?.loadouts.find((row) => row.agentId === agentId)
    if (
      !before ||
      !plan.selection.agentIds.includes(agentId) ||
      (plan.candidateWarehouse && !before.every((id) => allocation?.discIds.includes(id)))
    )
      return null
    const slots = suggested.discIds
      .filter((id) => !before.includes(id))
      .map((id) => proposal.discs.find((disc) => disc.id === id)!.slot)
      .sort((a, b) => a - b)
    if (slots.length) changes.push({ agentId, slots })
  }
  return changes
}
