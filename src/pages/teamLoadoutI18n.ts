import { teamPresentationOrder } from './teamPresentationOrder'
import { getAgentName as sourceAgentName } from '../application/publicRosterNames'
import { publicAssetCatalog } from '../application/publicAssetCatalog'
import { getAgentName, getBangbooName } from '../i18n/localizedRosterNames'
import { getAppLocale, translate, type AppLocale } from '../i18n'
import type {
  TeamLoadoutOverviewFamily,
  TeamLoadoutOverviewGroup,
  TeamLoadoutOverviewItem,
} from './teamLoadoutOverviewTypes'

const stateLabelEnMap: Readonly<Record<string, string>> = {
  已保存: 'Saved',
  用户已保存: 'Saved',
  同阵容有方案: 'Lineup has a plan',
  现在可用: 'Ready Now',
  保持当前配装: 'Keep Current',
  需要调整: 'Needs Adjustment',
  需要确认: 'Confirm',
  配装未完成: 'Incomplete Loadout',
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
  主要输出: 'Main DPS',
  支援增益: 'Support',
  积累失衡: 'Stun',
  施加异常: 'Anomaly',
  场外输出: 'Off-Field DPS',
  配合触发: 'Activation Partner',
}

export function localizedTeamDefaultReason(): string {
  return getAppLocale() === 'en'
    ? 'Review this team’s loadout and requirements.'
    : '先查看这队的配装与使用条件。'
}

const conditionActionEnglish = new Map([
  ['普攻「扇舞」', 'Dancing Fans'],
  ['普攻「甜心律动」', 'Sweet Melody'],
  ['普攻「偏锋」', 'Sweeping Edge'],
  ['普攻「高压射钉」', 'High-Pressure Spike'],
  ['普攻「跳步刃舞」', 'Dancing Blades'],
  ['普攻「风花」', 'Kazahana'],
  ['Stance:Jougen · 1st-Hit', 'the 1st hit of the Jougen stance Basic Attack'],
  ['已核对的来源动作', 'the reviewed buildup action'],
])

const teamDecisionConditionEnglish = new Map([
  [
    '目标须已有对应原异常，采用实际施加者的属性',
    'The target must already have the required Anomaly. Use the attribute of the Agent who applied it.',
  ],
  [
    '追加结算仍需自身资源与触发动作',
    'The follow-up still requires its own resources and triggering action.',
  ],
  ['不能只靠离场招式代替', 'Use the buildup moves on field.'],
  [
    '离场蓄力不替代这一步',
    'This still requires the on-field action when an off-field charge is available.',
  ],
  [
    '通过朱鸢闪避反击准备霰弹，再交接输出窗口',
    'Use Zhu Yuan’s Dodge Counter to load Enhanced Shotshells before handing off the damage window.',
  ],
  [
    '玩法说明与当前成员不一致，请重新分析后核对',
    'Run the analysis again to get play instructions for the current lineup.',
  ],
  ['常规冰异常与烈霜可以触发紊乱', 'Regular Ice Anomaly and Frost can trigger Disorder.'],
  ['猫又需要至少1级潜能', 'Nekomata needs at least Potential Level 1.'],
  [
    '星见雅1影时，可用三段蓄力主动消除霜灼',
    'At M1, Hoshimi Miyabi can use a stage-3 charge to clear Frostburn.',
  ],
  [
    '维持灼蚀状态，重复异常命中可刷新20秒持续时间',
    'Maintain Sear. Reapplying Anomaly refreshes its 20-second duration.',
  ],
  [
    '莱卡恩招架入场，速切降低冰抗并积累失衡',
    'Bring in Von Lycaon with a parry for a quick swap that lowers Ice RES and builds Daze.',
  ],
  [
    '苍角消耗涡流后切星见雅输出',
    'Spend Soukaku’s Vortex stacks, then switch to Hoshimi Miyabi for damage.',
  ],
  [
    '这组队伍缺少额外的异常或同阵营队友，菲欧妮的额外能力不能视为已激活',
    'Phoenix’s Additional Ability requires another Anomaly Agent or faction teammate. This lineup lacks one.',
  ],
  [
    '另一名异常或同阵营队友可激活黑枝王牌',
    'Another Anomaly Agent or faction teammate can activate Krampus Ace.',
  ],
  [
    '按实际切人顺序维持支援效果',
    'Follow the actual switch order to keep the support effects active.',
  ],
  ['莱卡恩需要解锁潜能以配合克拉蕾', 'Von Lycaon needs Potential unlocked to support Claret.'],
  [
    '他可在前台或后台积攒失衡，也可用快速支援触发星声',
    'He can build Daze on or off field and trigger Astral Voice through Quick Assist.',
  ],
  [
    '扳机需要装备专属音擎才能提供这项减防',
    'Trigger needs her signature W-Engine to provide this DEF reduction.',
  ],
  [
    '注意切人时间与增减益覆盖，由克拉蕾负责主要输出',
    'Time swaps around buff and debuff coverage. Claret handles the main damage.',
  ],
  ['妮可的减防可配合普罗米娅的绽放爆发', 'Use Nicole’s DEF reduction for Promeia’s Abloom burst.'],
  ['苍角提供攻击与冰伤增益', 'Soukaku provides ATK and Ice DMG buffs.'],
  ['安比积累失衡，妮可提供减防', 'Anby builds Daze and Nicole reduces DEF.'],
  ['可琳补充物理伤害，帮助打出强击', 'Corin adds Physical damage to help trigger Assault.'],
  ['妮可提供减防', 'Nicole reduces DEF.'],
  ['赛斯为简提供护盾与异常精通', 'Seth gives Jane Doe a shield and Anomaly Proficiency.'],
  ['他的额外能力可降低异常积蓄抗性', 'His Additional Ability can reduce Anomaly Buildup RES.'],
  [
    '南宫羽积累失衡后，格莉丝可在爆发窗口使用终结技与绽放',
    'After Nangong Yu builds Daze, Grace can use her Ultimate and Abloom during the burst window.',
  ],
  ['柚叶协助触发紊乱', 'Yuzuha helps trigger Disorder.'],
  [
    '格莉丝让敌人保持感电，以满足安东的额外能力',
    'Grace keeps the enemy Shocked for Anton’s Additional Ability.',
  ],
  ['青衣积累失衡并提高失衡伤害倍率', 'Qingyi builds Daze and raises the Stun DMG Multiplier.'],
  [
    '莱特延长失衡窗口后，本可在其中使用两次强化特殊技',
    'After Lighter extends Stun, Ben can fit 2 EX Special Attacks.',
  ],
  ['露西提供攻击增益与连携配合', 'Lucy provides an ATK buff and helps with Chain Attacks.'],
  ['先确认套装触发与效果覆盖', 'Check when the set effect activates and how long it stays active.'],
  ['追加结算还需要自身资源', 'The follow-up still requires its own resources.'],
  [
    '护盾与交接增益只计算实际覆盖的成员',
    'Count shields and handoff buffs for the Agents they actually affect.',
  ],
  ['失衡期增益只在失衡期间生效', 'Stun-window buffs apply while the target is Stunned.'],
  ['需要触发闪避反击，并预留霰弹', 'Trigger a Dodge Counter and save Enhanced Shotshells.'],
])

const teamDecisionReasonEnglish = new Map([
  ['三名成员可以保持当前配装，按这套队伍直接使用', 'All three Agents can use their current gear.'],
  [
    '成员与装备已配齐，按下面的换装操作后即可使用',
    'All Agents and gear are available. Apply the gear changes below to use this team.',
  ],
  [
    '请确认各成员使用的音擎，并按实际情况调整精炼等级',
    'Check each Agent’s W-Engine and refinement level.',
  ],
  [
    '尚未找到三名成员可以同时使用的完整配装，可重新搭配后再查看',
    'No complete loadout was found for all three Agents. Try another setup.',
  ],
  ['积累失衡后交接输出窗口', 'Build Daze before handing off the damage window.'],
  [
    '短时切入用真实常规动作施加异常后交回站场',
    'Switch in briefly to apply Anomaly with regular buildup moves, then hand the field back.',
  ],
  ['不预设紊乱次数', 'The number of Disorder triggers depends on the fight.'],
  ['并以来源动作积累失衡，交接输出窗口', 'Build Daze with the reviewed move before handing off.'],
])

const teamConditionPatterns: [RegExp, (agent: string) => string][] = [
  [
    /^(.+?)须用常规积蓄动作形成目标异常$/u,
    (agent) => `${agent} must apply the Anomaly with regular buildup moves.`,
  ],
  [/^(.+?)需处于潜能激活状态$/u, (agent) => `${agent} needs active Potential.`],
  [
    /^(.+?)须在目标上实际形成原异常$/u,
    (agent) => `${agent} must apply the original Anomaly to the target.`,
  ],
  [/^确认(.+?)实际获得增益$/u, (agent) => `Make sure ${agent} receives the buff.`],
]

const teamReasonPatterns: [RegExp, (agent: string, recipient?: string) => string][] = [
  [/^(.+?)承担本玩法的主要输出$/u, (agent) => `${agent} deals the main damage.`],
  [
    /^(.+?)把(?:已核对的)?增益交给(.+)$/u,
    (agent, other) => `${agent} passes the buff to ${other}.`,
  ],
  [
    /^(.+?)在后台配合(.+?)输出$/u,
    (agent, other) => `${agent} deals off-field damage alongside ${other}.`,
  ],
  [
    /^(.+?)为(.+?)准备所需的原异常$/u,
    (agent, other) => `${agent} applies the Anomaly that ${other} needs.`,
  ],
  [
    /^(.+?)通过实际积蓄动作补充另一种异常$/u,
    (agent) => `${agent} uses buildup moves to apply another Anomaly.`,
  ],
  [
    /^(.+?)负责积累失衡并交出输出窗口$/u,
    (agent) => `${agent} builds Daze and then hands off the damage window.`,
  ],
  [
    /^(.+?)满足(.+?)实际依赖的搭档条件，并以分开的动作窗口参与$/u,
    (agent, other) =>
      `${agent} meets ${other}’s ally requirement and acts during a separate window.`,
  ],
]

const releasedAgentIds = publicAssetCatalog.agents.map((a) => a.stableId)

/** Localize reviewed clauses and the finite play’s generated role sentences. */
export function localizedTeamDecisionLine(
  text: string,
  field: 'condition' | 'reason',
  memberIds: readonly string[] = [],
): string {
  if (getAppLocale() !== 'en' || !/\p{Script=Han}/u.test(text)) return text
  const ids = memberIds.length ? memberIds : releasedAgentIds
  const name = (label: string) => {
    const id = ids.find(
      (candidate) => sourceAgentName(candidate) === label || getAgentName(candidate) === label,
    )
    return id ? getAgentName(id) : undefined
  }
  const catalog = field === 'condition' ? teamDecisionConditionEnglish : teamDecisionReasonEnglish
  const patterns = field === 'condition' ? teamConditionPatterns : teamReasonPatterns
  return text
    .split(/(?<=[。！？；;])/u)
    .flatMap((fragment) => {
      const clause = fragment.trim().replace(/[。！？；;]$/u, '')
      if (!clause) return []
      const exact = catalog.get(clause)
      if (exact) return [exact]
      if (field === 'condition') {
        const buildup = /^(.+?)上场用(.+?)积蓄异常，并在目标上实际触发属性异常$/u.exec(clause)
        if (buildup) {
          const agent = name(buildup[1]!)
          const action = conditionActionEnglish.get(buildup[2]!)
          if (agent && action)
            return [
              `Bring in ${agent} and use ${action} to build and apply the Attribute Anomaly to the target.`,
            ]
        }
      }
      for (const [pattern, translateClause] of patterns) {
        const match = pattern.exec(clause)
        if (!match) continue
        const agent = name(match[1]!)
        const recipient = match[2] ? name(match[2]) : undefined
        if (agent && (!match[2] || recipient)) return [translateClause(agent, recipient)]
      }
      // Keep an unfamiliar source clause intact so it can be reviewed against its evidence.
      return [fragment.trim()]
    })
    .join(' ')
}

export function localizedTeamGroupLabel(group: TeamLoadoutOverviewGroup): string {
  if (getAppLocale() === 'zh-CN') return group.label
  return groupLabelEnMap[group.kind] ?? group.label
}

export function localizedTeamGroupDescription(group: TeamLoadoutOverviewGroup): string {
  if (getAppLocale() === 'zh-CN') return group.description
  return groupDescEnMap[group.kind] ?? group.description
}

export function localizedSavedTeamReason(item: TeamLoadoutOverviewItem, reason: string | null) {
  if (!reason) return reason
  if (item.kind !== 'saved') return localizedTeamDecisionLine(reason, 'reason', item.agentIds)
  if (!item.savedSummary) return reason
  const { discCount, portfolio } = item.savedSummary
  const members = portfolio ? item.agentIds : teamPresentationOrder(item)
  const bangboos = portfolio?.bangbooIds ?? [item.bangbooId]
  return [
    portfolio && translate('teams.saved.teamCount', { count: portfolio.teamCount }),
    members.map(getAgentName).join(' · ') || translate('teams.saved.membersUnrecorded'),
    ...bangboos.map((id) => (id ? getBangbooName(id) : translate('teams.saved.bangbooUnrecorded'))),
    discCount
      ? translate('teams.saved.savedDiscs', { count: discCount })
      : translate('teams.saved.directionOnly'),
  ]
    .filter(Boolean)
    .join(' · ')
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

export function localizedTeamGapOrImpactLine(line: string): string {
  if (getAppLocale() !== 'en' || !/\p{Script=Han}/u.test(line)) return line
  if (line === '进入配装页核对缺盘与共用驱动盘。')
    return 'Open the Loadout page to check missing and shared Drive Discs.'
  if (line === '打开配装页核对仓库、缺盘与共用驱动盘。')
    return 'Open the Loadout page to check your warehouse, missing discs, and shared discs.'
  if (line === '驱动盘尚未配齐。') return 'Drive Discs are not complete yet.'
  const missingTotal = /^本队还缺\s*(\d+)\s*张驱动盘[。.]?$/u.exec(line)
  if (missingTotal) return `This squad still needs ${missingTotal[1]} Drive Disc(s).`
  const slotShort = /^(.+?)的(\d+)号位还缺\s*(\d+)\s*张驱动盘[。.]?$/u.exec(line)
  if (slotShort) return `${slotShort[1]} still needs ${slotShort[3]} Slot ${slotShort[2]} disc(s).`
  const setShort = /^(.+?)共缺\s*(\d+)\s*张「(.+?)」驱动盘[。.]?$/u.exec(line)
  if (setShort) return `${setShort[1]} need ${setShort[2]} more ${setShort[3]} disc(s).`
  const overlap = /^(.+?)需要的驱动盘与队友重叠[。.]?$/u.exec(line)
  if (overlap) return `${overlap[1]}’s needed Drive Discs overlap with teammates.`
  const incomplete = /^(.+?)尚未配齐6张驱动盘[。.]?$/u.exec(line)
  if (incomplete) return `${incomplete[1]} does not have 6 Drive Discs equipped yet.`
  const shared =
    /^与(当前方案|已保存方案|当前及已保存的)「(.+?)」(?:方案)?共用(驱动盘|音擎)；保存本队不会改写(?:该|相关)方案$/u.exec(
      line,
    )
  if (shared) {
    const equip = shared[3] === '音擎' ? 'W-Engine' : 'Drive Discs'
    return `Shares ${equip} with saved plan "${shared[2]}"; saving this team will not overwrite it.`
  }
  return line
}

export function teamPreparationErrorFallback(saved: boolean): string {
  const isEn = getAppLocale() === 'en'
  if (saved)
    return isEn
      ? 'Could not open this saved plan. Your original record is intact; try again.'
      : '暂时无法打开这份保存方案。原记录仍保留，请重试。'
  return isEn
    ? 'Could not finish preparing this team loadout. Your selection is preserved; try again.'
    : '这次配装暂时没有完成，当前选择仍保留，请重试。'
}

export function localizedTeamItemTitle(
  item: TeamLoadoutOverviewItem,
  order?: readonly string[],
): string {
  if (item.kind === 'saved' || item.agentIds.length !== 3) return item.title
  return localizedRosterTitle(item.title, order ?? teamPresentationOrder(item))
}

export function localizedRosterTitle(title: string, order: readonly string[]): string {
  if (order.length !== 3) return title
  // Preserve named recommendations. Only automatically composed three-name
  // titles describe deployment. They must read left-to-right like the portraits.
  if (getAppLocale() === 'zh-CN') {
    // The middle dot inside a name such as 蕾米埃尔·丹 is not a separator.
    const names = title.split(' · ')
    if (names.length !== 3 || !order.every((id) => names.includes(sourceAgentName(id))))
      return title
  }
  return order.map(getAgentName).join(' · ')
}

export function localizedTeamFamilyTitle(
  family: TeamLoadoutOverviewFamily,
  activeItem?: TeamLoadoutOverviewItem,
  activeTitle?: string,
): string {
  if (family.kind === 'saved') return family.title
  const coreIds = family.coreAgentIds
  if (family.variants.length > 1 && coreIds.length > 0 && coreIds.length < 3) {
    return getAppLocale() === 'zh-CN'
      ? family.title
      : `${coreIds.map(getAgentName).join(' · ')} Core`
  }
  const primary = activeItem ?? family.variants[0]
  if (getAppLocale() === 'zh-CN' && family.title !== family.variants[0]?.title) return family.title
  return primary ? (activeTitle ?? localizedTeamItemTitle(primary)) : family.title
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
  // This is a live relationship within the active account, not an equipment fit.
  const trio = (ids: string[]) =>
    ids.length === 3 && new Set(ids).size === 3 ? [...ids].sort().join('|') : null
  const saved = new Set<string>()
  if (!recommendationsBlocked) {
    for (const group of available) {
      if (group.kind !== 'saved') continue
      for (const family of group.items) {
        for (const item of family.variants) {
          const key = trio(item.agentIds)
          if (key && item.kind === 'saved') saved.add(key)
        }
      }
    }
  }
  if (!favoriteAgentIds && !saved.size) return available
  return available.map((group) => ({
    ...group,
    items: group.items.map((family) => {
      const variants = family.variants.map((original) => {
        const item =
          group.kind === 'recommended' &&
          original.kind === 'direction' &&
          original.stateLabel === '待配装' &&
          !original.executionStatus &&
          saved.size &&
          saved.has(trio(original.agentIds) ?? '')
            ? { ...original, stateLabel: '同阵容有方案' }
            : original
        if (!favoriteAgentIds) return item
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
      })
      const primary = variants[0]
      return {
        ...family,
        variants,
        stateLabel:
          primary && primary.stateLabel !== family.variants[0]?.stateLabel
            ? family.stateLabel.replace(/^待配装/u, primary.stateLabel)
            : family.stateLabel,
      }
    }),
  }))
}
