import type { StatKey } from './schemas'
import { statKeySchema } from './schemas'

const statAliases: Record<string, StatKey> = {
  hp: 'hp_flat',
  hp_flat: 'hp_flat',
  生命值: 'hp_flat',
  hp_percent: 'hp_percent',
  hp_pct: 'hp_percent',
  生命值百分比: 'hp_percent',
  atk: 'atk_flat',
  atk_flat: 'atk_flat',
  攻击力: 'atk_flat',
  atk_percent: 'atk_percent',
  atk_pct: 'atk_percent',
  攻击力百分比: 'atk_percent',
  def: 'def_flat',
  def_flat: 'def_flat',
  防御力: 'def_flat',
  def_percent: 'def_percent',
  def_pct: 'def_percent',
  防御力百分比: 'def_percent',
  crit_rate: 'crit_rate',
  crit: 'crit_rate',
  暴击率: 'crit_rate',
  crit_dmg: 'crit_dmg',
  crit_damage: 'crit_dmg',
  暴击伤害: 'crit_dmg',
  anomaly_proficiency: 'anomaly_proficiency',
  异常精通: 'anomaly_proficiency',
  pen: 'pen',
  穿透值: 'pen',
  pen_ratio: 'pen_ratio',
  穿透率: 'pen_ratio',
  impact: 'impact',
  冲击力: 'impact',
  anomaly_mastery: 'anomaly_mastery',
  异常掌控: 'anomaly_mastery',
  energy_regen: 'energy_regen',
  能量自动回复: 'energy_regen',
  physical_dmg: 'physical_dmg',
  物理属性伤害加成: 'physical_dmg',
  fire_dmg: 'fire_dmg',
  火属性伤害加成: 'fire_dmg',
  ice_dmg: 'ice_dmg',
  冰属性伤害加成: 'ice_dmg',
  electric_dmg: 'electric_dmg',
  电属性伤害加成: 'electric_dmg',
  wind_dmg: 'wind_dmg',
  风属性伤害加成: 'wind_dmg',
  ether_dmg: 'ether_dmg',
  以太属性伤害加成: 'ether_dmg',
}

export function normalizeAlias(value: string) {
  return value.trim().toLocaleLowerCase().replace(/\s+/g, '_')
}

export function resolveStat(value: string) {
  const direct = statKeySchema.safeParse(value)
  if (direct.success) return direct.data
  return statAliases[normalizeAlias(value)] ?? statAliases[value.trim()]
}
