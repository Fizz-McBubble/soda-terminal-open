import { publicAssetCatalog } from './publicAssetCatalog'

const elementByAgentId = new Map<string, string>()
const elementByAgentName = new Map<string, string>()

for (const agent of publicAssetCatalog.agents) {
  if (!agent.attribute) continue
  elementByAgentId.set(agent.stableId, agent.attribute)
  const displayName = agent.playerName?.trim()
  if (displayName) elementByAgentName.set(displayName, agent.attribute)
}

const discSetByName = new Map<string, { entityId: string; name: string }>()
for (const set of publicAssetCatalog.driveDiscSets) {
  const cleanName = set.playerName?.trim()
  if (!cleanName) continue
  const entry = { entityId: set.stableId, name: cleanName }
  discSetByName.set(cleanName, entry)
  discSetByName.set(cleanName.replace(/\s+/g, ''), entry)
}

/** Resolves an agent's canonical element key for subtle workspace ambient tinting. */
export function resolveAgentElement(
  agentId?: string | null,
  agentName?: string | null,
): string | undefined {
  if (agentId) {
    const byId = elementByAgentId.get(agentId)
    if (byId) return byId
  }
  if (agentName) {
    const byName = elementByAgentName.get(agentName.trim())
    if (byName) return byName
  }
  return undefined
}

/** Resolves a drive disc set's canonical stableId from its player-facing name. */
export function resolveDriveDiscSetByName(
  setName?: string | null,
): { entityId: string; name: string } | undefined {
  if (!setName) return undefined
  const trimmed = setName.trim()
  return discSetByName.get(trimmed) ?? discSetByName.get(trimmed.replace(/\s+/g, ''))
}

export type ActiveDiscSetComboItem = {
  name: string
  count: number
  entityId?: string
}

/** Summarizes active 2-piece / 4-piece drive disc sets from a slotted disc collection. */
export function summarizeActiveDiscSets(
  discs: ReadonlyArray<{
    set: string
    visual?: { entityId: string; name: string }
  }>,
): ActiveDiscSetComboItem[] {
  const counts = new Map<string, { name: string; count: number; entityId?: string }>()
  for (const disc of discs) {
    const name = disc.set?.trim()
    if (!name) continue
    const existing = counts.get(name)
    const entityId = disc.visual?.entityId ?? resolveDriveDiscSetByName(name)?.entityId
    if (existing) {
      existing.count += 1
      if (!existing.entityId && entityId) existing.entityId = entityId
    } else {
      counts.set(name, { name, count: 1, entityId })
    }
  }
  return [...counts.values()]
    .filter((entry) => entry.count >= 2)
    .map((entry) => ({
      name: entry.name,
      count: entry.count >= 4 ? 4 : 2,
      entityId: entry.entityId,
    }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'zh-Hans-CN'))
}
