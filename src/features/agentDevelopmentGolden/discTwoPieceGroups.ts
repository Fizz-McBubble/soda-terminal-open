import { currentDriveDiscRecommendationCatalog } from '../../gameDataPacks/currentDriveDiscRecommendationCatalog'

export type DiscTwoPieceGroup = {
  key: string
  zhLabel: string
  enLabel: string
  setIds: string[]
}

const effectLabels: Readonly<Record<string, { zh: string; en: string }>> = {
  能量自动回复提升20: { zh: '回能 +20%', en: 'ER +20%' },
  异常精通提升30点: { zh: '精通 +30', en: 'AP +30' },
  攻击力提升10: { zh: '攻击 +10%', en: 'ATK +10%' },
  生命值提升10: { zh: '生命 +10%', en: 'HP +10%' },
  防御力提升16: { zh: '防御 +16%', en: 'DEF +16%' },
  暴击率提升8: { zh: '暴击 +8%', en: 'CRIT +8%' },
  暴击伤害提升16: { zh: '暴伤 +16%', en: 'CDMG +16%' },
  穿透率提升8: { zh: '穿透 +8%', en: 'PEN +8%' },
  冲击力提升6: { zh: '冲击 +6%', en: 'Impact +6%' },
  异常掌控提升8: { zh: '掌控 +8%', en: 'AM +8%' },
  物理伤害提升10: { zh: '物理 +10%', en: 'Phys +10%' },
  以太属性伤害提升10: { zh: '以太 +10%', en: 'Ether +10%' },
  冰属性伤害提升10: { zh: '冰伤 +10%', en: 'Ice +10%' },
  火属性伤害提升10: { zh: '火伤 +10%', en: 'Fire +10%' },
  电属性伤害提升10: { zh: '电伤 +10%', en: 'Elec +10%' },
  风属性伤害提升10: { zh: '风伤 +10%', en: 'Wind +10%' },
}

function normalizeEffectKey(text: string) {
  return text.replace(/[。.%％\s]/gu, '')
}

/** Group sets that share an identical 2-piece stat effect (excluding an already chosen 4pc set). */
export function discTwoPieceGroups(excludeSetId?: string): DiscTwoPieceGroup[] {
  const buckets = new Map<string, { raw: string; setIds: string[] }>()
  for (const set of currentDriveDiscRecommendationCatalog) {
    if (set.id === excludeSetId) continue
    const key = normalizeEffectKey(set.twoPieceEffect)
    if (!key || key.includes('待补齐')) continue
    const entry = buckets.get(key)
    if (entry) entry.setIds.push(set.id)
    else buckets.set(key, { raw: set.twoPieceEffect, setIds: [set.id] })
  }
  const groups: DiscTwoPieceGroup[] = []
  for (const [key, { raw, setIds }] of buckets) {
    if (setIds.length < 2) continue
    const mapped = effectLabels[key]
    groups.push({
      key,
      zhLabel: mapped?.zh ?? raw.replace(/。$/u, ''),
      enLabel: mapped?.en ?? raw.replace(/。$/u, ''),
      setIds,
    })
  }
  return groups
}
