// Covers current solver hints and the same strings in earlier saved loadouts.
const english = {
  '同效副套按副词条选。': 'For the same set bonus, choose the better substats.',
  '暴击率未到推荐区间时选；计入战斗增益后避免溢出。':
    'Use this pair if CRIT Rate is still low after combat buffs.',
  '换套后暴击率仍够用时选；双暴都不足时按面板缺口选择。':
    'Use this pair if CRIT Rate stays high enough. If both stats are low, fill the larger gap.',
  '提高对应属性伤害；与其他伤害副套按面板缺口选择。':
    'Boosts the matching attribute. Compare damage bonuses on your full build.',
  '仅在换套后仍满足50%暴击与3400攻击两个条件时，再补冲击力。':
    'Add Impact only if you keep 50% CRIT Rate and 3,400 ATK after the swap.',
  '先保证50%暴击并补至3400攻击；单个攻击值不代表条件完成。':
    'Aim for both 50% CRIT Rate and 3,400 ATK.',
  '暴击率先补至 57%；参考区间 57%–72%，按被动与1影生效前面板。':
    'Aim for 57–72% CRIT Rate before the passive and M1 bonuses.',
  '换套后、被动与1影生效前仍达57%暴击时补暴伤；超过 72% 时优先此套。':
    'Add CRIT DMG if the swap leaves at least 57% CRIT Rate before the passive and M1. Favor this pair above 72%.',
  '优先补暴伤，参考目标 180%–200%+。': 'Aim for 180–200% CRIT DMG or higher.',
  '山大王4件套更建议配专属音擎；换套后暴击仍至少90%、有溢出时再选震星。':
    'Prefer the signature W-Engine with King of the Summit. Use Shockstar Disco if you have spare CRIT and keep at least 90% CRIT Rate.',
  '异常队可选，补异常精通；与攻击副套没有固定高低。':
    'For Anomaly teams, compare Anomaly Proficiency with the ATK pair.',
  '补自身攻击伤害；与精通副套没有固定高低。':
    'Improves personal damage. Compare with the Anomaly Proficiency pair.',
  '直接补冲击力，优先保证失衡能力。': 'Adds Impact for faster Stuns.',
  '直接提高失衡值；与冲击副套按角色增益需求选择。':
    'Adds Daze. Consider Impact instead if a buff scales with it.',
  '强化特殊技衔接不顺时选；回能够用后可换伤害或增益属性。':
    'Use this if Energy delays your EX Special. Consider damage or buff stats once Energy is sufficient.',
  '优先补穿透率，服务自身的支援增益。': 'Prioritize PEN Ratio to improve the support buff.',
  '适合穿透搭配；按敌人防御和队伍增益选择。': 'For PEN builds, consider enemy DEF and team buffs.',
  '需要更厚护盾时选。': 'Use for a stronger shield.',
  '需要更快触发异常时选；单次异常伤害不足则补精通。':
    'Speeds up Anomaly Buildup. For stronger procs, choose Anomaly Proficiency.',
  '提高异常伤害；与掌控副套按伤害和积蓄需求选择。':
    'Increases Anomaly damage. Choose Anomaly Mastery for faster buildup.',
  '攻击准备线随影画变化；先确认影画等级，当前仅保留攻略培养方向。':
    'Check Mindscape first. The ATK target depends on its level.',
  换掉暴击两件套仍可满锐暴: 'Still at 200% CRIT without the CRIT pair',
  极昼期间仍需两件套补暴击: 'The CRIT pair helps during Polar Day',
  '锐暴已满，按实盘比较防御与火伤': 'At 200% CRIT, compare DEF and Fire DMG',
  换套时注意补足暴击率: 'Check CRIT Rate after switching sets',
  '按极昼期间的防御、火伤和锐暴期望比较，战斗暴击率最多计入200%。':
    'Compares DEF, Fire DMG and expected Sharp CRIT during Polar Day, counting up to 200% CRIT Rate.',
  '当前配装缺少可核对的锐暴条件，沿用候选顺序。':
    'Sharp CRIT conditions are unknown. Kept the original order.',
}

const stats: Record<string, string> = {
  攻击: 'ATK',
  攻击力: 'ATK',
  防御力: 'DEF',
  冲击力: 'Impact',
  生命值: 'HP',
  回能: 'Energy Regen',
  异常精通: 'Anomaly Proficiency',
  穿透率: 'PEN Ratio',
  普攻: 'Basic Attack',
  冲刺攻击: 'Dash Attack',
  追加攻击: 'Aftershock',
  已确认实际核心技等级: 'Core Skill level',
  静听嘉音4件套: '4-Pc Astral Voice',
  已确认影画等级: 'Mindscape level',
}
const list = (v: string) =>
  v
    .split(/[、，]/u)
    .map((k) => stats[k] ?? k)
    .join(', ')
const number = (v: string) => String(Number(Number(v).toFixed(2)))

// Stored notes can contain more than one member's instructions.
export function panelAdviceEnglish(note: string) {
  let result = note
  for (const [cn, en] of Object.entries(english)) result = result.replaceAll(cn, en)
  return result
    .replace(
      /^补(攻击力|生命值|防御力|冲击力)；主需求达标后，按副词条质量选择。/u,
      (_, k: string) => 'Adds ' + list(k) + '. Once the main target is met, compare substats.',
    )
    .replace(
      /^先用([^。]+)补角色的增益或护盾目标；达标后再补循环。/u,
      (_, k: string) =>
        'Reach the ' + list(k) + ' target for buffs or shields first, then improve Energy Regen.',
    )
    .replace(
      /^以([^。]+)为主要伤害时选。/u,
      (_, k: string) => 'Use when most damage comes from these attacks: ' + list(k) + '.',
    )
    .replace(/^换套后攻击约 (\d+)；/u, 'After swap: ~$1 ATK. ')
    .replace(
      /补(攻击|异常精通)，按完整面板和副词条取舍。/u,
      (_, k: string) => 'For ' + list(k) + ', compare the full build and substats.',
    )
    .replace(
      /([\d.]+)攻击的切换建议要求([^。]+)；当前未证明前提，不作为硬门槛排序。/u,
      (_, n: string, k: string) =>
        'Before using the ' + number(n) + ' ATK target, check ' + list(k) + '.',
    )
    .replace(
      /换套后攻击约 (\d+)，(已达到|低于) ([\d.]+) 可执行目标。/u,
      (_, v: string, k: string, n: string) =>
        'After swap: ~' +
        v +
        ' ATK, ' +
        (k === '低于' ? 'below' : 'meeting') +
        ' the ' +
        number(n) +
        ' target.',
    )
    .replace(
      /先补至 ([\d.]+) 攻击；换套后仍达标，再选([^。]+)。/u,
      (_, n: string, k: string) =>
        'Reach ' + number(n) + ' ATK. Switch to ' + list(k) + ' if you can keep that much ATK.',
    )
    .replace(
      /换套后仍有 ([\d.]+) 攻击时，优先补([^。]+)。/u,
      (_, n: string, k: string) =>
        'Prioritize ' + list(k) + ' if you keep ' + number(n) + ' ATK after the swap.',
    )
    .replace(
      /([\d.]+)仅为攻略参考值，可优先补攻击，但不作为已验证硬门槛。/u,
      'Consider aiming for $1 ATK as a guideline.',
    )
    .replace(
      /接近攻略参考值 ([\d.]+) 后可按缺口补([^。]+)；不据此判定达标。/u,
      (_, n: string, k: string) =>
        'Near the ' + number(n) + ' ATK guideline, consider adding ' + list(k) + '.',
    )
    .replace(
      /换套后暴伤约 ([\d.]+)%，已达到常用 180%–200% 目标。/u,
      'After swap: ~$1% CRIT DMG, meeting the 180–200% guideline.',
    )
    .replace(
      /换套后暴伤约 ([\d.]+)%，优先补至 180%–200%\+。/u,
      'After swap: ~$1% CRIT DMG. Aim for 180–200% or higher.',
    )
    .replace(
      /已按攻击力约?([\d.]+)(?:前补攻击、达标)?后优先(异常精通|能量自动回复)比较；(仍为候选配装。|本次找到的方案可能仍有更合适的替代。)/gu,
      (_, amount: string, stat: string, scope: string) =>
        'Target ' +
        Number(Number(amount).toFixed(2)) +
        ' ATK, then prioritize ' +
        (stat === '异常精通' ? 'Anomaly Proficiency' : 'Energy Regen') +
        (scope.startsWith('本次') ? ' within the builds checked.' : '.'),
    )
    .replace(
      /当前角色、音擎参数或套装前提不足，未按攻击力([\d.]+)门槛比较，保留普通候选配装。/gu,
      'Cannot verify the $1 ATK target for this build. Kept the original order.',
    )
    .replaceAll('；', ' ')
}
