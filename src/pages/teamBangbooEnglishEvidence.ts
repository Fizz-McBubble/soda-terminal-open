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
