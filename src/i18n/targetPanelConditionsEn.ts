import { exactConditionEn } from './targetPanelConditionLabelsEn'

import { formatDevelopmentEntityText } from './localizedRosterNames'

const hanChar = /\p{Script=Han}/u

/** Localize short target-panel display values (qualifiers and skill-level variants) for English UI. */
export function localizeTargetDisplayValueEn(value: string): string {
  if (!hanChar.test(value)) return value
  if (value === '50%（满核心·沧浪增益生效）') return '50% (Max Core · Crystalline Buff)'
  if (value === '来源存在技能等级分支，当前不参与局外差距比较。') {
    return 'Varies by skill level; excluded from out-of-combat gap checks.'
  }
  return value
    .replaceAll('（可选 · 战斗内）', ' (Optional · In-Combat)')
    .replaceAll('（可选）', ' (Optional)')
    .replaceAll('（战斗内）', ' (In-Combat)')
    .replaceAll('（专武参考）', ' (Signature W-Engine ref)')
    .replace(/（特殊技 Lv\.(\d+) 时）/gu, ' (Special Lv.$1)')
    .replace(/（核心技 (\d+) 级时）/gu, ' (Core Lv.$1)')
}

const statNameEn: Readonly<Record<string, string>> = {
  生命值: 'HP',
  攻击力: 'ATK',
  防御力: 'DEF',
  冲击力: 'Impact',
  暴击率: 'CRIT Rate',
  暴击伤害: 'CRIT DMG',
  异常掌控: 'Anomaly Mastery',
  异常精通: 'Anomaly Proficiency',
  穿透率: 'PEN Ratio',
  能量回复: 'Energy Regen',
  能量自动回复: 'Energy Regen',
  贯穿力: 'Sheer Force',
}

function translateStatList(list: string) {
  return list
    .split(/[、,，\s]+/u)
    .filter(Boolean)
    .map((item) => statNameEn[item] ?? item)
    .join(' / ')
}

function translateVariantClause(clause: string): string {
  const special = /^攻击力 (\d+)（特殊技 Lv\.(\d+) 时）$/u.exec(clause.trim())
  if (special) return `ATK ${special[1]} (Special Lv.${special[2]})`
  const core = /^攻击力 (\d+)（核心技 (\d+) 级时）$/u.exec(clause.trim())
  if (core) return `ATK ${core[1]} (Core Lv.${core[2]})`
  return clause
}

const patternRules: readonly [RegExp, (...groups: string[]) => string][] = [
  // Contextual mechanic lines (raw & workbenchPanelConditions forms)
  [
    /^按当前有效特殊技(\d+)级计算600点全队攻击增益的精确初始攻击准备线；不对机制阈值取整。$/u,
    (skill) =>
      `Exact initial ATK threshold for the +600 squad ATK buff at Special Attack Lv.${skill} (unrounded).`,
  ],
  [
    /^攻击力目标按当前有效特殊技(\d+)级、600点全队攻击增益上限计算。$/u,
    (skill) => `ATK target is calculated for the +600 squad ATK cap at Special Attack Lv.${skill}.`,
  ],
  [
    /^按当前核心技(\d+)级与影画(\d+)计算初始攻击准备线；影画6将转化比例加6个百分点、贯穿力上限由540提高至720。$/u,
    (core, cinema) =>
      `Initial ATK threshold at Core Lv.${core}, M${cinema}; M6 adds +6% conversion ratio and raises the Sheer Force cap from 540 to 720.`,
  ],
  [
    /^攻击力目标按当前核心(\d+)级、(\d+)影计算；6影同时提高转化比例与贯穿力上限。$/u,
    (core, cinema) =>
      `ATK target is calculated at Core Lv.${core}, M${cinema}; M6 raises both conversion ratio and Sheer Force cap.`,
  ],
  [
    /^按当前核心技(\d+)级及影画(\d+)计算初始攻击准备线；影画2的19%为核心比例加法，上限同步由1200提高至1600。$/u,
    (core, cinema) =>
      `Initial ATK threshold at Core Lv.${core}, M${cinema}; M2 adds +19% to Core ratio and raises the ATK cap from 1,200 to 1,600.`,
  ],
  [
    /^攻击力目标按当前核心(\d+)级、(\d+)影计算；2影会同时提高转化比例与上限。$/u,
    (core, cinema) =>
      `ATK target is calculated at Core Lv.${core}, M${cinema}; M2 raises both conversion ratio and cap.`,
  ],
  [
    /^按当前核心技(\d+)级反解狸愿攻击增益上限的精确初始攻击准备线；不将满核心3000套用到低核心。$/u,
    (core) =>
      `Exact initial ATK threshold for the Tanuki Wish ATK cap at Core Lv.${core} (does not apply the Max Core 3,000 target to lower Core levels).`,
  ],
  [
    /^攻击力达到上方目标，可吃满核心(\d+)级的「狸愿」增益。$/u,
    (core) => `Reaching the ATK target above maxes the Tanuki Wish buff at Core Lv.${core}.`,
  ],
  [
    /^按当前核心技(\d+)级反解穿透准备线，使用百分数单位；未预支额外战斗穿透增益，不能把满核心72%套给低核心。$/u,
    (core) =>
      `Initial PEN Ratio (%) threshold at Core Lv.${core} without extra combat PEN buffs (does not apply the Max Core 72% target to lower Core levels).`,
  ],
  [
    /^面板穿透率达到这组目标，可使核心(\d+)级的增益达到上限。$/u,
    (core) => `Reaching this menu PEN Ratio maxes the Core Lv.${core} squad buff.`,
  ],
  [
    /^按当前核心技(\d+)级巡空枪势暴击增益计算初始满暴准备线；未预支其他音擎、盘套或队友暴击增益。$/u,
    (core) =>
      `Initial 100% CRIT Rate threshold using Core Lv.${core} Aerial Patrol buff only (no extra W-Engine, Disc, or teammate CRIT assumed).`,
  ],
  [
    /^开启并保持「巡空枪势」，面板暴击率达到核心(\d+)级的目标即可满暴。$/u,
    (core) =>
      `With Aerial Patrol active, reaching the Core Lv.${core} menu CRIT Rate target caps CRIT Rate at 100%.`,
  ],
  [
    /^按当前核心技(\d+)级核对回能转冲击满档与两类接受者的暴击转换准备线；不把满核心3\.12套用到其他等级。$/u,
    (core) =>
      `Energy-to-Impact and CRIT conversion thresholds for Core Lv.${core} (does not apply the Max Core 3.12 cap to other levels).`,
  ],
  [
    /^达到上方回能目标，可吃满核心(\d+)级提供的冲击力加成。$/u,
    (core) => `Reaching the Energy Regen target above maxes the Core Lv.${core} Impact bonus.`,
  ],
  [
    /^按当前核心技(\d+)级计算初始攻击准备线；普通展旗上限500点攻击，消耗涡流时倍率与上限同时翻倍为1000，准备线相同。$/u,
    (core) =>
      `Initial ATK threshold at Core Lv.${core}; base Fly the Flag caps at 500 ATK, and spending Vortex doubles both ratio and cap to 1,000 at the same threshold.`,
  ],
  [
    /^攻击力目标按当前核心(\d+)级计算；普通展旗上限500点攻击，消耗涡流时上限1000，初始攻击目标相同。$/u,
    (core) =>
      `ATK target for Core Lv.${core}; base Fly the Flag caps at 500 ATK and Vortex doubles it to 1,000 at the same initial ATK threshold.`,
  ],
  [
    /^绯月银棺(\d+)阶提供([\d.]+)%战斗暴击，已从所需初始暴击中扣除一次；未预支其他队友或条件增益。$/u,
    (ref, crit) =>
      `P${ref} Crimson Moon Casket provides ${crit}% combat CRIT Rate (already deducted once; no extra teammate or conditional buffs assumed).`,
  ],
  [
    /^「绯月银棺」精(\d+)在战斗中提供([\d.]+)%暴击率，页面目标已计入这部分加成。$/u,
    (ref, crit) =>
      `P${ref} Crimson Moon Casket grants ${crit}% in-combat CRIT Rate, already factored into the target above.`,
  ],

  // Claret parameterized lines
  [
    /^128\.9%暴击率为「猩红渴望」专武参考；当前精炼(\d+)阶，不同精炼及其他音擎不能直接套用。$/u,
    (ref) =>
      `128.9% CRIT Rate is a Crimson Thirst signature reference (currently P${ref}); do not apply directly to other refinements or W-Engines.`,
  ],
  [
    /^128\.9%暴击率为「猩红渴望」专武参考；当前精炼未记录，不同精炼及其他音擎不能直接套用。$/u,
    () =>
      '128.9% CRIT Rate is a Crimson Thirst signature reference (refinement unrecorded); do not apply directly to other refinements or W-Engines.',
  ],
  [
    /^「猩红渴望」配装的暴击率参考为128\.9%；精炼(\d+)阶。$/u,
    (ref) => `Crimson Thirst build CRIT Rate reference is 128.9% (P${ref}).`,
  ],
  [
    /^「猩红渴望」配装的暴击率参考为128\.9%；精炼未记录。$/u,
    () => 'Crimson Thirst build CRIT Rate reference is 128.9% (refinement unrecorded).',
  ],
  [
    /^当前使用猩红渴望(\d+|未记录)阶；(?:攻略)?128\.9%暴击.*$/u,
    (ref) =>
      ref === '未记录'
        ? 'Crimson Thirst equipped (refinement unrecorded); the 128.9% CRIT Rate guide target is refinement-specific.'
        : `Crimson Thirst P${ref} equipped; the 128.9% CRIT Rate guide target is refinement-specific.`,
  ],
  [
    /^(?:战斗中接近200%暴击需要计入|局内接近200%暴击的来源建议包含)核心技(\d+|未录入)级对应战斗增益、音擎和实际队友增益；不能把200%当初始面板或自动假定增益生效。$/u,
    (core) =>
      core === '未录入'
        ? 'Reaching ~200% in-combat CRIT Rate includes Core Skill, W-Engine, and teammate buffs—do not treat 200% as an out-of-combat target.'
        : `Reaching ~200% in-combat CRIT Rate includes Core Lv.${core}, W-Engine, and teammate buffs—do not treat 200% as an out-of-combat target.`,
  ],
  [
    /^接近200%战斗暴击需核心(\d+|未录入)级、音擎和实际队友增益共同生效。$/u,
    (core) =>
      core === '未录入'
        ? 'Reaching ~200% in-combat CRIT Rate requires Core Skill, W-Engine, and teammate buffs together.'
        : `Reaching ~200% in-combat CRIT Rate requires Core Lv.${core}, W-Engine, and teammate buffs together.`,
  ],

  // Severian parameterized lines
  [
    /^队伍中有其他支援、击破或同阵营代理人时，「最优编配」每1%暴击率提供([\d.]+)攻击力。战斗内(\d+)%暴击率时可获得(\d+)攻击力。$/u,
    (per, cap, maxAtk) =>
      `With another Support, Stun, or same-faction teammate, Optimal Arrangement grants +${per} ATK per 1% CRIT Rate (up to +${maxAtk} ATK at ${cap}% in-combat CRIT Rate).`,
  ],
  [
    /^「最优编配」生效时，每1%暴击率提供([\d.]+)点攻击力，暴击率达到(\d+)%时获得全部(\d+)点攻击力。$/u,
    (per, cap, maxAtk) =>
      `When Optimal Arrangement is active, every 1% CRIT Rate grants +${per} ATK (up to +${maxAtk} ATK at ${cap}% CRIT Rate).`,
  ],
  [
    /^当前记录装备「禁罪囚笼」(\d+)阶。只计音擎的战斗内暴击加成时，局外暴击率达到(\d+)%可在战斗内满暴。$/u,
    (ref, req) =>
      `With P${ref} Cage of Sin equipped, ${req}% out-of-combat CRIT Rate reaches 100% in combat from the W-Engine passive alone.`,
  ],

  // Extra stats & skill-level variants
  [
    /^另有 能量回复 ([^\s；;]+) 百分比目标；.*$/u,
    (range) =>
      `Additional Energy Regen % reference: ${range} (in-combat bonus, excluded from out-of-combat flat ER gap checks).`,
  ],
  [
    /^另有 贯穿力 ([^\s；;]+) 属性目标；.*$/u,
    (range) =>
      `Additional Sheer Force reference: ${range} (excluded from out-of-combat gap checks).`,
  ],
  [
    /^攻击力按技能等级分支：(.+?)；当前不(?:参与局外差距比较|计入局外养成差距)。$/u,
    (list) =>
      `ATK targets by skill level: ${list.split('；').map(translateVariantClause).join('; ')} (excluded from out-of-combat gap checks).`,
  ],
  [/^攻击力 (\d+)（特殊技 Lv\.(\d+) 时）$/u, (atk, lv) => `ATK ${atk} (Special Lv.${lv})`],
  [/^攻击力 (\d+)（核心技 (\d+) 级时）$/u, (atk, lv) => `ATK ${atk} (Core Lv.${lv})`],
  [/^暴击率 ([\d.]+)%（专武参考）$/u, (rate) => `CRIT Rate ${rate}% (Signature W-Engine ref)`],
  [
    /^版本 (\d+\.\d+) 的主副词条与 (\d+)级面板仅作配装参考。$/u,
    (ver, lv) => `v${ver} main/substats and Lv. ${lv} panel values are build references only.`,
  ],
  [
    /^沿用一般培养参考；(\d+\.\d+) 版本实战效果、最佳配装与精确伤害未确认。$/u,
    (ver) =>
      `Carries forward general build references; v${ver} live performance, optimal build, and exact DPS are unverified.`,
  ],
  [
    /^([生命值防御力、 ]+?)\s*(?:数值保留为攻略生存参考|仅供生存参考)；.*$/u,
    (stats) =>
      `${translateStatList(stats)} values are kept as survivability references only and excluded from gap checks.`,
  ],
  [
    /^(\S+)\s*为(?:来源明确标注的)?可选属性，不(?:参与局外差距比较|计入局外养成差距)。$/u,
    (stat) =>
      `${statNameEn[stat] ?? stat} is marked optional and excluded from out-of-combat gap checks.`,
  ],
  [/^参考配置：(.+)$/u, (rest) => `Reference build: ${formatDevelopmentEntityText(rest)}`],
]

/** Localize reviewed target-panel and decision condition lines into English with zero Han leaks. */
export function localizeTargetConditionEn(text: string): string {
  const trimmed = text.trim()
  if (!trimmed || !hanChar.test(trimmed)) return trimmed
  const exact = exactConditionEn[trimmed]
  if (exact) return exact
  for (const [pattern, render] of patternRules) {
    const match = pattern.exec(trimmed)
    if (match) return render(...match.slice(1))
  }
  return formatDevelopmentEntityText(trimmed)
}
