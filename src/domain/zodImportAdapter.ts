import entityNamesEn from '../i18n/data/entity-names.en.json'
import {
  driveDiscImportFormat,
  driveDiscImportFormatVersion,
  standardDriveDiscImportSchema,
  type StandardDriveDiscImport,
} from './discImportSchema'
import type { StatKey } from './schemas'

export const zodDriveDiscAdapterId = 'zenless-optimizer-zod'

type DiscRarity = 'B' | 'A' | 'S'

const subStatStepByRarity: Readonly<Record<DiscRarity, Partial<Record<StatKey, number>>>> = {
  S: {
    hp_flat: 112,
    hp_percent: 3,
    atk_flat: 19,
    atk_percent: 3,
    def_flat: 15,
    def_percent: 4.8,
    crit_rate: 2.4,
    crit_dmg: 4.8,
    anomaly_proficiency: 9,
    pen: 9,
  },
  A: {
    hp_flat: 75,
    hp_percent: 2,
    atk_flat: 13,
    atk_percent: 2,
    def_flat: 10,
    def_percent: 3.2,
    crit_rate: 1.6,
    crit_dmg: 3.2,
    anomaly_proficiency: 6,
    pen: 6,
  },
  B: {
    hp_flat: 37,
    hp_percent: 1,
    atk_flat: 6,
    atk_percent: 1,
    def_flat: 5,
    def_percent: 1.6,
    crit_rate: 0.8,
    crit_dmg: 1.6,
    anomaly_proficiency: 3,
    pen: 3,
  },
}

const zodStatKeyMap: Readonly<Record<string, StatKey>> = {
  hp: 'hp_flat',
  hp_flat: 'hp_flat',
  hp_: 'hp_percent',
  hp_percent: 'hp_percent',
  hp_pct: 'hp_percent',
  atk: 'atk_flat',
  atk_flat: 'atk_flat',
  atk_: 'atk_percent',
  atk_percent: 'atk_percent',
  atk_pct: 'atk_percent',
  def: 'def_flat',
  def_flat: 'def_flat',
  def_: 'def_percent',
  def_percent: 'def_percent',
  def_pct: 'def_percent',
  crit_: 'crit_rate',
  crit_rate: 'crit_rate',
  critrate: 'crit_rate',
  critrate_: 'crit_rate',
  crit_dmg_: 'crit_dmg',
  crit_dmg: 'crit_dmg',
  critdmg: 'crit_dmg',
  critdmg_: 'crit_dmg',
  anomprof: 'anomaly_proficiency',
  anomaly_proficiency: 'anomaly_proficiency',
  anomalyproficiency: 'anomaly_proficiency',
  pen: 'pen',
  pen_: 'pen_ratio',
  pen_ratio: 'pen_ratio',
  penratio: 'pen_ratio',
  penratio_: 'pen_ratio',
  impact: 'impact',
  impact_: 'impact',
  anommas: 'anomaly_mastery',
  anommas_: 'anomaly_mastery',
  anomaly_mastery: 'anomaly_mastery',
  anomalymastery: 'anomaly_mastery',
  enerregen: 'energy_regen',
  enerregen_: 'energy_regen',
  energy_regen: 'energy_regen',
  energyregen: 'energy_regen',
  energyregen_: 'energy_regen',
  physical_dmg_: 'physical_dmg',
  physical_dmg: 'physical_dmg',
  physicaldmg: 'physical_dmg',
  physicaldmgbonus: 'physical_dmg',
  fire_dmg_: 'fire_dmg',
  fire_dmg: 'fire_dmg',
  firedmg: 'fire_dmg',
  firedmgbonus: 'fire_dmg',
  ice_dmg_: 'ice_dmg',
  ice_dmg: 'ice_dmg',
  icedmg: 'ice_dmg',
  icedmgbonus: 'ice_dmg',
  electric_dmg_: 'electric_dmg',
  electric_dmg: 'electric_dmg',
  electricdmg: 'electric_dmg',
  electricdmgbonus: 'electric_dmg',
  wind_dmg_: 'wind_dmg',
  wind_dmg: 'wind_dmg',
  winddmg: 'wind_dmg',
  winddmgbonus: 'wind_dmg',
  ether_dmg_: 'ether_dmg',
  ether_dmg: 'ether_dmg',
  etherdmg: 'ether_dmg',
  etherdmgbonus: 'ether_dmg',
}

function compactIdentityKey(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
}

function buildCompactReverseIndex(entries: Readonly<Record<string, string>>): Map<string, string> {
  const index = new Map<string, string>()
  for (const [stableId, enName] of Object.entries(entries)) {
    index.set(compactIdentityKey(stableId), stableId)
    index.set(compactIdentityKey(enName), stableId)
  }
  return index
}

const discSetCompactIndex = buildCompactReverseIndex(entityNamesEn.driveDiscSets)
const wEngineCompactIndex = buildCompactReverseIndex(entityNamesEn.wengines)
const agentCompactIndex = buildCompactReverseIndex(entityNamesEn.agents)

// Zenless Optimizer 5ef2a363, dm/wengine/wengineIdMap.json. These three
// export identifiers differ from the current English display names.
for (const [key, id] of Object.entries({
  CandlelitScheme: 'wengine-13022',
  IncarceratingGrip: 'wengine-14163',
  PlumeOfRebirth: 'wengine-14164',
}))
  wEngineCompactIndex.set(compactIdentityKey(key), id)

const extraAgentShortAliases: Readonly<Record<string, string>> = {
  miyabi: 'agent-miyabi',
  harumasa: 'agent-harumasa',
  yanagi: 'agent-yanagi',
  lycaon: 'agent-lycaon',
  jane: 'agent-jane',
  astra: 'agent-astra',
  manato: 'agent-manato',
  nangong: 'agent-nangong',
  sigrid: 'agent-sigrid',
  remielle: 'agent-remielle',
  billykid: 'agent-billy',
  orphie: 'agent-orphie-magus',
  soldier0anby: 'agent-soldier-0-anby',
  silveranby: 'agent-soldier-0-anby',
  soldier11: 'agent-soldier-11',
}

for (const [alias, stableId] of Object.entries(extraAgentShortAliases)) {
  agentCompactIndex.set(alias, stableId)
}

export function isZodExportInput(input: unknown): input is Record<string, unknown> {
  return Boolean(
    input && typeof input === 'object' && (input as Record<string, unknown>).format === 'ZOD',
  )
}

export function resolveZodStatKey(raw: string): StatKey | undefined {
  const lowered = raw.trim().toLowerCase()
  return (
    zodStatKeyMap[lowered] ??
    zodStatKeyMap[lowered.replace(/[\s-]+/g, '_')] ??
    zodStatKeyMap[compactIdentityKey(lowered)]
  )
}

export function resolveZodDiscSetId(setKey: string): string | undefined {
  return discSetCompactIndex.get(compactIdentityKey(setKey))
}

export function resolveZodAgentId(characterKey: string): string | undefined {
  return agentCompactIndex.get(compactIdentityKey(characterKey))
}

export function resolveZodWEngineId(wEngineKey: string): string | undefined {
  return wEngineCompactIndex.get(compactIdentityKey(wEngineKey))
}

function normalizeZodRarity(raw: unknown): DiscRarity | unknown {
  if (raw === 'S' || raw === 'A' || raw === 'B') return raw
  if (raw === 5 || raw === '5') return 'S'
  if (raw === 4 || raw === '4') return 'A'
  if (raw === 3 || raw === '3') return 'B'
  return raw
}

function normalizeZodSlot(raw: unknown): number {
  if (typeof raw === 'number') return raw
  if (typeof raw === 'string' && /^[1-6]$/.test(raw.trim())) return Number(raw.trim())
  return Number.NaN
}

function roundStatValue(value: number): number {
  return Math.round(value * 100) / 100
}

function normalizeZodSubStat(
  raw: Record<string, unknown>,
  rarity: DiscRarity | unknown,
): { stat: string; value: number; upgrades: number } {
  const rawKey = String(raw.key ?? raw.stat ?? raw.name ?? '')
  const statKey = resolveZodStatKey(rawKey)
  const stat = statKey ?? rawKey
  const step =
    statKey && (rarity === 'S' || rarity === 'A' || rarity === 'B')
      ? subStatStepByRarity[rarity][statKey]
      : undefined

  const hasExplicitValue =
    typeof raw.value === 'number' && Number.isFinite(raw.value) && raw.value > 0
  const rawUpgrades =
    typeof raw.upgrades === 'number' && Number.isInteger(raw.upgrades)
      ? raw.upgrades
      : typeof raw.rolls === 'number' && Number.isInteger(raw.rolls)
        ? raw.rolls
        : undefined

  if (!hasExplicitValue && step !== undefined && rawUpgrades !== undefined && rawUpgrades >= 1) {
    // Standard ZOD stores total rolls (1 = initial roll / 0 additional upgrades, 6 = +5).
    const upgrades = Math.min(5, Math.max(0, rawUpgrades - 1))
    return { stat, value: roundStatValue(step * (upgrades + 1)), upgrades }
  }

  if (hasExplicitValue) {
    const value = raw.value as number
    if (step !== undefined) {
      if (rawUpgrades !== undefined) {
        if (rawUpgrades >= 0 && Math.abs(step * (rawUpgrades + 1) - value) <= 0.051) {
          return { stat, value, upgrades: rawUpgrades }
        }
        if (rawUpgrades >= 1 && Math.abs(step * rawUpgrades - value) <= 0.051) {
          return { stat, value, upgrades: rawUpgrades - 1 }
        }
      } else {
        const inferredRolls = Math.round(value / step)
        if (
          inferredRolls >= 1 &&
          inferredRolls <= 6 &&
          Math.abs(step * inferredRolls - value) <= 0.051
        ) {
          return { stat, value, upgrades: inferredRolls - 1 }
        }
      }
    }
    return { stat, value, upgrades: rawUpgrades ?? 0 }
  }

  return {
    stat,
    value: typeof raw.value === 'number' ? raw.value : 0,
    upgrades: rawUpgrades !== undefined ? Math.max(0, rawUpgrades - 1) : 0,
  }
}

export function normalizeZodDriveDiscs(input: Record<string, unknown>): StandardDriveDiscImport {
  const rawDiscs = Array.isArray(input.discs) ? (input.discs as Record<string, unknown>[]) : []
  // ZZZ Packet Capture v1 can include a per-item u32. Never substitute the
  // account UID, an array index, or a possibly unrelated exporter's numeric key.
  const occurrences = new Map<number, number>()
  if (input.format === 'ZOD' && input.version === 1 && input.source === 'ZZZ Packet Capture') {
    for (const row of rawDiscs) {
      const uid = row?.uid
      if (typeof uid === 'number' && Number.isInteger(uid) && uid > 0 && uid <= 0xffffffff)
        occurrences.set(uid, (occurrences.get(uid) ?? 0) + 1)
    }
  }
  return standardDriveDiscImportSchema.parse({
    format: driveDiscImportFormat,
    formatVersion: driveDiscImportFormatVersion,
    source: {
      adapter: zodDriveDiscAdapterId,
      sourceFile:
        typeof input.source === 'string' && input.source.trim() ? input.source : 'zod.json',
    },
    batch: {},
    discs: rawDiscs.map((disc) => {
      const rarity = normalizeZodRarity(disc.rarity)
      const rawSetKey = String(disc.setKey ?? disc.setName ?? disc.set ?? '')
      const setId = rawSetKey ? resolveZodDiscSetId(rawSetKey) : undefined
      const rawMainStat = String(disc.mainStatKey ?? disc.mainStat ?? '')
      const mainStat = resolveZodStatKey(rawMainStat) ?? rawMainStat
      const rawSubs = Array.isArray(disc.substats)
        ? (disc.substats as Record<string, unknown>[])
        : Array.isArray(disc.subStats)
          ? (disc.subStats as Record<string, unknown>[])
          : []
      return {
        id:
          typeof disc.id === 'string' && disc.id.trim()
            ? disc.id
            : typeof disc.uid === 'number' && occurrences.get(disc.uid) === 1
              ? 'zod-item:' + disc.uid
              : undefined,
        setId,
        setName: rawSetKey || undefined,
        slot: normalizeZodSlot(disc.slotKey ?? disc.slot),
        level: Number(disc.level ?? 0),
        rarity,
        mainStat,
        subStats: rawSubs
          .filter((entry) => Boolean(entry && (entry.key || entry.stat || entry.name)))
          .map((entry) => normalizeZodSubStat(entry, rarity)),
        locked: Boolean(disc.lock ?? disc.locked),
      }
    }),
  })
}

export type ZodAccountExportSummary = Readonly<{
  version: number | null
  source: string | null
  discCount: number
  characterCount: number
  wEngineCount: number
  resolvedAgentIds: readonly string[]
  unmatchedCharacterKeys: readonly string[]
  resolvedWEngineIds: readonly string[]
  unmatchedWEngineKeys: readonly string[]
  unmatchedDiscSetKeys: readonly string[]
}>

export function inspectZodAccountExport(input: unknown): ZodAccountExportSummary | null {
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

  const resolvedAgentIds = new Set<string>()
  const unmatchedCharacterKeys: string[] = []
  for (const item of rawChars) {
    const key = typeof item?.key === 'string' ? item.key.trim() : ''
    if (!key) continue
    const stableId = resolveZodAgentId(key)
    if (stableId) resolvedAgentIds.add(stableId)
    else unmatchedCharacterKeys.push(key)
  }

  const resolvedWEngineIds = new Set<string>()
  const unmatchedWEngineKeys: string[] = []
  for (const item of rawWEngines) {
    const key = typeof item?.key === 'string' ? item.key.trim() : ''
    if (!key) continue
    const stableId = resolveZodWEngineId(key)
    if (stableId) resolvedWEngineIds.add(stableId)
    else unmatchedWEngineKeys.push(key)
  }

  const unmatchedDiscSetKeys = new Set<string>()
  for (const item of rawDiscs) {
    const key = typeof item?.setKey === 'string' ? item.setKey.trim() : ''
    if (key && !resolveZodDiscSetId(key)) unmatchedDiscSetKeys.add(key)
  }

  return {
    version: typeof input.version === 'number' ? input.version : null,
    source: typeof input.source === 'string' ? input.source : null,
    discCount: rawDiscs.length,
    characterCount: rawChars.length,
    wEngineCount: rawWEngines.length,
    resolvedAgentIds: [...resolvedAgentIds],
    unmatchedCharacterKeys,
    resolvedWEngineIds: [...resolvedWEngineIds],
    unmatchedWEngineKeys,
    unmatchedDiscSetKeys: [...unmatchedDiscSetKeys],
  }
}
