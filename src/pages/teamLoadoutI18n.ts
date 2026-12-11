import { getAgentName } from '../i18n/localizedRosterNames'
import { getAppLocale, translate, type AppLocale } from '../i18n'
import type {
  TeamLoadoutOverviewFamily,
  TeamLoadoutOverviewGroup,
  TeamLoadoutOverviewItem,
} from './teamLoadoutOverviewTypes'

const stateLabelEnMap: Readonly<Record<string, string>> = {
  已保存: 'Saved',
  现在可用: 'Ready Now',
  保持当前配装: 'Keep Current',
  需要调整: 'Needs Adjustment',
  待确认: 'Confirm',
  还缺装备: 'Missing Gear',
  待配装: 'Needs Build',
  可尝试: 'Playable',
  建议补强: 'Short-Term Upgrade',
  需较多培养: 'Long-Term Build',
  优先培养: 'Priority Build',
}

const primaryActionEnMap: Readonly<Record<string, string>> = {
  搭配装备: 'Build Loadout',
  打开保存方案: 'Open Saved Plan',
  查看配装: 'View Loadout',
  进入配装: 'Open Loadout',
  查看方案: 'View Plan',
  调整配装: 'Adjust Loadout',
}

const groupLabelEnMap: Readonly<Record<TeamLoadoutOverviewGroup['kind'], string>> = {
  saved: 'Saved Plans',
  recommended: 'Recommended Teams',
  development: 'Build Directions',
}

const groupDescEnMap: Readonly<Record<TeamLoadoutOverviewGroup['kind'], string>> = {
  saved: 'Open a saved squad plan to review or adjust its gear.',
  recommended: 'Ranked squads built from your owned Agents.',
  development: 'Reference directions for future upgrades.',
}

const roleLabelEnMap: Readonly<Record<string, string>> = {
  主C: 'Main DPS',
  主输出: 'Main DPS',
  副C: 'Sub-DPS',
  副输出: 'Sub-DPS',
  核心: 'Core',
  核心输出: 'Core DPS',
  站场输出: 'On-Field DPS',
  速切输出: 'Quick-Swap DPS',
  击破: 'Stun',
  支援: 'Support',
  辅助: 'Support',
  异常: 'Anomaly',
  副异常: 'Sub-Anomaly',
  防护: 'Defense',
  命破: 'Rupture',
  锋御: 'Armorer',
  生存: 'Sustain',
}

export function localizedTeamGroupLabel(group: TeamLoadoutOverviewGroup): string {
  if (getAppLocale() === 'zh-CN') return group.label
  return groupLabelEnMap[group.kind] ?? group.label
}

export function localizedTeamGroupDescription(group: TeamLoadoutOverviewGroup): string {
  if (getAppLocale() === 'zh-CN') return group.description
  return groupDescEnMap[group.kind] ?? group.description
}

export function localizedTeamStateLabel(label: string): string {
  if (getAppLocale() === 'zh-CN') return label
  const variantMatch = label.match(/^(.+?)\s*·\s*(\d+)\s*种搭配$/u)
  if (variantMatch) {
    const base = stateLabelEnMap[variantMatch[1]!.trim()] ?? variantMatch[1]!.trim()
    return `${base} · ${variantMatch[2]} variants`
  }
  return stateLabelEnMap[label] ?? label
}

export function localizedTeamPrimaryLabel(label: string): string {
  if (getAppLocale() === 'zh-CN') return label
  return primaryActionEnMap[label] ?? label
}

export function localizedTeamRoleLabel(label: string | undefined): string | undefined {
  if (!label || getAppLocale() === 'zh-CN') return label
  return roleLabelEnMap[label] ?? label
}

export function localizedTeamItemTitle(item: TeamLoadoutOverviewItem): string {
  if (getAppLocale() === 'zh-CN') return item.title
  if (item.kind === 'saved') return item.title
  if (item.agentIds.length > 0) return item.agentIds.map(getAgentName).join(' · ')
  return item.title
}

export function localizedTeamFamilyTitle(
  family: TeamLoadoutOverviewFamily,
  activeItem?: TeamLoadoutOverviewItem,
): string {
  if (getAppLocale() === 'zh-CN') return family.title
  if (family.kind === 'saved') return family.title
  const coreIds = family.coreAgentIds
  if (family.variants.length > 1 && coreIds.length > 0 && coreIds.length < 3) {
    return `${coreIds.map(getAgentName).join(' · ')} Core`
  }
  const primary = activeItem ?? family.variants[0]
  if (primary?.agentIds.length) return primary.agentIds.map(getAgentName).join(' · ')
  return family.title
}

/** Favorites are a live display preference. A blocked authority exposes saved plans only. */
export function projectLiveTeamFavorites(
  groups: TeamLoadoutOverviewGroup[],
  favoriteAgentIds: readonly string[] | undefined,
  locale: AppLocale,
  recommendationsBlocked: boolean,
) {
  const available = recommendationsBlocked
    ? groups.filter((group) => group.kind === 'saved')
    : groups
  if (!favoriteAgentIds) return available
  return available.map((group) => ({
    ...group,
    items: group.items.map((family) => ({
      ...family,
      variants: family.variants.map((item) => {
        const matches = item.agentIds.filter((id) => favoriteAgentIds.includes(id))
        return {
          ...item,
          favoriteMatchCount: matches.length,
          favoriteLabel: matches.length
            ? translate(
                'teams.favoriteContains',
                {
                  agents: matches.map(getAgentName).join(locale === 'en' ? ', ' : '、'),
                },
                locale,
              )
            : null,
          favoriteReason: null,
        }
      }),
    })),
  }))
}
