import { publicAssetCatalog } from '../../application/publicAssetCatalog'
import {
  assetAttributeIcons,
  resolveSpecialAttributePanelMapping,
} from '../../application/publicAssetIdentityLabels'
import { getAppLocale, resolveAttributeLabel, resolveSpecialtyLabel } from '../../i18n'
import type { AgentSummary } from './types'

const directoryAttributes = new Map(
  publicAssetCatalog.agents.map((agent) => [agent.stableId, agent.attribute]),
)

export function developmentDirectoryAttribute(agent: AgentSummary) {
  return directoryAttributes.get(agent.agentId) ?? agent.attribute
}

export function matchesAgentAttributeFilter(
  agentAttribute: string | null | undefined,
  selectedFilter: string,
): boolean {
  if (selectedFilter === 'all') return true
  if (!agentAttribute) return false
  return (
    agentAttribute === selectedFilter ||
    resolveSpecialAttributePanelMapping(agentAttribute)?.parentElement === selectedFilter
  )
}

export const attributeIcons: Record<string, { id: string; label: string }> = {
  blazeforge: { id: assetAttributeIcons.blazeforge.id!, label: '燎源属性' },
  electric: { id: 'attribute-electric', label: '电属性' },
  ether: { id: 'attribute-ether', label: '以太属性' },
  fire: { id: 'attribute-fire', label: '火属性' },
  frost: { id: assetAttributeIcons.frost.id!, label: '烈霜属性' },
  ice: { id: 'attribute-ice', label: '冰属性' },
  lumiflux: { id: 'attribute-lumiflux', label: '流明属性' },
  physical: { id: 'attribute-physical', label: '物理属性' },
  wind: { id: 'attribute-wind', label: '风属性' },
}

export function getAttributeFilterOptions() {
  const en = getAppLocale() === 'en'
  return Object.entries(attributeIcons).map(([value, entry]) => ({
    value,
    label: en ? resolveAttributeLabel(value, 'en') : entry.label,
  }))
}

export function getSpecialtyFilterOptions() {
  const en = getAppLocale() === 'en'
  return Object.entries(specialtyIcons).map(([value, entry]) => ({
    value,
    label: en ? resolveSpecialtyLabel(value, 'en') : entry.label,
  }))
}

export const specialtyIcons: Record<string, { id: string; label: string }> = {
  armorer: { id: 'specialty-armorer', label: '锋御特性' },
  anomaly: { id: 'specialty-anomaly', label: '异常特性' },
  damage: { id: 'specialty-attack', label: '强攻特性' },
  defense: { id: 'specialty-defense', label: '防护特性' },
  rupture: { id: 'specialty-rupture', label: '命破特性' },
  stun: { id: 'specialty-stun', label: '击破特性' },
  support: { id: 'specialty-support', label: '支援特性' },
}

export function getDirectoryProgress(agent: AgentSummary) {
  const en = getAppLocale() === 'en'
  let label = ''
  if (agent.status === '已有方案') {
    label = en ? 'Plan Saved' : '方案已保存'
  } else if (agent.status === '培养中') {
    label = en ? 'Favorited' : '已收藏'
  }

  let detail = en ? '' : agent.guideNote?.trim()
  if (!detail) {
    if (agent.status === '已有方案') {
      detail = en ? 'Loadout saved; ready to adjust anytime.' : '配装已保存，可继续调整。'
    } else if (agent.decisionAuthorityState === 'stale') {
      detail = en
        ? 'Account data changed; reanalyze build recommendations.'
        : '账户资料已变化，请重新分析养成建议。'
    } else if (agent.decisionAuthorityState === 'unsupported') {
      detail = en
        ? 'No full 3-Agent squad recommendation available yet.'
        : '当前还没有包含该代理人的完整三人队伍建议。'
    } else {
      detail = en
        ? 'Inspect skill upgrade order, W-Engine picks, and Drive Disc sets.'
        : '查看技能升级顺序、音擎选择和驱动盘搭配。'
    }
  }

  return {
    label,
    detail,
  }
}
