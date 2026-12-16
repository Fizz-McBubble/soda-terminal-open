import { useMemo } from 'react'
import type { CoreWarehouse } from '../../accounts/coreWarehouse'
import { listPreparedBoxDefaultFormations } from '../../decision/preparedBoxFormationRanking'
import { getAgentName } from '../../i18n/localizedRosterNames'

export function EmptyInventoryTeamReference({
  warehouse,
  isEn,
}: {
  warehouse: CoreWarehouse
  isEn: boolean
}) {
  const formations = useMemo(() => {
    const owned = new Set(
      warehouse.roster.agents.filter((agent) => agent.owned).map((agent) => agent.agentId),
    )
    return listPreparedBoxDefaultFormations()
      .filter(({ memberIds }) => memberIds.every((id) => owned.has(id)))
      .sort((left, right) => left.orderGroup - right.orderGroup)
      .slice(0, 6)
  }, [warehouse.roster.agents])

  if (!formations.length) return null

  return (
    <div>
      <h2>{isEn ? 'Formed Team References' : '成型队伍参考'}</h2>
      <ul>
        {formations.map(({ memberIds }) => (
          <li key={memberIds.join('|')}>{memberIds.map(getAgentName).join(' · ')}</li>
        ))}
      </ul>
    </div>
  )
}
