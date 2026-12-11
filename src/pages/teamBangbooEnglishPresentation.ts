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
  ['指定代理人独立伤害加成', 'Independent damage bonus for the qualifying Agents'],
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

const evidenceCopy = new Map([
  ['本队双场模拟', 'Two simulations of this team'],
  ['体系参考', 'Same-system reference'],
  ['单次招式参考', 'Single-use skill reference'],
  ['机制匹配', 'Mechanics fit'],
  ['资料推荐', 'Guide recommendation'],
  ['资料推荐、同队实战', 'Guide recommendation and same-team gameplay'],
  ['同队实战', 'Same-team gameplay'],
  ['同队记录', 'Same-team record'],
  ['固定配装与出招', 'fixed builds and rotation'],
  [
    '独立固定配装与出招，无招架、无连携',
    'independent fixed builds and rotation, without parries or Chain Attacks',
  ],
  ['固定配装与出招，无招架、无连携', 'fixed builds and rotation, without parries or Chain Attacks'],
  ['固定配装与出招，薇薇安满潜', 'fixed builds and rotation with Vivian at full Potential'],
  ['固定配装与出招，无连携', 'fixed builds and rotation, without Chain Attacks'],
  [
    '固定配装，维琳娜打出失衡后接菲欧妮连携，跳过其余连携',
    'fixed builds, with Phoenix’s Chain Attack after Velina triggers Stun and the other Chain Attacks skipped',
  ],
  [
    '已计入挽昼专属独立伤害加成与主动技倍率',
    'Includes Sunbringer’s independent damage bonus and the Active Skill multiplier.',
  ],
  [
    '已计入知更鸟／卡芙卡专属独立伤害加成与异常积蓄倍率',
    'Includes Robin’s or Kafka’s independent damage bonus and the Anomaly Buildup multiplier.',
  ],
  [
    '已计入叶瞬光专属倍率加成（以太帷幕期间额外追加召唤）',
    'Includes the Ye Shunguang multiplier and the extra summon during Ether Veil.',
  ],
  [
    '已计入蕾米埃尔专属全增益必触发与连携倍率加成',
    'Includes the guaranteed benefits with Remielle Dan and the Chain Attack multiplier.',
  ],
  [
    '已计入云岿山阵营全招式增伤（队友施放终结技还可缩短主动技冷却）',
    'Includes the Yunkui Summit damage bonus. Agent Ultimates can shorten the Active Skill cooldown.',
  ],
  [
    '已计入奥波勒斯阵营协同（队友触发追加攻击可叠层提高下一次主动技伤害）',
    'Includes the Obol Squad synergy. Agent Aftershocks can stack damage for the next Active Skill.',
  ],
  [
    '已计入坎卜斯黑枝阵营协同（队友强化特殊技可叠层提高失衡与满层伤害）',
    'Includes Krampus Compliance Authority synergy. Agent EX Special Attacks stack Daze and grant damage at full stacks.',
  ],
  [
    '已计入怪啖屋阵营回能与回血倍率加成',
    'Includes the Spook Shack Energy and healing multipliers.',
  ],
  [
    '基础主动技即提供全队增伤；天琴座阵营额外附带治疗容错',
    'The base Active Skill provides a squad damage benefit. Stars of Lyra also unlocks healing.',
  ],
  [
    '已计入反舌鸟阵营动态形态（按前台职业切换强攻直伤／异常积蓄／击破失衡）',
    'Includes Mockingbird’s changing form. The active Agent’s specialty determines direct damage, Anomaly Buildup, or Daze.',
  ],
  [
    '已计入妄想天使阵营全队攻击增益与异常积蓄加成',
    'Includes the Angels of Delusion squad ATK and Anomaly Buildup bonuses.',
  ],
  [
    '已计入罗斯凯利法阵营协同（触发漩涡或连携提供全队回能与增伤）',
    'Includes the Roscaelifer synergy. Vortex or a Chain Attack grants squad Energy and a damage bonus.',
  ],
  [
    '已计入对空六课阵营感电增伤与异属性异常积蓄协同',
    'Includes Section 6 synergy for damage against Shocked targets and buildup against other Anomalies.',
  ],
  [
    '已计入卡吕冬之子阵营主动技增伤与击败减冷却',
    'Includes Sons of Calydon Active Skill damage and the cooldown reduction after a defeat.',
  ],
  [
    '已计入刑侦特勤组阵营主动技额外追击与连携增伤',
    'Includes Criminal Investigation Special Response Team bonus Active Skill hits and Chain Attack damage.',
  ],
  [
    '已计入维多利亚家政阵营能量回复倍率加成',
    'Includes Victoria Housekeeping Energy restoration scaling.',
  ],
  [
    '已计入白祇重工阵营基础增伤与灼烧／感电增伤',
    'Includes Belobog Heavy Industries base damage and damage against Burning or Shocked enemies.',
  ],
  ['已计入狡兔屋阵营伤害倍率加成', 'Includes the Cunning Hares damage multiplier.'],
  [
    '已计入命破特性必触发与全招式伤害倍率加成',
    'Includes the guaranteed trigger with a Rupture Agent and the damage multiplier.',
  ],
  [
    '攻击增益可覆盖队友输出，选用时留意谁能获得增益、能否赶上爆发',
    'Check which teammates receive the ATK buff and whether it covers their burst.',
  ],
  [
    '增伤收益取决于受益队友及增益覆盖的招式',
    'The damage benefit depends on the recipients and which moves it covers.',
  ],
  [
    '主动与连携可补充直伤，实际贡献取决于命中次数和连携时机',
    'Active Skills and Chain Attacks add direct damage. The contribution depends on hits and Chain Attack timing.',
  ],
  [
    '失衡型参考：可补充失衡值，提前进入失衡窗口（留意爆发节奏对齐）',
    'Adds Daze for an earlier Stun. Time it around the team’s burst.',
  ],
  [
    '回能型参考：补充普通能量、缓解强化特殊技缺口（对非普通能量主轴无效）',
    'Restores regular Energy for EX Special Attacks. Applies to Agents who use regular Energy.',
  ],
  [
    '生存型参考：侧重护盾或治疗，可按队伍的生存需要选用',
    'Offers shields or healing when the squad needs survivability.',
  ],
  [
    '通用辅助参考：侧重功能性辅助与队伍条件适配',
    'Utility support depends on the squad’s needs and activation requirements.',
  ],
  [
    '异常型提示：收益随队伍异常占比与紊乱节奏波动较大，建议按实战手感微调',
    'The benefit varies with the team’s Anomaly share and Disorder timing. Adjust based on the fight.',
  ],
  [
    '已比较随机回血、护盾和回能分支，游戏未公布概率',
    'The comparison includes random healing, shields, and Energy. The game does not publish the odds.',
  ],
  [
    '命中时机和失衡窗口会影响扑击布的表现',
    'Sumoboo’s results depend on hit timing and Stun windows.',
  ],
  [
    '首次主动命中时机合适时可超过「帕姆」',
    'A well-timed first Active Skill hit can outperform Pom-Pom.',
  ],
  [
    '整场贡献随命中次数和连携时机变化',
    'Total contribution varies with hit count and Chain Attack timing.',
  ],
])

export function localizedBangbooEvidenceBadge(label: string) {
  return evidenceCopy.get(label) ?? label
}

function englishDamageOutcome(text: string) {
  if (text === '整队伤害与空位接近') return 'Team damage was close to the empty-slot result.'
  const higher = /^整队伤害比空位提高约 (.+)$/u.exec(text)
  if (higher) return `Team damage was about ${higher[1]} higher than with an empty slot.`
  const lower = /^整队伤害比空位低约 (.+)$/u.exec(text)
  if (lower) return `Team damage was about ${lower[1]} lower than with an empty slot.`
  const mixed = /^整队伤害相对空位约 (.+) 至 (.+)$/u.exec(text)
  if (mixed) return `Team damage relative to an empty slot ranged from ${mixed[1]} to ${mixed[2]}.`
  return text
}

function englishEvidenceFragment(text: string): string {
  const exact = evidenceCopy.get(text)
  if (exact) return exact
  const countdown = /^固定配装和出招，按(\d+)秒战斗倒计时模拟，(.+)$/u.exec(text)
  if (countdown)
    return `Simulated a ${countdown[1]}-second countdown with fixed builds and rotation. ${englishDamageOutcome(countdown[2]!)}`
  const full = /^(推荐参考|双场对照|3\.4 双场对照)（(.+)）：(.+)$/u.exec(text)
  if (full) {
    const title = full[1] === '推荐参考' ? 'Recommendation reference' : 'Two-scenario comparison'
    return `${title} with ${localizedBangbooEvidenceBadge(full[2]!)}. ${englishDamageOutcome(full[3]!)}`
  }
  const sameSystem = /^同体系模拟参考（(\d+) 支同星级队）：约 (.+)$/u.exec(text)
  if (sameSystem)
    return `Simulations of ${sameSystem[1]} teams with the same combat system and Bangboo stars gave about ${sameSystem[2]!.replace('～', ' to ')}.`
  const single = /^(\d+) 级邦布对标准单目标命中一次主动技和一次连携技，合计期望直伤约 (.+)$/u.exec(
    text,
  )
  if (single)
    return `A level ${single[1]} Bangboo is expected to deal about ${single[2]} direct damage to a standard target with one Active Skill and one Chain Attack.`
  const anomaly = /^异常类邦布跨队波动较大（已测区间 (.+)），请结合队伍异常节奏选用$/u.exec(text)
  if (anomaly)
    return `Anomaly Bangboo results varied from ${anomaly[1]!.replace('～', ' to ')} across teams. Choose based on the squad’s Anomaly timing.`
  return text + '。'
}

export function localizedBangbooEvidenceLine(text: string) {
  return text.split('。').filter(Boolean).map(englishEvidenceFragment).join(' ')
}
