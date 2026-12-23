import {
  assertBangbooSkillFacts,
  assertRosterAscensionFacts,
  hydrateRosterDefaults,
} from '../accounts/rosterHydration'
import type { WEngineCopy } from '../accounts/wEngineInstanceRules'
import {
  getMindscapeSkillLevelBonus,
  type RegularAgentSkillField,
} from '../accounts/agentProgressionRules'
import { publicAssetCatalog } from '../application/publicAssetCatalog'
import type { AccountRoster, RosterAgent } from '../assault/types'
import { resolveCurrentReleasedIdentity } from '../gameDataPacks/currentReleasedIdentityMap'
import { isZodExportInput, resolveZodAgentId, resolveZodWEngineId } from './zodImportAdapter'

const wEngineNameById = new Map(
  publicAssetCatalog.wengines.map((entry) => [entry.stableId, entry.playerName]),
)

export type ZodRosterAgentRecord = Readonly<{
  agentId: string
  sourceKey: string
  level: number
  ascension: number | null
  mindscape: number
  potentialImage?: number
  skillLevels: {
    basic: number | null
    dodge: number | null
    assist: number | null
    special: number | null
    chain: number | null
    core: number | null
  }
}>

export type ZodRosterWEngineRecord = Readonly<{
  sourceId: string | null
  engineId: string
  sourceKey: string
  level: number
  ascension: number | null
  refinement: number
  equippedAgentId: string | null
}>

export type ZodRosterPreflight = Readonly<{
  version: number | null
  source: string | null
  agents: readonly ZodRosterAgentRecord[]
  wEngines: readonly ZodRosterWEngineRecord[]
  discLocationsByIndex: ReadonlyMap<number, string>
  unmatchedCharacters: readonly string[]
  unmatchedWEngines: readonly string[]
  issues: readonly string[]
  hasRosterData: boolean
}>

export type ZodRosterMergeStats = Readonly<{
  agentsAdded: number
  agentsUpdated: number
  wEnginesImported: number
  equippedWEnginesLinked: number
  equippedDiscsLinked: number
}>

function parseOptionalInt(
  value: unknown,
  min: number,
  max: number,
  label: string,
  issues: string[],
): number | null {
  if (value === undefined || value === null || value === '') return null
  const num = typeof value === 'number' ? value : Number(value)
  if (!Number.isInteger(num) || num < min || num > max) {
    issues.push(`${label} must be an integer between ${min} and ${max} (got ${String(value)}).`)
    return null
  }
  return num
}

function parseDefaultedInt(
  value: unknown,
  fallback: number,
  min: number,
  max: number,
  label: string,
  issues: string[],
): number {
  if (value === undefined || value === null || value === '') return fallback
  const parsed = parseOptionalInt(value, min, max, label, issues)
  return parsed ?? fallback
}

function resolveCanonicalAgentId(rawKey: string): string | undefined {
  const resolved = resolveZodAgentId(rawKey)
  return resolved ? resolveCurrentReleasedIdentity(resolved) : undefined
}

function resolveCanonicalWEngineId(rawKey: string): string | undefined {
  const resolved = resolveZodWEngineId(rawKey)
  return resolved ? resolveCurrentReleasedIdentity(resolved) : undefined
}

function formatCoreLetter(core: number | null): string {
  if (core === null) return '?'
  if (core <= 1) return '0'
  return ['A', 'B', 'C', 'D', 'E', 'F'][Math.min(5, core - 2)] ?? 'F'
}

function formatSkillsSummary(skills: RosterAgent['skillLevels']): string {
  const values = [skills.basic, skills.dodge, skills.assist, skills.special, skills.chain]
  if (values.every((value) => value === null) && skills.core === null) return '未录入'
  const head = values.map((value) => (value === null ? '?' : String(value))).join('/')
  return skills.core === null ? head : `${head} · ${formatCoreLetter(skills.core)}`
}

function slug(value: string): string {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'unknown'
  )
}

export function preflightZodAccountRoster(input: unknown): ZodRosterPreflight | null {
  if (!isZodExportInput(input)) return null

  const rawChars = Array.isArray(input.characters)
    ? (input.characters as Record<string, unknown>[])
    : []
  const rawWEngines = Array.isArray(input.wengines)
    ? (input.wengines as Record<string, unknown>[])
    : Array.isArray(input.wEngines)
      ? (input.wEngines as Record<string, unknown>[])
      : []
  const rawDiscs = Array.isArray(input.discs) ? (input.discs as Record<string, unknown>[]) : []

  const issues: string[] = []
  for (const field of ['characters', 'wengines', 'wEngines']) {
    if (input[field] !== undefined && !Array.isArray(input[field]))
      issues.push(`Invalid ZOD ${field} list.`)
  }
  // ZZZ Packet Capture v1 serializes a constant zero for every Agent (zod.rs).
  // A real zero from other exporters remains an explicit observation.
  const placeholderPotential = input.source === 'ZZZ Packet Capture' && input.version === 1
  // Both v1 writers store paid levels. The optimizer's own database export
  // includes dbVersion. Legacy hand-edited files can already contain bonuses.
  const paidSkills =
    placeholderPotential ||
    (input.source === 'Zenless Optimizer' &&
      input.version === 1 &&
      Number.isInteger(input.dbVersion))
  const agents: ZodRosterAgentRecord[] = []
  const seenAgentIds = new Set<string>()
  const unmatchedCharacters: string[] = []

  for (const raw of rawChars) {
    const sourceKey = typeof raw?.key === 'string' ? raw.key.trim() : ''
    if (!sourceKey) {
      issues.push('ZOD character entry is missing a valid key.')
      continue
    }
    const agentId = resolveCanonicalAgentId(sourceKey)
    if (!agentId) {
      unmatchedCharacters.push(sourceKey)
      continue
    }
    if (seenAgentIds.has(agentId)) {
      issues.push(`Duplicate ZOD character entry resolved to ${agentId} (${sourceKey}).`)
      continue
    }
    seenAgentIds.add(agentId)

    const level = parseDefaultedInt(raw.level, 60, 1, 60, `${sourceKey}.level`, issues)
    const ascension = parseOptionalInt(
      raw.promotion ?? raw.ascension,
      0,
      5,
      `${sourceKey}.promotion`,
      issues,
    )
    const mindscape = parseDefaultedInt(
      raw.mindscape ?? raw.cinema ?? raw.constellation,
      0,
      0,
      6,
      `${sourceKey}.mindscape`,
      issues,
    )
    function skill(key: RegularAgentSkillField) {
      const level = parseOptionalInt(
        raw[key],
        1,
        paidSkills ? 12 : 16,
        `${sourceKey}.${key}`,
        issues,
      )
      if (level === null || !paidSkills) return level
      return level + getMindscapeSkillLevelBonus(key, mindscape)
    }
    const potentialRaw = parseOptionalInt(
      placeholderPotential && raw.potential === 0
        ? raw.potentialImage
        : (raw.potential ?? raw.potentialImage),
      0,
      6,
      `${sourceKey}.potential`,
      issues,
    )
    // Standard ZOD encodes core 0..6 (0=base, 1=A..6=F); Soda stores 1..7 (1=base, 2=A..7=F).
    const rawCore = parseOptionalInt(raw.core, 0, 6, `${sourceKey}.core`, issues)
    const explicitCoreLevel =
      rawCore === null
        ? parseOptionalInt(raw.coreLevel, 1, 7, `${sourceKey}.coreLevel`, issues)
        : rawCore + 1

    agents.push({
      agentId,
      sourceKey,
      level,
      ascension,
      mindscape,
      ...(potentialRaw !== null ? { potentialImage: potentialRaw } : {}),
      skillLevels: {
        basic: skill('basic'),
        dodge: skill('dodge'),
        assist: skill('assist'),
        special: skill('special'),
        chain: skill('chain'),
        core: explicitCoreLevel,
      },
    })
  }

  const wEngines: ZodRosterWEngineRecord[] = []
  const unmatchedWEngines: string[] = []
  for (const raw of rawWEngines) {
    const sourceKey = typeof raw?.key === 'string' ? raw.key.trim() : ''
    if (!sourceKey) {
      issues.push('ZOD W-Engine entry is missing a valid key.')
      continue
    }
    const engineId = resolveCanonicalWEngineId(sourceKey)
    if (!engineId) {
      unmatchedWEngines.push(sourceKey)
      continue
    }
    const level = parseDefaultedInt(raw.level, 1, 0, 60, `${sourceKey}.level`, issues)
    const ascension = parseOptionalInt(
      raw.modification ?? raw.ascension ?? raw.promotion,
      0,
      5,
      `${sourceKey}.modification`,
      issues,
    )
    if (level === 0 && ascension !== null && ascension !== 0)
      issues.push(`${sourceKey}.modification must be zero at level zero.`)
    const refinement = parseDefaultedInt(
      raw.phase ?? raw.refinement,
      1,
      1,
      5,
      `${sourceKey}.phase`,
      issues,
    )
    const rawLocation = typeof raw.location === 'string' ? raw.location.trim() : ''
    const equippedAgentId = rawLocation ? (resolveCanonicalAgentId(rawLocation) ?? null) : null
    wEngines.push({
      sourceId: typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : null,
      engineId,
      sourceKey,
      level,
      ascension,
      refinement,
      equippedAgentId,
    })
  }

  const discLocationsByIndex = new Map<number, string>()
  for (let index = 0; index < rawDiscs.length; index += 1) {
    const rawLocation = rawDiscs[index]?.location
    if (typeof rawLocation !== 'string' || !rawLocation.trim()) continue
    const agentId = resolveCanonicalAgentId(rawLocation)
    if (agentId) discLocationsByIndex.set(index, agentId)
  }

  return {
    version: typeof input.version === 'number' ? input.version : null,
    source: typeof input.source === 'string' ? input.source : null,
    agents,
    wEngines,
    discLocationsByIndex,
    unmatchedCharacters,
    unmatchedWEngines,
    issues,
    hasRosterData: agents.length > 0 || wEngines.length > 0 || discLocationsByIndex.size > 0,
  }
}

export function mergeZodRosterIntoAccountRoster(
  existingRoster: Partial<AccountRoster> | null | undefined,
  preflight: ZodRosterPreflight,
  options: {
    syncedAt?: string
    gameVersion?: string
    discIdByZodIndex?: ReadonlyMap<number, string>
  } = {},
): { roster: AccountRoster; stats: ZodRosterMergeStats } {
  const syncedAt = options.syncedAt ?? new Date().toISOString()
  const base = hydrateRosterDefaults(existingRoster ?? {}, syncedAt)

  const incomingAgentById = new Map(preflight.agents.map((agent) => [agent.agentId, agent]))
  const ordinalByEngine = new Map<string, number>()
  const zodCopies: WEngineCopy[] = []
  const equippedCopyByAgent = new Map<
    string,
    { copy: WEngineCopy; record: ZodRosterWEngineRecord }
  >()

  for (const record of preflight.wEngines) {
    const ordinal = (ordinalByEngine.get(record.engineId) ?? 0) + 1
    ordinalByEngine.set(record.engineId, ordinal)
    const copyId = `zod-wengine-${slug(record.engineId)}-${String(ordinal).padStart(3, '0')}`
    const copy: WEngineCopy = {
      copyId,
      engineId: record.engineId,
      level: record.level,
      refinement: record.refinement,
      equippedAgentId:
        record.equippedAgentId && !equippedCopyByAgent.has(record.equippedAgentId)
          ? record.equippedAgentId
          : null,
      manualSource: 'manual_override',
      refinementManuallySet: true,
    }
    zodCopies.push(copy)
    if (copy.equippedAgentId) {
      equippedCopyByAgent.set(copy.equippedAgentId, { copy, record })
    }
  }

  const observedDiscOwners = new Map<string, string | null>()
  for (const [discIndex, agentId] of preflight.discLocationsByIndex) {
    const discId = options.discIdByZodIndex?.get(discIndex)
    if (discId) {
      const previous = observedDiscOwners.get(discId)
      observedDiscOwners.set(
        discId,
        previous === undefined || previous === agentId ? agentId : null,
      )
    }
  }
  const equippedDiscsByAgent = new Map<string, string[]>()
  for (const [discId, owner] of observedDiscOwners) {
    if (!owner) continue
    const list = equippedDiscsByAgent.get(owner) ?? []
    list.push(discId)
    equippedDiscsByAgent.set(owner, list)
  }

  const zodCopyIds = new Set(zodCopies.map((copy) => copy.copyId))
  const reassignedAgents = new Set(equippedCopyByAgent.keys())
  const preservedWEngines = (base.wEngines ?? [])
    .filter((copy) => !zodCopyIds.has(copy.copyId))
    .map((copy) =>
      copy.equippedAgentId && reassignedAgents.has(copy.equippedAgentId)
        ? { ...copy, equippedAgentId: null }
        : copy,
    )

  let agentsAdded = 0
  let agentsUpdated = 0
  let equippedWEnginesLinked = 0
  let equippedDiscsLinked = 0

  const mergedAgents = base.agents.map((existing): RosterAgent => {
    const canonicalId = resolveCurrentReleasedIdentity(existing.agentId)
    const incoming = incomingAgentById.get(canonicalId)
    const equippedWEngine = equippedCopyByAgent.get(canonicalId)
    const equippedDiscs = equippedDiscsByAgent.get(canonicalId)
    const retainedDiscIds = existing.equippedDiscIds?.filter((id) => {
      const observedOwner = observedDiscOwners.get(id)
      return !observedOwner || observedOwner === canonicalId
    })
    if (!incoming && !equippedWEngine && !equippedDiscs) {
      return retainedDiscIds && retainedDiscIds.length !== existing.equippedDiscIds?.length
        ? { ...existing, equippedDiscIds: retainedDiscIds }
        : existing
    }

    if (!existing.owned) agentsAdded += 1
    else agentsUpdated += 1

    const nextSkillLevels = incoming
      ? {
          basic: incoming.skillLevels.basic ?? existing.skillLevels.basic,
          dodge: incoming.skillLevels.dodge ?? existing.skillLevels.dodge,
          assist: incoming.skillLevels.assist ?? existing.skillLevels.assist,
          special: incoming.skillLevels.special ?? existing.skillLevels.special,
          chain: incoming.skillLevels.chain ?? existing.skillLevels.chain,
          core: incoming.skillLevels.core ?? existing.skillLevels.core,
        }
      : existing.skillLevels

    let nextWEngineDetails = existing.wEngineDetails
    let nextWEngineName = existing.wEngine
    let nextRefinement = existing.refinement
    let nextWEngineCopyId = existing.wEngineCopyId

    if (equippedWEngine) {
      equippedWEnginesLinked += 1
      const { copy, record } = equippedWEngine
      const displayName = wEngineNameById.get(record.engineId) ?? record.sourceKey
      nextWEngineName = displayName
      nextRefinement = record.refinement
      nextWEngineCopyId = copy.copyId
      nextWEngineDetails = {
        id: record.engineId,
        name: displayName,
        level: record.level,
        ...(record.ascension !== null ? { ascension: record.ascension } : {}),
        refinement: record.refinement,
      }
    }

    let nextEquippedDiscIds = retainedDiscIds ?? existing.equippedDiscIds
    if (equippedDiscs && equippedDiscs.length > 0) {
      equippedDiscsLinked += equippedDiscs.length
      nextEquippedDiscIds = equippedDiscs
    }

    return {
      ...existing,
      owned: true,
      level: incoming ? incoming.level : existing.level,
      ...(incoming && incoming.ascension !== null ? { ascension: incoming.ascension } : {}),
      mindscape: incoming ? incoming.mindscape : existing.mindscape,
      ...(incoming && incoming.potentialImage !== undefined
        ? { potentialImage: incoming.potentialImage }
        : {}),
      skillLevels: nextSkillLevels,
      skills: formatSkillsSummary(nextSkillLevels),
      wEngine: nextWEngineName,
      refinement: nextRefinement,
      wEngineDetails: nextWEngineDetails,
      wEngineCopyId: nextWEngineCopyId,
      equippedDiscIds: nextEquippedDiscIds,
      currentEquipment:
        equippedWEngine || (equippedDiscs && equippedDiscs.length > 0)
          ? 'known'
          : existing.currentEquipment,
      completeness: incoming ? 'complete' : existing.completeness,
      source: 'external_export',
      manualSource: null,
      progressionManuallySet: true,
      agentVersion: options.gameVersion ?? existing.agentVersion,
      syncedAt,
    }
  })

  const nextRoster = hydrateRosterDefaults(
    {
      ...base,
      agents: mergedAgents,
      wEngines: [...preservedWEngines, ...zodCopies],
      updatedAt: syncedAt,
    },
    syncedAt,
  )
  assertBangbooSkillFacts(nextRoster)
  assertRosterAscensionFacts(nextRoster)

  return {
    roster: nextRoster,
    stats: {
      agentsAdded,
      agentsUpdated,
      wEnginesImported: zodCopies.length,
      equippedWEnginesLinked,
      equippedDiscsLinked,
    },
  }
}
