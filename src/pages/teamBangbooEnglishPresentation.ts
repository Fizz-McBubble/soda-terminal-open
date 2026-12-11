import { sha256 } from '../application/contentHash'
import { getAgentName as sourceAgentName, agentCatalog } from '../application/publicRosterNames'
import type {
  BangbooConditionPresentation,
  BangbooConditionRequirement,
} from '../application/publicBangbooConditionPresentation'
import type { AppLocale } from '../i18n'
import { currentReleasedIdentityMap } from '../gameDataPacks/currentReleasedIdentityMap'
import {
  resolveAgentName,
  resolveAttributeLabel,
  resolveFactionLabel,
  resolveSpecialtyLabel,
} from '../i18n/entityDictionary'
import englishSkills from '../i18n/data/bangboo-skills.en.json'

const englishList = new Intl.ListFormat('en', { type: 'conjunction' })
const englishAlternatives = new Intl.ListFormat('en', { type: 'disjunction' })

type SkillSlot = 'a' | 'b' | 'c'
type SkillTranslation = { name: string; descriptions: Readonly<Record<string, string>> }
const skillItems: Readonly<
  Partial<Record<string, { skills: Partial<Record<SkillSlot, SkillTranslation>> }>>
> = englishSkills.items
const matchedSkillText = new Map<string, { name: string; description: string }>()

const abilityProgressEnglish = new Map([
  ['选择三名不同的代理人后可核对。', 'Choose three different Agents to check this condition.'],
  ['选择 1–5 星后可核对。', 'Choose a star level from 1 to 5 to check this condition.'],
  ['暂无可核对的额外能力资料。', 'Additional Ability details are unavailable.'],
  [
    '成员的穿透招式类型尚未记录，暂不能判断是否满足。',
    'Pierce attack types are missing for this lineup. Activation is unverified.',
  ],
])

const factionNameOverrides = new Map([
  ['faction:defense_force', 'New Eridu Defense Force'],
  ['faction:roscaelifer', 'Roscaelifer'],
])

const explicitAgents = new Map([['agent-kafka', 'Kafka']])

function englishAgent(id: string, sourceName: string) {
  return explicitAgents.get(id) ?? resolveAgentName(id, sourceName, 'en')
}

function englishRequirementCount(row: BangbooConditionRequirement, count: number) {
  const [kind, identity = ''] = row.key.split(':')
  if (kind === 'agent') return englishAgent('agent-' + identity.replaceAll('_', '-'), row.label)

  const plural = count === 1 ? 'Agent' : 'Agents'
  if (kind === 'attack_type' && identity === 'pierce')
    return `${count} ${plural} with Pierce attacks`
  if (kind === 'attribute') return `${count} ${resolveAttributeLabel(identity, 'en')} ${plural}`
  if (kind === 'specialty') return `${count} ${resolveSpecialtyLabel(identity, 'en')} ${plural}`
  if (kind === 'faction') {
    const faction =
      factionNameOverrides.get(row.key) ??
      resolveFactionLabel(row.label.replace(/^「(.+)」成员$/u, '$1'), 'en')
    return `${count} ${faction} ${plural}`
  }
  return `${count} ${row.label}`
}

function englishBangbooRequirements(requirements: BangbooConditionRequirement[]) {
  if (!requirements.length) return 'No squad requirement details are available.'
  const required = (row: BangbooConditionRequirement) => {
    const count = englishRequirementCount(row, row.required)
    return row.key.startsWith('agent:') ? count : `at least ${count}`
  }
  const all = requirements.filter((row) => row.group === 'all').map(required)
  const any = requirements.filter((row) => row.group === 'any').map(required)
  const text = englishList.format([
    ...all,
    ...(any.length ? [englishAlternatives.format(any)] : []),
  ])
  return `Requires ${text}.`
}

function englishBangbooProgress(condition: BangbooConditionPresentation) {
  if (condition.activationStatus === 'active')
    return 'The squad meets the Additional Ability requirements.'
  if (condition.activationStatus === 'unknown')
    return abilityProgressEnglish.get(condition.progressSummary) ?? condition.progressSummary

  const missing = (row: BangbooConditionRequirement) =>
    englishRequirementCount(row, row.missing ?? 0)
  const all = condition.requirements
    .filter((row) => row.group === 'all' && row.met === false)
    .map(missing)
  const any = condition.requirements.filter((row) => row.group === 'any')
  const alternatives =
    any.length && !any.some((row) => row.met) ? englishAlternatives.format(any.map(missing)) : ''
  const requirements = englishList.format([...all, ...(alternatives ? [alternatives] : [])])
  return `Still needs ${requirements}. Base skills are available.`
}

function localizedSkill<T extends { name: string; description: string }>(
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

const effectValueLabels = new Map([
  ['[一布之力]状态伤害提升', 'Boo-sted Power damage bonus'],
  ['伤害提升', 'Bangboo Active Skill damage bonus'],
  ['属性异常积蓄值提升', 'Bangboo Active Skill Anomaly Buildup bonus'],
  ['指定代理人独立伤害加成', 'Boo-sted Power damage bonus'],
  ['邦布主动伤害加成', 'Bangboo Active Skill damage bonus'],
  ['邦布主动异常积蓄加成', 'Bangboo Active Skill Anomaly Buildup bonus'],
])

function englishEffectValues(text: string) {
  return (
    text
      .split('，')
      .map((property) => {
        const match = /^(.+?)\s+(\d+(?:\.\d+)?%)$/u.exec(property)
        const label = match && effectValueLabels.get(match[1]!)
        return label ? `${label} ${match[2]}` : property
      })
      .join('. ') + '.'
  )
}

export function localizedBangbooDetails(
  condition: BangbooConditionPresentation,
  locale: AppLocale,
): BangbooConditionPresentation {
  if (locale !== 'en') return condition
  const id = condition.bangbooId
  const ability = condition.additionalAbility
  const translatedAbility = ability && localizedSkill(id, 'b', ability)
  const additionalAbility =
    ability && translatedAbility && ability !== translatedAbility
      ? {
          ...translatedAbility,
          effectDescription:
            condition.sourceVersion === '3.4' && ability.effectDescription !== ability.description
              ? englishEffectValues(ability.effectDescription)
              : translatedAbility.description,
        }
      : ability
  return {
    ...condition,
    requirementSummary: englishBangbooRequirements(condition.requirements),
    progressSummary: englishBangbooProgress(condition),
    additionalAbility,
    baseSkills: condition.baseSkills.map((skill) => {
      const localized = localizedSkill(id, skill.kind === 'active' ? 'a' : 'c', skill)
      const title = skill.kind === 'active' ? 'Active Skill' : 'Bangboo Chain Attack'
      const level = skill.label.match(/Lv\.\d+$/u)?.[0]
      return { ...localized, label: level ? `${title} · ${level}` : title }
    }),
  }
}

const agentIds = [
  ...agentCatalog.map(([id]) => id),
  ...currentReleasedIdentityMap.entries
    .filter(
      ({ releaseState, stableId }) => releaseState === 'released' && stableId.startsWith('agent-'),
    )
    .map(({ stableId }) => stableId),
]
function englishAgentNames(value: string, memberIds: readonly string[]) {
  const ids = memberIds.length ? memberIds : agentIds
  return englishList.format(
    value.split('、').map((name) => {
      const id = ids.find((candidate) => sourceAgentName(candidate) === name)
      return id ? englishAgent(id, name) : name
    }),
  )
}

const reasonCopy = new Map([
  [
    '当前队伍是否满足额外能力条件尚待确认',
    'The squad’s Additional Ability requirements are unverified.',
  ],
  ['当前资料不足，暂不能确认具体技能效果', 'The exact skill effects are unverified.'],
  ['仍可手动选择这只邦布', 'You can still choose this Bangboo manually.'],
  [
    '额外能力条件待核实，暂未计其加成',
    'The Additional Ability is unverified. Its bonus is excluded.',
  ],
  ['当前队伍未满足额外能力条件', 'The squad does not meet the Additional Ability requirements.'],
  ['基础技能仍可使用', 'Base skills are available.'],
  ['补充邦布专属效果', 'Adds Bangboo-specific effects.'],
  ['可使用基础技能', 'Base skills are available.'],
  ['为输出成员提供攻击增益', 'Grants an ATK buff to the damage dealers.'],
  [
    '提供攻击增益，需留意输出是否依赖攻击力',
    'Grants ATK. Check whether the damage dealer scales with ATK.',
  ],
  ['以邦布异常积蓄配合异常成员', 'Adds Bangboo Anomaly Buildup alongside the Anomaly Agents.'],
  ['补充邦布异常积蓄', 'Adds Bangboo Anomaly Buildup.'],
  ['提高邦布失衡积累', 'Increases Bangboo Daze buildup.'],
  ['提高邦布自身伤害', 'Increases the Bangboo’s own damage.'],
  ['恢复或护盾支援', 'Provides healing or shielding.'],
  ['本队没有普通能量接收者', 'This squad has no recipient for regular Energy.'],
  ['本队无普通能量接受者', 'This squad has no recipient for regular Energy.'],
  ['不能补充命破成员的闪能', 'Rupture Agents use Adrenaline.'],
  ['部分效果需战斗中触发', 'Some effects need a combat trigger.'],
  ['随邦布技能使用次数叠加增益', 'The bonus stacks with Bangboo skill uses.'],
  ['部分效果按概率触发', 'Some effects have a chance to trigger.'],
  ['需实际接触生成物', 'The Agent must touch the pickup.'],
  [
    '随机获得一种增益，各分支概率未公布',
    'Grants one random benefit. The game does not publish the odds.',
  ],
  ['随机获得一种增益，各分支概率未确认', 'Grants one random benefit. The odds are unverified.'],
  [
    '星莹与幻泡生成概率随前场生命值动态变化，需实际接触',
    'Star and bubble odds vary with the active Agent’s HP. The Agent must touch the pickup.',
  ],
  [
    '召唤分支随前场生命值变化，需实际接触',
    'The drop depends on the active Agent’s HP. The Agent must touch the pickup.',
  ],
  ['敌人失衡值超过一半时生效', 'Triggers above half Daze.'],
  ['敌人处于灼烧或感电时追加增益', 'Adds a bonus against Burning or Shocked enemies.'],
  ['对有机敌人追加增益', 'Adds a bonus against organic enemies.'],
  ['击败标记敌人后缩短冷却', 'Defeating a marked enemy shortens the cooldown.'],
  ['敌人处于感电时提升邦布伤害', 'Increases Bangboo damage against Shocked enemies.'],
  [
    '敌人处于其他属性异常时提升邦布异常积蓄',
    'Increases Bangboo Anomaly Buildup against enemies affected by another attribute’s Anomaly.',
  ],
  ['强攻成员在场时提升邦布伤害', 'An Attack Agent on field increases Bangboo damage.'],
  ['击破成员在场时提升邦布失衡', 'A Stun Agent on field increases Bangboo Daze.'],
  [
    '异常成员在场时提升邦布异常积蓄',
    'An Anomaly Agent on field increases Bangboo Anomaly Buildup.',
  ],
  ['成员施放终结技后缩短邦布冷却', 'An Agent’s Ultimate shortens the Bangboo cooldown.'],
  ['成员造成追加攻击后叠加增益', 'An Agent’s Aftershock damage adds a bonus stack.'],
  ['成员施放强化特殊技后叠加失衡增益', 'An Agent’s EX Special Attack adds a Daze bonus stack.'],
  ['叠满后追加伤害增益', 'Full stacks also grant a damage bonus.'],
  ['开启对应以太帷幕后增加召唤物', 'The matching Ether Veil adds a summon.'],
])

const n = '(\\d+(?:\\.\\d+)?)'
const values = (pattern: string) => new RegExp('^' + pattern.replaceAll('#', n) + '$', 'u')

const reasonPatterns: [RegExp, (...numbers: string[]) => string][] = [
  [values('接收#点普通能量'), (amount) => `Restores ${amount} regular Energy.`],
  [values('每场战斗最多触发#次'), (count) => `Up to ${count} triggers per battle.`],
  [values('回复#%邦布生命值上限'), (percent) => `Heals for ${percent}% of the Bangboo’s Max HP.`],
  [
    values('提供#%邦布生命值上限的护盾'),
    (percent) => `Grants a shield equal to ${percent}% of the Bangboo’s Max HP.`,
  ],
  [
    values('普通能量自动回复提高#点/秒'),
    (rate) => `Increases regular Energy Regen by ${rate} per second.`,
  ],
  [
    values('提高连携技异常积蓄#%'),
    (percent) => `Increases Chain Attack Anomaly Buildup by ${percent}%.`,
  ],
  [values('持续#秒'), (seconds) => `Lasts ${seconds} seconds.`],
  [values('#秒至多一次'), (seconds) => `Up to one trigger every ${seconds} seconds.`],
  [
    values('成员触发漩涡或连携后生效，每#秒至多一次'),
    (seconds) =>
      `An Agent’s Vortex or Chain Attack can trigger this once every ${seconds} seconds.`,
  ],
  [
    values('持续基于自身生命值上限为当前操作中角色回复#%生命值'),
    (percent) => `Continuously heals the active Agent for ${percent}% of the Bangboo’s Max HP.`,
  ],
  [
    values('发射果汁弹接触角色回复生命值，技能倍率#%邦布生命值上限'),
    (percent) => `Touch a juice pellet to heal for ${percent}% of the Bangboo’s Max HP.`,
  ],
  [
    values('回复生命值，技能倍率#%邦布生命值上限'),
    (percent) => `Heals for ${percent}% of the Bangboo’s Max HP.`,
  ],
  [
    values('回复生命值，技能倍率#%（生命值基准待核实）'),
    (percent) => `Healing multiplier ${percent}%. The HP basis is unverified.`,
  ],
  [
    values('爱心茶点送达时额外提升#%能量回复（合计回复#点普通能量）'),
    (percent, amount) =>
      `Delivered snacks restore ${percent}% more Energy, for ${amount} regular Energy total.`,
  ],
  [
    values(
      '为处于后场的代理人额外回复本次接触回复量的#%普通能量（仅限后场代理人，前场拾取者不叠加该倍率）',
    ),
    (percent) =>
      `Off-field Agents also gain ${percent}% of the pickup’s regular Energy. The active collector gets the base amount.`,
  ],
  [
    values(
      '额外提升各分支效果（回复#%邦布生命上限/提供#%邦布生命上限护盾/普通能量自动回复提高#点/秒）',
    ),
    (heal, shield, rate) =>
      `The boosted roll heals for ${heal}% of the Bangboo’s Max HP, shields for ${shield}% of its Max HP, or raises regular Energy Regen by ${rate} per second.`,
  ],
  [
    values('周围召唤#枚\\[骑士之星\\]，接触每枚回复#点普通能量（共#枚）'),
    (count, amount) =>
      `Drops ${count} Knight’s Stars nearby. Each pickup restores ${amount} regular Energy.`,
  ],
  [
    values(
      '连续随机召唤#枚\\[幻泡\\]或\\[星莹\\]：接触\\[幻泡\\]回复生命值，技能倍率#%邦布生命值上限',
    ),
    (count, percent) =>
      `Drops ${count} random pickups. Each Spectral Bubble heals for ${percent}% of the Bangboo’s Max HP.`,
  ],
  [
    values('接触\\[星莹\\]回复#点普通能量'),
    (amount) => `Collect a Twinkling Star to restore ${amount} regular Energy.`,
  ],
  [
    values('施加\\[巨星\\]状态时为目标回复#%角色生命值上限'),
    (percent) => `Granting Superstar heals the target for ${percent}% of their Max HP.`,
  ],
  [
    values('触发闪避反击、快速支援或支援突击时，为触发成员提高#%伤害，持续#秒（共#枚胶卷）'),
    (percent, seconds, rolls) =>
      `A Dodge Counter, Quick Assist, or Assist Follow-Up gives the triggering Agent ${percent}% more damage for ${seconds} seconds. Starts with ${rolls} rolls of film.`,
  ],
  [
    values('触发闪避反击、快速支援或支援突击时，为触发成员提高#%伤害，持续#秒'),
    (percent, seconds) =>
      `A Dodge Counter, Quick Assist, or Assist Follow-Up gives the triggering Agent ${percent}% more damage for ${seconds} seconds.`,
  ],
  [
    values('接触骑士之星时为输出成员提供#点攻击增益（持续#秒）'),
    (amount, seconds) =>
      `A Knight’s Star gives the damage dealer ${amount} ATK for ${seconds} seconds.`,
  ],
  [
    values('接触骑士之星时提供#点攻击增益，需留意输出是否依赖攻击力（持续#秒）'),
    (amount, seconds) =>
      `A Knight’s Star gives ${amount} ATK for ${seconds} seconds. Check whether the damage dealer scales with ATK.`,
  ],
  [
    values('施放招式为输出成员提供#点攻击增益（持续#秒）'),
    (amount, seconds) =>
      `Using the skill gives the damage dealers ${amount} ATK for ${seconds} seconds.`,
  ],
  [
    values('施放招式提供#点攻击增益，需留意输出是否依赖攻击力（持续#秒）'),
    (amount, seconds) =>
      `Using the skill gives ${amount} ATK for ${seconds} seconds. Check whether the damage dealer scales with ATK.`,
  ],
]

function englishReasonFragment(fragment: string, memberIds: readonly string[]): string {
  const exact = reasonCopy.get(fragment)
  if (exact) return exact
  const [prefix, content] =
    fragment.match(/^(基础技能|基础技能仍可使用|触发条件|\d星可激活额外能力)：(.+)$/u)?.slice(1) ??
    []
  if (prefix && content) {
    if (prefix === '基础技能仍可使用' && content === '可使用基础技能') {
      return reasonCopy.get(content)!
    }
    const preamble =
      prefix === '基础技能'
        ? ''
        : prefix === '基础技能仍可使用'
          ? 'Base skills are available. '
          : prefix === '触发条件'
            ? ''
            : `The Additional Ability is active at ${prefix[0]}★. `
    return preamble + englishReasonFragment(content, memberIds)
  }
  const damage = /^使(.+?)造成的伤害独立提高(\d+(?:\.\d+)?)%(?:、(.+))?$/u.exec(fragment)
  if (damage) {
    const recipient = englishAgentNames(damage[1]!, memberIds)
    return (
      `${recipient} gain${damage[1]!.includes('、') ? '' : 's'} an independent ${damage[2]}% damage bonus.` +
      (damage[3] ? ' ' + englishReasonFragment(damage[3], memberIds) : '')
    )
  }
  const recipients = /^可为(.+?)补充普通能量$/u.exec(fragment)
  if (recipients)
    return `Restores regular Energy to ${englishAgentNames(recipients[1]!, memberIds)}.`
  const application = /^接受者(.+)$/u.exec(fragment)
  if (application) return `Applies to ${englishAgentNames(application[1]!, memberIds)}.`
  for (const [pattern, template] of reasonPatterns) {
    const match = pattern.exec(fragment)
    if (match) return template(...match.slice(1))
  }
  return fragment + '。'
}

export function localizedBangbooReason(text: string, memberIds: readonly string[] = []): string {
  if (!/\p{Script=Han}/u.test(text)) return text
  const phrases = text
    .split(/[。；;]+/u)
    .map((line) => line.trim())
    .filter(Boolean)
  return [...new Set(phrases.map((phrase) => englishReasonFragment(phrase, memberIds)))].join(' ')
}

export {
  localizedBangbooEvidenceBadge,
  localizedBangbooEvidenceLine,
} from './teamBangbooEnglishEvidence'
