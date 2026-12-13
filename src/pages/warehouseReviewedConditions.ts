import { getAppLocale } from '../i18n/locale'
import { resolveDriveDiscSetName, resolveDisplayStatLabel } from '../i18n/entityDictionary'
import { getCandidateSetLabels, getPublicStatLabel } from '../application/publicCandidateLabels'
import { reviewedTeamDiscDirections } from '../gameDataPacks/reviewedTeamDiscConditions'
import { readableAgentName } from './warehouseFactLabels'

// Only these branches have been checked for this player-facing projection.
const reviewedBranches = new Set([
  'miyoushe-77017654-miyabi-remielle-anomaly',
  'miyoushe-77017654-miyabi-remielle-anomaly-m2plus',
  'miyoushe-77017654-miyabi-remielle-yanagi-experimental',
  'miyoushe-77017654-yanagi-remielle-velina-disorder',
])

export function reviewedWarehouseCondition(profileId: string | undefined, detail: string) {
  const english = getAppLocale() === 'en'
  const localized = profileId && branchConditions[profileId]
  if (
    localized &&
    reviewedTeamDiscDirections.some(
      (row) =>
        profileId === row.agentId + ':reviewed-' + row.id && row.source.locator.text === detail,
    )
  )
    return localized[english ? 1 : 0]
  if (english && conditionEnglish[detail]) return conditionEnglish[detail]!
  const direction = reviewedTeamDiscDirections.find(
    (row) =>
      reviewedBranches.has(row.id) &&
      profileId === `${row.agentId}:reviewed-${row.id}` &&
      detail === row.source.locator.text,
  )
  if (!direction || direction.exactMemberSets.length !== 1) return null
  const names = direction.exactMemberSets[0]!.map(readableAgentName)
  const primary = getCandidateSetLabels(direction.setPlan.primarySetIds)
  const secondary = getCandidateSetLabels(direction.setPlan.secondarySetIds)
  const main = Object.entries(direction.mainStats ?? {}).map(([slot, stats]) => {
    const labels = stats.map(getPublicStatLabel)
    return labels.every(Boolean) ? `${slot}号位${labels.join('或')}` : null
  })
  const sub = (direction.subStatCandidates ?? []).map(getPublicStatLabel)
  if (
    names.some((name) => !name || /待确认|agent-/i.test(name)) ||
    [...primary, ...secondary].some((name) => name.includes('待补齐')) ||
    main.some((value) => !value) ||
    sub.some((value) => !value)
  )
    return null
  const range = direction.mindscapeRangeByAgentId?.[direction.agentId]
  if (english) {
    const pieces = (ids: readonly string[]) =>
      ids.map((id) => resolveDriveDiscSetName(id, 'set')).join(' or ')
    const stats = (keys: readonly string[]) =>
      keys
        .map((statKey) => resolveDisplayStatLabel(getPublicStatLabel(statKey) ?? '', { statKey }))
        .join(' or ')
    const slots = Object.entries(direction.mainStats ?? {})
      .map(([slot, values]) => 'slot ' + slot + ' ' + stats(values))
      .join(', ')
    const member = range ? readableAgentName(direction.agentId) : ''
    const cinema =
      range && range.maximum < 6
        ? member + ' M' + range.minimum + '–M' + range.maximum
        : range && range.minimum > 0
          ? member + ' M' + range.minimum + '+'
          : ''
    return [
      names.join(' / '),
      cinema,
      direction.requiresExplicitSelection ? 'Experimental build. Select manually' : '',
      '4× ' + pieces(direction.setPlan.primarySetIds),
      '2× ' + pieces(direction.setPlan.secondarySetIds),
      slots,
      sub.length ? 'Substats · ' + stats(direction.subStatCandidates ?? []) : '',
      direction.retainBasePlans ? 'Standard builds remain available' : '',
    ]
      .filter(Boolean)
      .join(' · ')
  }
  const rangeText =
    range && range.maximum < 6
      ? `；适用于${readableAgentName(direction.agentId)}${range.minimum}至${range.maximum}影`
      : range && range.minimum > 0
        ? `；适用于${readableAgentName(direction.agentId)}${range.minimum}影及以上`
        : ''
  const selection = direction.requiresExplicitSelection
    ? '；这是需主动选择的实验方向，高配条件尚未明确'
    : ''
  const retained = direction.retainBasePlans ? '原套装方向仍可保留。' : ''
  return `适用队伍：${names.join('、')}${rangeText}${selection}。候选套装：${primary.join('或')}四件、${secondary.join('或')}两件；${main.join('，')}${sub.length ? `；副词条可选${sub.join('、')}` : ''}。${retained}`
}

// Match the actual adopted condition, never an ordinal in the list of Agents.
const conditionEnglish: Record<string, string> = {
  '来源构筑用途：transition': 'Temporary build.',
  '电伤、攻击和穿透率均可选；按整套副词条和队伍增益取舍。':
    'Compare Electric DMG, ATK% and PEN Ratio with the full set and team buffs.',
  '需要确认队友没有装备 月光骑士颂 四件套，避免重复效果。':
    'Check that no teammate is already using four pieces of Moonlight Lullaby.',
  '来源构筑用途：conditional': 'Check the team requirements first.',
  '需要确认队友没有装备 静听嘉音 四件套，避免重复效果。':
    'Check that no teammate is already using four pieces of Astral Voice.',
  '直伤方向按双暴比例选暴击率或暴击伤害；物理异常方向选异常精通。6号位仍选冲击力。':
    'Balance CRIT Rate and CRIT DMG for direct damage. Use Anomaly Proficiency for Physical Anomaly. Keep Impact in slot 6.',
  '需要强攻 / 命破队友，以及自身强化特殊技覆盖；效果窗口和叠层需另行核验。':
    'Requires an Attack or Rupture teammate and the wearer’s EX Special. Check timing and stacks.',
  '需要锋御队友，以及队伍快速支援覆盖；效果窗口和叠层需另行核验。':
    'Requires an Armorer teammate and access to Quick Assists. Check timing and stacks.',
  '前期缺少合适双暴盘时，可用攻击力盘过渡；不作为毕业首选。':
    'Use ATK% while looking for a better CRIT disc.',
  '攻击、电伤和穿透率均可选；与妮可同队时优先考虑攻击或电伤，避免直接套用穿透方向。':
    'Compare ATK%, Electric DMG and PEN Ratio. With Nicole, start with ATK% or Electric DMG.',
  '需要队友 琉音。': 'Requires Dialyn on the team.',
  '以本的自身输出为目标时可选暴击率；以护盾为主时仍优先防御力。':
    'For Ben, try CRIT Rate for personal damage or DEF% for shields.',
  '摇摆爵士4件＋激素朋克2件的支援构筑可兼顾双暴；先保证展旗的攻击增益，攻击目标随核心技等级变化。':
    'With four Swing Jazz and two Hormone Punk pieces, meet the ATK target for Fly the Flag at your Core Skill level before adding CRIT.',
  '自由蓝调的异常支援方向可选异常精通；仍需兼顾展旗的攻击增益。精通提高异常伤害，不提高积蓄速度。':
    'Freedom Blues can use Anomaly Proficiency for damage. Keep enough ATK for Fly the Flag. Proficiency does not speed up buildup.',
  '穿透率是随队伍考虑的备选，仍需兼顾展旗的攻击增益；不保证优于冰伤或攻击力。':
    'Compare PEN Ratio with Ice DMG and ATK% after meeting the ATK target for Fly the Flag.',
  '先按特殊技等级满足「加油！」攻击增益需求，再考虑火伤盘提升自身输出。':
    'Meet the ATK requirement for Cheer On! at your Special Attack level before adding Fire DMG.',
  '强化特殊技循环缺回能时可比较回能盘；结合实际潜能效果取舍，异常积蓄需求较高时保留掌控盘。':
    'Try Energy Regen if EX Specials fall behind. Keep Anomaly Mastery when buildup is the priority and check your Potential effects.',
  '需要队友装备 月光骑士颂 四件套。': 'Requires a teammate using four pieces of Moonlight Lullaby.',
  '潜能影像解锁01获得全部机制补强；月光4河豚2，直伤队暴击、异常队精通，5穿透6回能。':
    'After the first Potential unlock, pair four Moonlight Lullaby pieces with two Puffer Electro pieces. Use CRIT for direct damage or Proficiency for Anomaly, PEN Ratio in slot 5 and Energy Regen in slot 6.',
  '丽娜穿透前提下可考虑河豚电音 2 件':
    'Consider two pieces of Puffer Electro with Rina’s PEN Ratio buff.',
  '攻击盘是双暴之外的备选；需结合其他暴击率来源、队伍加成与整套副词条比较。':
    'Compare ATK% against CRIT after including all CRIT Rate sources, team buffs and substats.',
  'Puffer Electro 4 件（需琉音前提）':
    'Four pieces of Puffer Electro require Dialyn for this build.',
  '一影快速装填可支持失衡外的站场输出。驱动盘、音擎、主词条及暴击目标见同篇配装章节。':
    'At M1, faster reloads let Zhu Yuan stay on field outside Stun.',
  '兼顾自身输出时可比较攻击盘，先保证冲击与队伍需求；山大王四件的额外暴伤仍要求50%暴击率。':
    'Meet the team’s Impact needs first. Try ATK% for personal damage. King of the Summit still needs 50% CRIT Rate for the full bonus.',
  '山大王4+震星/摇摆2；暴击输出团队方向，装备者50%暴击提供完整额外暴伤。':
    'For a CRIT team, use four King of the Summit and two Shockstar Disco or Swing Jazz pieces. Reach 50% CRIT Rate on the wearer for the full bonus.',
  '需要队友装备 静听嘉音 四件套。': 'Requires a teammate using four pieces of Astral Voice.',
  '短时间结束战斗、需要协助快速失衡时可选冲击力；常规循环优先能量回复。':
    'For a quick Stun in short fights, try Impact. Use Energy Regen for sustained rotations.',
  '火伤、攻击和穿透率按副词条取舍；队内攻击增益较多时可考虑火伤，已有较多增伤时可考虑攻击或穿透。':
    'Compare substats. Favor Fire DMG with large ATK buffs, or ATK% and PEN Ratio with large DMG buffs.',
  '队友承担静听嘉音时，耀嘉音可用月光骑士颂四件、静听嘉音两件，六号位回能或攻击。':
    'If a teammate runs Astral Voice, Astra can run four Moonlight Lullaby and two Astral Voice pieces. Try Energy Regen or ATK% in slot 6.',
  '攻击盘是双暴之外的备选；在相同音擎、队伍和实际暴击面板下比较。':
    'Compare ATK% with CRIT on the same team and W-Engine using your actual CRIT Rate.',
  '静听嘉音与耀嘉音月光骑士颂可同时使用；培养目标按缠锁的 25% 暴击率拆分局内、局外。':
    'Astral Voice can stack with Astra’s Moonlight Lullaby. Account for Evelyn’s 25% in-combat CRIT Rate when comparing builds.',
  '或者选用[河豚电音]提升穿透及失衡期攻击收益':
    'Puffer Electro offers PEN Ratio and an ATK boost during Stun.',
  '电属性伤害优先；副词条好的穿透率盘可作次选，需结合整套配装比较。':
    'Prefer Electric DMG. Compare PEN Ratio with strong substats on a complete build.',
  '新增驱动盘的效果与现版本触发条件。组队和收益取自本地同实装、同出招双场对照。':
    'Check the current set triggers against your rotation.',
  '队内已有 King of the Summit 时使用 Swing Jazz 4 件':
    'Use four pieces of Swing Jazz if a teammate already runs King of the Summit.',
  '回能盘用于维持强化特殊技循环；4、5号和副词条补攻击，按实际核心技等级满足贯穿力增益需求。':
    'Energy Regen helps sustain EX Specials. Meet the ATK target for the Sheer Force buff at your Core Skill level using slots 4 and 5 and substats.',
  '6号可在能量自动回复和冲击力之间，按循环与整套词条选择。':
    'Compare Energy Regen and Impact in slot 6 with your full rotation and substats.',
  '4号可比较精通与攻击；按异常支援或自身输出目标、队伍和整套副词条取舍。':
    'Compare Proficiency and ATK% in slot 4 for Anomaly support or personal damage.',
  '需要满足来源指定的电属性队伍条件。': 'Requires an Electric team that meets the set conditions.',
  '阵容与邦布搭配的希希芙单输出队，以及回能满足时的拂晓生花、啄木鸟电音组合。':
    'For Cissia as the sole damage dealer, try Dawn’s Bloom with Woodpecker Electro if Energy Regen is sufficient.',
  '攻击盘是双暴之外的备选；按音擎和终结技循环比较，先保证暴击需求。':
    'After meeting your CRIT target, compare ATK% with your W-Engine and Ultimate timing.',
  '这组参考使用「空羽复归之诗」、谶羽之誓4件＋自由蓝调2件，4号位异常精通、5／6号位攻击力；其他配置按词条方向取舍。':
    'This build uses four Feathered Fate and two Freedom Blues pieces with Proficiency in slot 4 and ATK% in slots 5 and 6.',
  '需要确认佩戴者连段前的强化特殊技；队友动作不能替代，效果窗口另行核验。':
    'The wearer must use an EX Special before the combo. A teammate cannot trigger it for them.',
  '冰伤与穿透率均有明确推荐；按整套副词条、音擎和队伍增益取舍。':
    'Compare Ice DMG and PEN Ratio with your substats, W-Engine and team buffs.',
  '需要队友 丽娜。': 'Requires Rina on the team.',
  '4号优先暴击率。已有充足暴击率副词条时，防御盘可作条件备选；保留超过100%暴击率的锐暴收益。':
    'Prefer CRIT Rate in slot 4. With sufficient CRIT Rate substats, compare DEF% while accounting for benefits above 100% CRIT Rate.',
  'Full Team calculations；克拉蕾+诺姆+丽娜；荆棘玫瑰4件+河豚电音2件，4暴击、5穿透、6防御。':
    'With Norma and Rina, use four Thorned Rose and two Puffer Electro pieces with CRIT Rate, PEN Ratio and DEF% in slots 4 to 6.',
  'Best teammates；珂蕾妲为击破替代；荆棘玫瑰4件+啄木鸟/河豚2件。':
    'With Koleda as the Stun alternative, use four Thorned Rose and two Woodpecker Electro or Puffer Electro pieces.',
  '攻击、风伤与穿透率在相同队伍、音擎和目标面板下比较。':
    'Compare ATK%, Wind DMG and PEN Ratio on the same team, W-Engine and target stats.',
  '队伍搭配的单击破段：挽昼队比较击破位的赤翼夜曲4件。':
    'In Sunbringer teams with a single Stun Agent, compare four Bloodwing Nocturne pieces on that Agent.',
  '5号也可选穿透率；结合队伍增益和整套副词条，与火伤、攻击盘比较。':
    'Compare PEN Ratio with Fire DMG and ATK% in slot 5 using the full set and team buffs.',
  '6号优先异常掌控。改用攻击盘前，需确认换盘后的初始异常掌控仍满足灼蚀暴击条件；瞬时增益不计入初始值。':
    'Prefer Mastery in slot 6. Before switching to ATK%, check the initial Mastery threshold for Anomaly CRIT without temporary buffs.',
  '驱动盘装配推荐的丽娜穿透备选，与配队推荐中的知更鸟／丽娜双辅助。':
    'Consider PEN Ratio with Rina on the double Support team with Robin.',
  '初始最大生命值已达到 26,000，且强化追加攻击回能不足时，可换能量自动回复。':
    'Try Energy Regen if initial Max HP is at least 26,000 and Enhanced Aftershocks still lack energy.',
}

// Some source passages describe multiple builds. Only show the part for this branch.
const branchConditions: Record<string, readonly [string, string]> = {
  'agent-nekomata:reviewed-miyoushe-76994144-nekomata-sunna-white-water-ballad': [
    '与千夏搭配时，沧浪行歌可利用帷幕的暴击收益。',
    'With Sunna, use White Water Ballad for CRIT during Ether Veil.',
  ],
  'agent-nekomata:reviewed-miyoushe-76994144-nekomata-astra-woodpecker-electro': [
    '与耀嘉音搭配时，用啄木鸟电音补暴击和攻击力。',
    'With Astra Yao, Woodpecker Electro provides CRIT and ATK.',
  ],
  'agent-lycaon:reviewed-miyoushe-73045858-lycaon-potential-illustrated-teams': [
    '莱卡恩激发潜能 6/6，与苍角、雅或雨果、莱特组队时，比较 6 号位冲击力和能量自动回复。',
    'Check Potential 6/6 and a team with Soukaku and Miyabi or Hugo and Lighter. Compare Impact and Energy Regen in slot 6.',
  ],
  'agent-piper:reviewed-miyoushe-77017654-piper-remielle-velina-image': [
    '这支队伍里，派派可替代简。4 号位精通、5 号位穿透率或物理伤害、6 号位掌控。',
    'Piper can replace Jane alongside Remielle Dan and Velina. Use Proficiency in slot 4, PEN Ratio or Physical DMG in slot 5 and Mastery in slot 6.',
  ],
  'agent-nangong:reviewed-miyoushe-74153268-nangong-aria-phaethons-melody': [
    '爱芮队可用法厄同之歌四件，二件套补异常精通。',
    'With Aria, use four pieces of Phaethon’s Melody and two pieces that boost Anomaly Proficiency.',
  ],
  'agent-nangong:reviewed-miyoushe-74153268-nangong-anomaly-support-astral-voice': [
    '其他异常队搭配支援位时，可用快速支援触发静听嘉音，二件套补异常掌控。',
    'In other Anomaly teams with a Support, trigger Astral Voice through Quick Assists and use two pieces for Mastery.',
  ],
  'agent-cissia:reviewed-miyoushe-74657525-cissia-seed-astral-voice': [
    '辅助席德时，靠快速支援叠加静听嘉音的增伤，二件套补回能。',
    'When supporting Seed, trigger Quick Assists to stack Astral Voice. Use the two-piece bonus for Energy Regen.',
  ],
}
