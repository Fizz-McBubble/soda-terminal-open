import { isTeamDeploymentOrder } from './publicTeamDeploymentOrder'
import { preparedTeamDeployment } from './preparedTeamDeployment'

const localOrderTeamMembers =
  import.meta.env.VITE_SODA_PUBLIC_BUILD === 'true'
    ? null
    : (await import('../decision/teamDeployment')).orderTeamMembers

/** Prefer the supplied order, then a versioned exact-team recommendation. */
export function orderTeamMembersForDisplay<T>(
  members: readonly T[],
  memberId: (member: T) => string,
  order?: readonly string[],
  playId?: string | null,
): T[] {
  const ids = members.map(memberId)
  const effectiveOrder = isTeamDeploymentOrder(order, ids)
    ? order
    : preparedTeamDeployment(ids, playId)?.order
  if (!effectiveOrder) return localOrderTeamMembers?.(members, memberId) ?? [...members]
  const byId = new Map(members.map((member) => [memberId(member), member]))
  return effectiveOrder.map((id) => byId.get(id)!)
}
