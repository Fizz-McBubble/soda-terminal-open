import type { PlanningEffectRuntimeMember } from './currentPlanningEffectDomain'
import { evaluateCurrentPlanningEffectEntries32 } from './currentPlanningEffectRuntime'
import { planningRuntimeEffectBuckets32 } from './currentPlanningSelfEffects32'
import {
  bindReviewedCommunityPlayConditions32,
  bindReviewedCommunityPlayRecipients32,
  type ReviewedCommunityPlayConditions32,
} from './reviewedCommunityPlayConditions32'

/** Public finite consumer for an explicit gameplay-state input and the real
 * equipped runtime members. The existing expression evaluator supplies every
 * value; the recipient adapter only narrows the resulting source buckets. */
export function evaluateReviewedCommunityPlayEffects32(
  input: ReviewedCommunityPlayConditions32 & { members: readonly PlanningEffectRuntimeMember[] },
) {
  if (
    input.members.length !== input.memberIds.length ||
    new Set(input.members.map((member) => member.agentId)).size !== input.members.length ||
    input.members.some((member) => !input.memberIds.includes(member.agentId))
  )
    return { status: 'unsupported' as const, blockers: ['玩法条件与实际装备成员身份不一致。'] }
  const binding = bindReviewedCommunityPlayConditions32(input)
  if (binding.status !== 'supported') return binding
  const runtime = evaluateCurrentPlanningEffectEntries32(
    {
      memberIds: input.memberIds,
      members: input.members,
      baselineReferencesByAgentId: binding.baselineReferencesByAgentId,
    },
    binding.effectEntries,
  )
  if (runtime.status !== 'supported') return runtime
  const buckets = bindReviewedCommunityPlayRecipients32({
    binding,
    buckets: planningRuntimeEffectBuckets32(runtime.results, input.memberIds),
  })
  return {
    status: 'supported' as const,
    binding,
    baselineReferencesByAgentId: binding.baselineReferencesByAgentId,
    effectResults: runtime.results,
    buckets,
  }
}
