import { matchesAgentSearchQuery } from '../../../application/agentSearchAliases'
import { getAgentSpecialtyLabel } from '../../../i18n/localizedRosterNames'
import {
  resolveDisplayStatLabel,
  resolveDriveDiscSetName,
  resolveEntityName,
  resolveSpecialtyLabel,
  translate,
  type AppLocale,
} from '../../../i18n'
import type { SelectMenuOption } from './SelectMenu'
import type { AssetGoldenProps, CatalogItem, CatalogKind, DiscItem } from './types'

export function showsPlanMark(item: DiscItem) {
  return (
    !item.equippedAgent &&
    !item.protections.includes('equipped') &&
    item.protections.includes('planned')
  )
}

export function incomingDiscSelection(kind: CatalogKind, accountId: string, search: string) {
  if (kind !== 'discs') return undefined
  const params = new URLSearchParams(search)
  return params.get('account') === accountId ? (params.get('selected') ?? undefined) : undefined
}

export function discWorkspacePath(path: string, selectedId: string | undefined, accountId: string) {
  return selectedId
    ? `${path}?selected=${encodeURIComponent(selectedId)}&account=${encodeURIComponent(accountId)}`
    : path
}

export function isOwned(props: AssetGoldenProps, kind: CatalogKind, id: string) {
  if (props.accountId === 'no-account') return false
  if (kind === 'agents') return props.roster.agents.some((row) => row.agentId === id && row.owned)
  if (kind === 'bangboos')
    return props.roster.bangboos.some((row) => row.bangbooId === id && row.owned)
  if (kind === 'wengines')
    return props.roster.agents.some((row) => row.owned && row.wEngineDetails.id === id)
  return false
}

export function specialtyLabel(value: string, locale: AppLocale = 'zh-CN') {
  if (locale === 'en') return resolveSpecialtyLabel(value, 'en')
  return /^\p{Script=Han}+$/u.test(value) ? value : getAgentSpecialtyLabel(value)
}

export function factsLabel(
  props: AssetGoldenProps,
  kind: CatalogKind,
  id: string,
  locale: AppLocale = 'zh-CN',
) {
  if (props.accountId === 'no-account') return ''
  if (kind === 'agents') {
    const row = props.roster.agents.find((x) => x.agentId === id)
    return row?.owned
      ? translate(
          'assets.card.facts.agentOwned',
          { level: row.level, mindscape: row.mindscape },
          locale,
        )
      : ''
  }
  if (kind === 'bangboos') return ''
  if (kind === 'wengines') {
    const count = props.roster.agents.filter((x) => x.owned && x.wEngineDetails.id === id).length
    return count ? translate('assets.card.facts.wengineUsed', { count }, locale) : ''
  }
  return ''
}

export function getCatalogKindLabel(kind: CatalogKind, locale: AppLocale = 'zh-CN') {
  const key = {
    agents: 'assets.tabs.agents',
    wengines: 'assets.tabs.wengines',
    bangboos: 'assets.tabs.bangboos',
    discs: 'assets.tabs.discs',
  }[kind] as
    | 'assets.tabs.agents'
    | 'assets.tabs.wengines'
    | 'assets.tabs.bangboos'
    | 'assets.tabs.discs'
  return translate(key, undefined, locale)
}

export function buildCatalogFilterOptions(
  kind: CatalogKind,
  rows: readonly (CatalogItem | DiscItem)[],
  locale: AppLocale = 'zh-CN',
): {
  statusOptions: SelectMenuOption[]
  primaryFilterOptions: SelectMenuOption[]
  secondaryFilterOptions: SelectMenuOption[]
} {
  const t = (key: Parameters<typeof translate>[0], params?: Record<string, string | number>) =>
    translate(key, params, locale)

  const statusOptions: SelectMenuOption[] =
    kind === 'discs'
      ? [
          { value: 'all', label: t('assets.filter.allUsage') },
          { value: 'equipped', label: t('assets.filter.equipped') },
          { value: 'planned', label: t('assets.filter.planned') },
          { value: 'unprotected', label: t('assets.filter.unprotected') },
        ]
      : [
          {
            value: 'all',
            label: kind === 'wengines' ? t('assets.filter.allUsage') : t('assets.filter.allOwned'),
          },
          {
            value: 'owned',
            label: kind === 'wengines' ? t('assets.filter.inUse') : t('assets.filter.owned'),
          },
          {
            value: 'unowned',
            label:
              kind === 'wengines' ? t('assets.filter.unprotected') : t('assets.filter.unowned'),
          },
        ]

  const primaryFilterOptions: SelectMenuOption[] =
    kind === 'discs'
      ? [
          { value: 'all', label: t('assets.filter.allSets') },
          ...Array.from(
            new Map(
              (rows as DiscItem[]).map((disc) => [
                disc.set.playerName,
                resolveDriveDiscSetName(disc.set.stableId, disc.set.playerName, locale),
              ]),
            ).entries(),
          ).map(([value, label]) => ({ value, label })),
        ]
      : [
          { value: 'all', label: t('assets.filter.allRarities') },
          ...[
            ...new Set((rows as CatalogItem[]).map((row) => row.rarity ?? '').filter(Boolean)),
          ].map((value) => ({ value, label: value })),
        ]

  const secondaryOptions = [
    ...new Set(
      rows.map((row) =>
        kind === 'discs' ? String((row as DiscItem).slot) : ((row as CatalogItem).specialty ?? ''),
      ),
    ),
  ].filter(Boolean)

  const secondaryFilterOptions: SelectMenuOption[] = [
    {
      value: 'all',
      label:
        kind === 'discs'
          ? t('assets.filter.allSlots')
          : kind === 'bangboos'
            ? t('assets.filter.allTypes')
            : t('assets.filter.allSpecialties'),
    },
    ...secondaryOptions.map((value) => ({
      value,
      label:
        kind === 'discs'
          ? t('assets.filter.slotOption', { slot: value })
          : specialtyLabel(value, locale),
    })),
  ]

  return { statusOptions, primaryFilterOptions, secondaryFilterOptions }
}

export function matchesCatalogSearch(
  kind: CatalogKind,
  item: CatalogItem | DiscItem,
  normalizedQuery: string,
): boolean {
  if (!normalizedQuery) return true
  if (kind === 'agents') {
    const agent = item as CatalogItem
    if (matchesAgentSearchQuery(agent.stableId, agent.playerName, normalizedQuery)) return true
    const enName = resolveEntityName('agent', agent.stableId, agent.playerName, 'en')
    return enName.toLocaleLowerCase().includes(normalizedQuery)
  }
  if (kind === 'discs') {
    const disc = item as DiscItem
    const enSetName = resolveDriveDiscSetName(disc.set.stableId, disc.set.playerName, 'en')
    const enMainStat = resolveDisplayStatLabel(disc.mainStat, {
      locale: 'en',
      statKey: disc.mainStatKey,
    })
    return [
      disc.set.playerName,
      enSetName,
      disc.mainStat,
      enMainStat,
      String(disc.slot),
      ...disc.tags,
    ]
      .join(' ')
      .toLocaleLowerCase()
      .includes(normalizedQuery)
  }
  const catalogItem = item as CatalogItem
  const enName = resolveEntityName(
    catalogItem.entityType,
    catalogItem.stableId,
    catalogItem.playerName,
    'en',
  )
  return `${catalogItem.playerName} ${enName}`.toLocaleLowerCase().includes(normalizedQuery)
}
