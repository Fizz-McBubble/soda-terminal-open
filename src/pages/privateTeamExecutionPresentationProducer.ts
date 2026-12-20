import type {
  AccountDecisionRun,
  TargetTeamWarehouseFitQueryResult,
} from '../application/calculationQueryContract'
import {
  teamLoadoutPresentationContract,
  type TeamExecutionPresentationDto,
} from './teamLoadoutPresentationDto'
import { presentTeamExecution } from './teamExecutionPresentation'
import { createTeamExecutionAttributePanel } from './teamExecutionAttributePanel'
import { targetTeamBuildDirectionConditions } from '../application/targetTeamEffectivePotentialConditions'
import { projectReviewedClaretFixedRotationComparison } from '../decision/reviewedClaretFixedRotationComparison'

/** The exact target fit and captured warehouse are required for the 18-disc view. */
export function projectPrivateTeamExecution(
  run: AccountDecisionRun,
  fit: TargetTeamWarehouseFitQueryResult,
  ratedPlayId?: string,
): TeamExecutionPresentationDto {
  const warehouse = run.input.warehouse
  if (!warehouse.accountId) throw new Error('Team presentation requires an account.')
  if (
    fit.memberIds.length !== 3 ||
    new Set(fit.memberIds).size !== 3 ||
    fit.targetExecution.memberIds.length !== 3 ||
    fit.targetExecution.memberIds.some((id) => !fit.memberIds.includes(id))
  )
    throw new Error('Target fit member identity does not match its execution.')
  // Resolve once from the exact fit, before projecting any member. A stale
  // explicit direction must not silently fall back to the default panel.
  const buildDirectionConditions = targetTeamBuildDirectionConditions({
    memberIds: fit.targetExecution.memberIds,
    roster: warehouse.roster,
    potentialByAgentId: fit.effectiveEquipmentParameters?.potentialByAgentId,
    developmentTeamDirection: fit.developmentTeamDirection,
  })
  const attributePanelsByAgent = Object.fromEntries(
    fit.targetExecution.members.flatMap((member) => {
      const agent = warehouse.roster.agents.find((item) => item.agentId === member.agentId)
      return agent
        ? [
            [
              member.agentId,
              createTeamExecutionAttributePanel({
                agent,
                member,
                discs: warehouse.discs,
                wEngines: warehouse.roster.wEngines,
                memberIds: fit.targetExecution.memberIds,
                buildDirectionConditions,
              }),
            ] as const,
          ]
        : []
    }),
  )
  const view = presentTeamExecution(fit.targetExecution, warehouse, fit.warehousePlan.loadouts)
  // Fail closed: a fit that solved 18 unique discs must never be transported as a presentation with
  // empty or partial members. Without this guard the browser would silently render three empty
  // six-disc lists from a "ready" DTO.
  if (fit.status === 'ready' && fit.uniqueDiscCount === 18) {
    const members = view.members.filter((member) => fit.memberIds.includes(member.agentId))
    const discIds = members.flatMap((member) => member.discIds)
    const discFacts = members.flatMap((member) => member.discFacts)
    if (
      members.length !== 3 ||
      members.some((member) => member.discIds.length !== 6 || member.discFacts.length !== 6) ||
      discIds.length !== 18 ||
      new Set(discIds).size !== 18 ||
      discFacts.length !== 18
    )
      throw new Error(
        '目标队伍已求解 18 张唯一驱动盘，但未能读取该方案的六盘记录；已停止返回不一致的结果。',
      )
  }
  const fixedRotationComparison = projectReviewedClaretFixedRotationComparison(
    warehouse,
    fit,
    ratedPlayId,
  )
  return {
    contract: teamLoadoutPresentationContract,
    runId: run.runId,
    accountId: warehouse.accountId,
    inputFingerprint: run.snapshot.fingerprint.inputHash,
    candidateId: fit.candidateId,
    memberIds: [...fit.memberIds] as [string, string, string],
    view,
    attributePanelsByAgent,
    ...(fixedRotationComparison ? { fixedRotationComparison } : {}),
  }
}
