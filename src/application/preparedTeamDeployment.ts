import prepared from '../gameDataPacks/generated/team-deployment-overview.3.4.json'
import { currentGameDataSelection } from '../gameDataPacks/currentGameDataSelection'
import { isTeamDeploymentOrder } from './publicTeamDeploymentOrder'

type EvidenceBasis = 'reviewed' | 'guide' | 'mechanic'
const rows: Record<string, (number | string)[]> = prepared.teams
const playOrders: Record<string, (number | string)[]> = prepared.playOrders

/** The published browser only needs the checked order, not the decision inputs. */
export function preparedTeamDeployment(memberIds: readonly string[], playId?: string | null) {
  if (prepared.gameVersion !== currentGameDataSelection.gameVersion) return null
  const members = [...memberIds].sort()
  const key = members.join('|')
  const row = rows[key]
  if (!row) return null
  const playOrder = playId ? playOrders[playId] : undefined
  const slots = playOrder?.[0] === key ? playOrder.slice(1) : row.slice(0, 3)
  const order = slots.map((index) => members[Number(index)]!)
  if (!isTeamDeploymentOrder(order, memberIds)) return null
  return { order, openerAgentId: members[Number(row[3])] ?? null, basis: row[4] as EvidenceBasis }
}
