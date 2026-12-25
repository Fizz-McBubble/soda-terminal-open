import { getPendingReleaseAgentSearchAliases } from '../../application/agentSearchAliases'
import { publicAssetCatalog } from '../../application/publicAssetCatalog'
import { activeReleaseSourceIdentities } from '../../gameDataPacks/active/currentReleaseIdentities'

// Search only in planning views. A clock tick must never promote an agent into the roster.
export function scheduledAgents({
  query = '',
  rarity = 'all',
  attribute = 'all',
  specialty = 'all',
}: { query?: string; rarity?: string; attribute?: string; specialty?: string } = {}) {
  const term = query.toLowerCase().replace(/\s+/gu, '')
  return getPendingReleaseAgentSearchAliases().flatMap((alias) => {
    const id = alias.plannedStableId
    const entry = activeReleaseSourceIdentities.find(
      (row) => row.domain === 'agent' && row.stableId === id,
    )
    if (
      !entry ||
      entry.releaseState !== 'scheduled' ||
      publicAssetCatalog.agents.some((row) => row.stableId === id)
    )
      return []
    if (
      (rarity !== 'all' && rarity !== entry.rarity) ||
      (attribute !== 'all' && attribute !== entry.attribute) ||
      (specialty !== 'all' && specialty !== entry.specialty) ||
      ![entry.displayName, ...alias.aliases].some((name) =>
        name.toLowerCase().replace(/\s+/gu, '').includes(term),
      )
    )
      return []
    return [
      {
        ...entry,
        version: alias.targetVersion,
        phase: alias.phase,
        englishName: alias.englishName,
      },
    ]
  })
}

export type ScheduledAgent = ReturnType<typeof scheduledAgents>[number]
