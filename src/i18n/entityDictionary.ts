import { useCallback } from 'react'
import publicAssetStatLabels from '../application/publicAssetStatLabels.data.json'
import type { StatKey } from '../domain/schemas'
import entityNamesEn from './data/entity-names.en.json'
import { getAppLocale, type AppLocale } from './locale'
import { useAppLocale } from './useAppLocale'

export type LocalizableEntityDomain = 'agent' | 'wengine' | 'bangboo' | 'drive_disc_set'

export type StatLabelPair = Readonly<{
  full: string
  short: string
}>

const zhStatLabels: Readonly<Record<StatKey, StatLabelPair>> = {
  hp_flat: { full: '生命值', short: '小生命' },
  hp_percent: { full: '生命值%', short: '大生命' },
  atk_flat: { full: '攻击力', short: '小攻击' },
  atk_percent: { full: '攻击力%', short: '大攻击' },
  def_flat: { full: '防御力', short: '小防御' },
  def_percent: { full: '防御力%', short: '大防御' },
  crit_rate: { full: '暴击率', short: '暴击' },
  crit_dmg: { full: '暴击伤害', short: '暴伤' },
  anomaly_proficiency: { full: '异常精通', short: '精通' },
  pen: { full: '穿透值', short: '穿透值' },
  pen_ratio: { full: '穿透率', short: '穿透率' },
  impact: { full: '冲击力', short: '冲击' },
  anomaly_mastery: { full: '异常掌控', short: '掌控' },
  energy_regen: { full: '能量自动回复', short: '充能' },
  physical_dmg: { full: '物理伤害加成', short: '物伤' },
  fire_dmg: { full: '火属性伤害加成', short: '火伤' },
  ice_dmg: { full: '冰属性伤害加成', short: '冰伤' },
  electric_dmg: { full: '电属性伤害加成', short: '电伤' },
  wind_dmg: { full: '风属性伤害加成', short: '风伤' },
  ether_dmg: { full: '以太伤害加成', short: '以太伤' },
}

const zhAttributeLabels: Readonly<Record<string, string>> = {
  physical: '物理',
  fire: '火',
  ice: '冰',
  frost: '烈霜',
  electric: '电',
  wind: '风',
  ether: '以太',
  'auric-ink': '玄墨',
  blazeforge: '燎源',
  lumiflux: '流光',
}

const zhSpecialtyLabels: Readonly<Record<string, string>> = {
  attack: '强攻',
  damage: '强攻',
  anomaly: '异常',
  stun: '击破',
  support: '支援',
  defense: '防护',
  rupture: '命破',
  armorer: '锋御',
}

const enAgents: Readonly<Record<string, string>> = entityNamesEn.agents
const enWEngines: Readonly<Record<string, string>> = entityNamesEn.wengines
const enBangboos: Readonly<Record<string, string>> = entityNamesEn.bangboos
const enDriveDiscSets: Readonly<Record<string, string>> = entityNamesEn.driveDiscSets
const enAttributes: Readonly<Record<string, string>> = entityNamesEn.attributes
const enSpecialties: Readonly<Record<string, string>> = entityNamesEn.specialties
const enSpecialAttributes: Readonly<Record<string, string>> = entityNamesEn.specialAttributes
const enFactions: Readonly<Record<string, string>> = entityNamesEn.factions
const enStats: Readonly<Record<StatKey, StatLabelPair>> = entityNamesEn.stats

// These panel stats are never equippable substats. Keep energy gain distinct
// from passive regeneration and from the resource cap.
const panelStatsEn = new Map([
  ['基础生命值', 'Base HP'],
  ['基础攻击力', 'Base ATK'],
  ['基础防御力', 'Base DEF'],
  ['能量获得效率', 'Energy Generation Rate'],
  ['能量上限', 'Max Energy'],
  ['贯穿力', 'Sheer Force'],
  ['闪能自动累积', 'Adrenaline Regen'],
  ['闪能获得效率', 'Adrenaline Generation Rate'],
  ['闪能最大值', 'Max Adrenaline'],
  ['锐暴伤害', 'Laceration DMG'],
  ['锐能自动累积', 'Sharpness Regen'],
  ['锐能获得效率', 'Sharpness Generation Rate'],
  ['锐能上限', 'Max Sharpness'],
])

const displayStatToKey: ReadonlyMap<string, StatKey> = new Map<string, StatKey>([
  ...(Object.entries(publicAssetStatLabels) as Array<[StatKey, string]>).map(
    ([key, label]) => [label, key] as const,
  ),
  ...(Object.entries(zhStatLabels) as Array<[StatKey, StatLabelPair]>).flatMap(([key, pair]) => [
    [pair.full, key] as const,
    [pair.short, key] as const,
  ]),
  ...(Object.keys(zhStatLabels) as StatKey[]).map((key) => [key, key] as const),
])

const enDomainTables: Readonly<Record<LocalizableEntityDomain, Readonly<Record<string, string>>>> =
  {
    agent: enAgents,
    wengine: enWEngines,
    bangboo: enBangboos,
    drive_disc_set: enDriveDiscSets,
  }

export const entityDictionaryCoverage = entityNamesEn.coverage
export const entityDictionarySourceProjectionId = entityNamesEn.sourceProjectionId

export function resolveEntityName(
  domain: LocalizableEntityDomain,
  stableId: string,
  fallbackName: string,
  locale: AppLocale = getAppLocale(),
): string {
  if (locale === 'zh-CN') return fallbackName
  return enDomainTables[domain][stableId] ?? fallbackName
}

export function resolveAgentName(
  stableId: string,
  fallbackName: string,
  locale: AppLocale = getAppLocale(),
): string {
  return resolveEntityName('agent', stableId, fallbackName, locale)
}

export function resolveWEngineName(
  stableId: string,
  fallbackName: string,
  locale: AppLocale = getAppLocale(),
): string {
  return resolveEntityName('wengine', stableId, fallbackName, locale)
}

export function resolveBangbooName(
  stableId: string,
  fallbackName: string,
  locale: AppLocale = getAppLocale(),
): string {
  return resolveEntityName('bangboo', stableId, fallbackName, locale)
}

export function resolveDriveDiscSetName(
  stableId: string,
  fallbackName: string,
  locale: AppLocale = getAppLocale(),
): string {
  return resolveEntityName('drive_disc_set', stableId, fallbackName, locale)
}

export function resolveStatLabel(
  statKey: StatKey,
  options: { compact?: boolean; locale?: AppLocale } = {},
): string {
  const { compact = false, locale = getAppLocale() } = options
  const table = locale === 'en' ? enStats : zhStatLabels
  const entry = table[statKey]
  if (!entry) return statKey
  return compact ? entry.short : entry.full
}

export function resolveDisplayStatLabel(
  rawStat: string,
  options: { compact?: boolean; locale?: AppLocale; statKey?: string } = {},
): string {
  const { compact = false, locale = getAppLocale(), statKey } = options
  if (locale === 'zh-CN') return rawStat
  const resolvedKey =
    (statKey && displayStatToKey.get(statKey)) || displayStatToKey.get(rawStat.trim())
  if (!resolvedKey) return panelStatsEn.get(rawStat.trim()) ?? rawStat
  return resolveStatLabel(resolvedKey, { compact, locale })
}

export function resolveAttributeLabel(
  attribute: string | null | undefined,
  locale: AppLocale = getAppLocale(),
): string {
  if (!attribute) return ''
  const key = attribute.trim().toLowerCase()
  const table = locale === 'en' ? enAttributes : zhAttributeLabels
  return table[key] ?? attribute
}

export function resolveSpecialtyLabel(
  specialty: string | null | undefined,
  locale: AppLocale = getAppLocale(),
): string {
  if (!specialty) return ''
  const key = specialty.trim().toLowerCase()
  const table = locale === 'en' ? enSpecialties : zhSpecialtyLabels
  return table[key] ?? specialty
}

export function resolveSpecialAttributeLabel(
  label: string | null | undefined,
  locale: AppLocale = getAppLocale(),
): string {
  if (!label) return ''
  if (locale === 'zh-CN') return label
  return enSpecialAttributes[label] ?? label
}

export function resolveFactionLabel(
  factionZh: string | null | undefined,
  locale: AppLocale = getAppLocale(),
): string {
  if (!factionZh) return ''
  if (locale === 'zh-CN') return factionZh
  return enFactions[factionZh] ?? factionZh
}

export function useEntityLocalization() {
  const locale = useAppLocale()
  const entityName = useCallback(
    (domain: LocalizableEntityDomain, stableId: string, fallbackName: string) =>
      resolveEntityName(domain, stableId, fallbackName, locale),
    [locale],
  )
  const agentName = useCallback(
    (stableId: string, fallbackName: string) => resolveAgentName(stableId, fallbackName, locale),
    [locale],
  )
  const wEngineName = useCallback(
    (stableId: string, fallbackName: string) => resolveWEngineName(stableId, fallbackName, locale),
    [locale],
  )
  const bangbooName = useCallback(
    (stableId: string, fallbackName: string) => resolveBangbooName(stableId, fallbackName, locale),
    [locale],
  )
  const driveDiscSetName = useCallback(
    (stableId: string, fallbackName: string) =>
      resolveDriveDiscSetName(stableId, fallbackName, locale),
    [locale],
  )
  const statLabel = useCallback(
    (statKey: StatKey, compact = false) => resolveStatLabel(statKey, { compact, locale }),
    [locale],
  )
  const displayStatLabel = useCallback(
    (rawStat: string, options?: { compact?: boolean; statKey?: string }) =>
      resolveDisplayStatLabel(rawStat, { ...options, locale }),
    [locale],
  )
  const attributeLabel = useCallback(
    (attribute: string | null | undefined) => resolveAttributeLabel(attribute, locale),
    [locale],
  )
  const specialtyLabel = useCallback(
    (specialty: string | null | undefined) => resolveSpecialtyLabel(specialty, locale),
    [locale],
  )
  const factionLabel = useCallback(
    (factionZh: string | null | undefined) => resolveFactionLabel(factionZh, locale),
    [locale],
  )
  return {
    locale,
    entityName,
    agentName,
    wEngineName,
    bangbooName,
    driveDiscSetName,
    statLabel,
    displayStatLabel,
    attributeLabel,
    specialtyLabel,
    factionLabel,
  }
}
