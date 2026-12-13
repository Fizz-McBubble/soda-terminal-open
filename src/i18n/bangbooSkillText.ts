import { sha256 } from '../application/contentHash'
import englishSkills from './data/bangboo-skills.en.json'

type SkillSlot = 'a' | 'b' | 'c'
type SkillTranslation = { name: string; descriptions: Readonly<Record<string, string>> }
const skillItems: Readonly<
  Partial<Record<string, { skills: Partial<Record<SkillSlot, SkillTranslation>> }>>
> = englishSkills.items
const matchedSkillText = new Map<string, { name: string; description: string }>()

export function localizedSkill<T extends { name: string; description: string }>(
  id: string,
  slot: SkillSlot,
  skill: T,
): T {
  const source = skillItems[id]?.skills[slot]
  if (!source) return skill
  const original = JSON.stringify([skill.name, skill.description])
  const key = `${id}/${slot}/${original}`
  const match = matchedSkillText.get(key)
  if (match) return { ...skill, ...match }
  const description = source.descriptions[sha256(original)]
  if (description === undefined) return skill
  const translated = { name: source.name, description }
  matchedSkillText.set(key, translated)
  return { ...skill, ...translated }
}

export const effectValueLabels = new Map([
  ['[一布之力]状态伤害提升', 'Boo-sted Power damage bonus'],
  ['伤害提升', 'Bangboo Active Skill damage bonus'],
  ['属性异常积蓄值提升', 'Bangboo Active Skill Anomaly Buildup bonus'],
  ['指定代理人独立伤害加成', 'Boo-sted Power damage bonus'],
  ['邦布主动伤害加成', 'Bangboo Active Skill damage bonus'],
  ['邦布主动异常积蓄加成', 'Bangboo Active Skill Anomaly Buildup bonus'],
])

const headings: Record<string, string> = {
  a: 'Active Skill',
  b: 'Additional Ability',
  c: 'Bangboo Chain Attack',
}
const properties: Record<string, string> = {
  伤害倍率: 'DMG Multiplier',
  失衡倍率: 'Daze Multiplier',
}

export function englishBangbooGroup(
  group: import('../gameDataPacks/currentEncyclopedia').CatalogSkillGroup,
  id: string,
) {
  return {
    slot: group.slot,
    title: group.title.replace(/^[^·]+/u, (headings[group.slot] ?? 'Skill') + ' '),
    effects: group.effects.map((effect) => {
      const translated = localizedSkill(id, group.slot as SkillSlot, effect)
      return {
        ...translated,
        properties: effect.properties.map(({ label, value }) => ({
          label: effectValueLabels.get(label) ?? properties[label] ?? label,
          value,
        })),
      }
    }),
  }
}
