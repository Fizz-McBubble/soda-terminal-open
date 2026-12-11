import rotations from '../gameDataPacks/data/reviewed-team-rotation-summaries.3.4.json'
import { currentGameDataSelection } from '../gameDataPacks/currentGameDataSelection'
import { isTeamDeploymentOrder, type TeamDeploymentOrder } from './publicTeamDeploymentOrder'

type ReviewedOpening = {
  order: TeamDeploymentOrder
  openerAgentId: string
}

const formationKey = (members: readonly string[]) => [...members].sort().join('|')
const rowsByFormation = new Map<string, typeof rotations.rows>()
for (const row of rotations.rows) {
  const key = formationKey(row.memberIds)
  const rows = rowsByFormation.get(key)
  if (rows) rows.push(row)
  else rowsByFormation.set(key, [row])
}

/** Each adopted order belongs to reviewed members and the current version. */
export function reviewedTeamOpening(memberIds: readonly string[]): ReviewedOpening | null {
  if (rotations.gameVersion !== currentGameDataSelection.gameVersion) return null
  const rows = rowsByFormation.get(formationKey(memberIds))
  if (rows?.length !== 1) return null
  const { deployment } = rows[0]!
  if (
    !deployment ||
    !isTeamDeploymentOrder(deployment.order, memberIds) ||
    !deployment.order.includes(deployment.openerAgentId)
  )
    return null
  return { order: [...deployment.order], openerAgentId: deployment.openerAgentId }
}
