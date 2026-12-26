/** Player-facing identity labels shared by catalog cards and reference details. */
export const assetAttributeIcons: Readonly<Record<string, { label: string; id?: string }>> = {
  electric: { label: '电', id: 'attribute-electric' },
  ether: { label: '以太', id: 'attribute-ether' },
  fire: { label: '火', id: 'attribute-fire' },
  ice: { label: '冰', id: 'attribute-ice' },
  physical: { label: '物理', id: 'attribute-physical' },
  wind: { label: '风', id: 'attribute-wind' },
  lumiflux: { label: '流明', id: 'attribute-lumiflux' },
  frost: { label: '烈霜', id: 'attribute-frost' },
  blazeforge: { label: '燎源', id: 'attribute-blazeforge' },
}
export function getAssetAttributeLabel(key: string | null | undefined) {
  return key ? assetAttributeIcons[key]?.label : undefined
}

export type SpecialAttributePanelMapping = Readonly<{
  label: string
  parentElement: 'ice' | 'fire'
  panelDamageBonusKey: 'iceDamageBonus' | 'fireDamageBonus'
  usesDedicatedBonusStat: false
  expectedSpecialty: 'anomaly' | 'armorer'
  expectedResourceFamily: 'energy' | 'sharpness'
  status: 'released'
  panelWiringNote: string
}>

/**
 * Presentation & panel-family mapping contract for special attributes.
 */
export const SPECIAL_ATTRIBUTE_PANEL_MAPPINGS: Readonly<
  Record<string, SpecialAttributePanelMapping>
> = Object.freeze({
  frost: Object.freeze({
    label: '烈霜',
    parentElement: 'ice',
    panelDamageBonusKey: 'iceDamageBonus',
    usesDedicatedBonusStat: false,
    expectedSpecialty: 'anomaly',
    expectedResourceFamily: 'energy',
    status: 'released',
    panelWiringNote: '共享冰属性伤害加成 (iceDamageBonus) 与常规能量面板族。',
  }),
  blazeforge: Object.freeze({
    label: '燎源',
    parentElement: 'fire',
    panelDamageBonusKey: 'fireDamageBonus',
    usesDedicatedBonusStat: false,
    expectedSpecialty: 'armorer',
    expectedResourceFamily: 'sharpness',
    status: 'released',
    panelWiringNote: '燎源按火属性结算伤害和增益，面板使用火属性伤害加成与锋御锐能。',
  }),
})

export function resolveSpecialAttributePanelMapping(
  attribute: string | null | undefined,
): SpecialAttributePanelMapping | null {
  if (!attribute) return null
  return SPECIAL_ATTRIBUTE_PANEL_MAPPINGS[attribute] ?? null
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
