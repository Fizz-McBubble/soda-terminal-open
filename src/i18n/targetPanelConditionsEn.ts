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

const exactConditionEn: Readonly<Record<string, string>> = {
  // Generic qualifiers & boundaries
  '此属性为来源可选参考，不作为通用毕业要求。':
    'This stat is an optional guide reference, not a universal build requirement.',
  '此属性为可选参考，不作为通用养成要求。':
    'This stat is an optional guide reference, not a universal build requirement.',
  '此参考按战斗内数值计，不能直接用局外面板判断达标。':
    'This target is measured in combat and cannot be judged directly from out-of-combat stats.',
  '来源标明其他属性不相关。': 'Other stats are not required for this build direction.',
  '此培养方向不要求其他属性。': 'Other stats are not required for this build direction.',
  '多处引用按同一证据计；不继承强度档位、伤害或最佳队伍结论。':
    'Cross-referenced guides count as one source; tier, DPS, and best-team claims are excluded.',
  '当前等级不同于作者60级参考，差值仅作培养方向，不作同条件装备收益。':
    'Your current level differs from the Lv. 60 reference; gaps indicate direction only, not same-condition gear value.',
  '当前等级与60级参考不同，差值仅作培养方向，不作同条件装备收益。':
    'Your current level differs from the Lv. 60 reference; gaps indicate direction only, not same-condition gear value.',
  '先升到60级，再对照这组属性目标。': 'Reach Lv. 60 first before comparing against these stat targets.',
  '6号位选能量自动回复。': 'Use Energy Regen on Disc 6.',
  '6号位选能量自动回复，面板可参考2.88+。':
    'With Energy Regen on Disc 6, aim for 2.88+ Energy Regen.',
  '60级养成参考；回能6号位方向，能量自动回复2.88+。':
    'Lv. 60 reference: 2.88+ Energy Regen with an Energy Regen Disc 6.',
  '生命值和防御力为基础参考，无需刻意堆叠。':
    'HP and DEF are baseline references only; no need to stack them.',
  '生命值9500+、防御力750+列为基础参考，不需要为此专门堆词条。':
    '9,500+ HP and 750+ DEF are baseline references; no need to stack substats for them.',
  '生命值列为基础参考，不需要为达标专门堆生命词条。':
    'HP is a baseline reference only; no need to stack HP substats.',
  '优先堆防御力，生命值无需刻意堆叠。': 'Prioritize DEF; no need to stack HP.',

  // Prydwen 57-agent reviewed target conditions & workbench rewrites
  '装备专属音擎时，战斗内异常掌控额外提高 60。':
    'With the signature W-Engine equipped, in-combat Anomaly Mastery increases by an extra 60.',
  '若使用「山大王」，暴击率需达到 50%。':
    'When using 4pc King of the Summit, CRIT Rate needs to reach 50%.',
  '使用四件套「山大王」时，暴击率需达到 50%。':
    'When using 4pc King of the Summit, CRIT Rate needs to reach 50%.',
  '使用「山大王」四件套时，暴击率需达到50%。':
    'When using 4pc King of the Summit, CRIT Rate needs to reach 50%.',
  '该暴击率目标仅适用于山大王四件套。':
    'This CRIT Rate target applies only when using 4pc King of the Summit.',
  '若使用「山大王」，暴击率需达到 50%；攻击力战斗内还会提高。':
    'When using 4pc King of the Summit, CRIT Rate needs 50%; ATK also increases further in combat.',
  '攻击力 3430 用于达到核心技的最高全队增益；能量回复范围取决于副词条、主词条和音擎。':
    '3,430 ATK maxes the Core Skill team buff; Energy Regen varies with substats, main stats, and W-Engine.',
  '暴击率按战斗内数值计，包含驱动盘与专属音擎。':
    'CRIT Rate is measured in combat, including Drive Disc and signature W-Engine bonuses.',
  '攻击力范围取决于音擎和驱动盘主词条。':
    'ATK range depends on W-Engine and Drive Disc main stats.',
  '攻击力范围取决于音擎。': 'ATK range depends on the equipped W-Engine.',
  '冲击力最重要；异常流或暴击流任选其一，标注“可选”的属性不是通用要求。':
    'Impact is top priority; choose either Anomaly or CRIT—optional stats are not universal requirements.',
  '冲击力最重要；异常流或暴击流任选其一。':
    'Impact is top priority; build either Anomaly or CRIT with remaining stats.',
  '先堆冲击力，剩余词条可选异常精通或双暴。':
    'Prioritize Impact first, then invest remaining rolls into Anomaly Proficiency or CRIT.',
  '暴击率范围按装备专属音擎时计算。':
    'CRIT Rate range assumes the signature W-Engine is equipped.',
  '该暴击率参考使用专属音擎。': 'This CRIT Rate reference assumes the signature W-Engine.',
  '装备专属音擎时，按上方暴击率目标培养。':
    'Follow the CRIT Rate target above when using the signature W-Engine.',
  '暴击率已包含核心被动；需先有 55% 的局外暴击率，叠加核心的 25% 后才能触发该能力。':
    'CRIT Rate includes Core Passive; reach 55% out-of-combat CRIT Rate so the +25% Core bonus activates the ability.',
  '局外暴击率需先达到55%，叠加核心被动的25%后触发能力。':
    'Reach 55% out-of-combat CRIT Rate first so the +25% Core Passive triggers the ability.',
  '该暴击率参考包含核心被动。': 'This CRIT Rate reference includes the Core Passive bonus.',
  '暴击率参考包含核心被动。': 'This CRIT Rate reference includes the Core Passive bonus.',
  '暴击率上限为 75%。': 'CRIT Rate caps at 75%.',
  '面板暴击率以75%为目标。': 'Aim for up to 75% menu CRIT Rate.',
  '异常精通按战斗内数值计；达到 420 可触及激情提供的 600 点战斗内攻击力上限。':
    'Anomaly Proficiency is measured in combat; 420 reaches the 600 in-combat ATK cap from Passion.',
  '生命值区间内以 24000 为优先目标。': 'Within the HP range, prioritize reaching 24,000 HP.',
  '攻击力随特殊技等级变化，不能作为无条件攻击力目标。':
    'ATK target scales with Special Attack level and is not an unconditional threshold.',
  '攻击力目标随当前特殊技等级变化。': 'ATK target scales with your current Special Attack level.',
  '攻击力随核心技等级变化，不能作为无条件攻击力目标。':
    'ATK target scales with Core Skill level and is not an unconditional threshold.',
  '攻击力目标随当前核心技等级变化。': 'ATK target scales with your current Core Skill level.',
  '暴击率为战斗内 90–100%；暴击伤害按战斗前面板计。':
    'CRIT Rate is 90–100% in combat; CRIT DMG is measured out of combat.',
  '攻击力范围取决于驱动盘主词条。': 'ATK range depends on Drive Disc main stats.',
  '攻击力和异常精通均为可选属性。': 'Both ATK and Anomaly Proficiency are optional.',
  '暴击率已包含奥菲丝&「鬼火」的被动与驱动盘被动。':
    "CRIT Rate includes Orphie & Magus's passive and Drive Disc passive bonuses.",
  '暴击率包含角色和驱动盘被动，实际生效状态会影响比较。':
    'CRIT Rate includes Agent and Drive Disc passives; uptime affects comparison.',
  '先触发角色和驱动盘的暴击加成，再对照这组暴击率目标。':
    'Account for Agent and Drive Disc CRIT buffs when comparing against these CRIT Rate targets.',
  '只要求攻击力达到 3000，不把伤害向的暴击属性作为必要目标。':
    'Only 3,000 ATK is required; offensive CRIT stats are not mandatory.',
  '优先满足当前攻击力目标，不必堆输出向暴击。':
    'Meet the ATK target first; offensive CRIT stats are optional.',
  '若使用异常精通主词条音擎，异常精通额外增加 90。':
    'Add 90 Anomaly Proficiency when using an Anomaly Proficiency main-stat W-Engine.',
  '异常精通参考随音擎主词条变化。':
    'Anomaly Proficiency reference varies with the W-Engine main stat.',
  '暴击率按角色特定被动与 1 影生效前的数值计。':
    'CRIT Rate is measured before character-specific passives and Mindscape 1.',
  '暴击率目标不包含角色被动与 1 影的加成。':
    'CRIT Rate target excludes Agent passives and Mindscape 1 bonuses.',
  '攻击力超过 4000 不再带来明显伤害收益；异常精通范围取决于 4 号位与二件套选择。':
    'ATK above 4,000 yields diminishing returns; Anomaly Proficiency depends on Disc 4 and 2pc set choice.',
  '核心技 6 级时，穿透率达到 72% 才能提供完整的 30% 全队增益。':
    'At Core Skill Lv. 6, 72% PEN Ratio is required for the full 30% squad PEN buff.',
  '初始攻击力3750可使护盾满档，但较难达成；2600–3200+为配装参考，不是满护盾数值。':
    '3,750 initial ATK maxes the shield but is hard to reach; 2,600–3,200+ is a practical build range.',
  '攻击力先以2600～3200为目标；想提高护盾量，可继续堆到3750。':
    'Aim for 2,600–3,200 ATK first; push toward 3,750 if you want a stronger shield.',
  '暴击率按额外能力与「影之和谐」之前计算；暴击伤害按核心被动之前计算。':
    'CRIT Rate is measured before Additional Ability and Shadow Harmony; CRIT DMG is before Core Passive.',
  '冲击力最重要；装备专属音擎时能力的暴击率上限为 90%。':
    'Impact is top priority; with the signature W-Engine, the ability CRIT Rate cap is 90%.',
  '异常精通按战斗前面板计。': 'Anomaly Proficiency is measured out of combat.',
  '暴击率50%为满核心、沧浪行歌四件套战斗增益生效时的配装参考；音擎、核心等级或增益状态改变时需重新核对，不是通用面板上限。':
    '50% CRIT Rate assumes Max Core and active 4pc Crystalline Song in-combat buff; recalculate if gear or Core level changes.',
  '50%暴击率参考需要满核心及「沧浪行歌」四件套战斗增益生效。':
    'The 50% CRIT Rate reference assumes Max Core and active 4pc Crystalline Song combat buff.',
  '按战斗前面板计，且假设四件「云岿如我」提供 12% 暴击率、1 影「海妖摇篮」提供 20% 暴击率；战斗内暴击率为 90.6–97.2%。':
    'Measured out of combat assuming 4pc Yunkui Tales (+12% CRIT Rate) and P1 Kraken Cradle (+20% CRIT Rate), reaching 90.6–97.2% in combat.',
  '该暴击率参考使用云岿四件与一阶海妖摇篮。':
    'This CRIT Rate reference assumes 4pc Yunkui Tales and P1 Kraken Cradle.',
  '暴击率参考按战斗前面板计，使用「云岿如我」四件套与精1「海妖摇篮」；战斗内为90.6%～97.2%。':
    'Out-of-combat CRIT Rate reference assuming 4pc Yunkui Tales and P1 Kraken Cradle (90.6–97.2% in combat).',
  '暴击率已包含驱动盘。': 'CRIT Rate includes Drive Disc set bonuses.',
  '暴击率包含驱动盘效果，实际生效状态会影响比较。':
    'CRIT Rate includes Drive Disc bonuses; uptime affects comparison.',
  '触发驱动盘的暴击加成后，对照这组暴击率目标。':
    'Compare against these CRIT Rate targets after Drive Disc CRIT bonuses are active.',
  '攻击力低于 3000 时优先攻击力，其后优先异常精通；物理队与非物理队的暴击路线不同。':
    'Prioritize ATK up to 3,000, then Anomaly Proficiency; CRIT routing differs between Physical and non-Physical teams.',
  '先满足上方攻击力目标，再补异常精通。':
    'Reach the ATK target above first, then stack Anomaly Proficiency.',
  '额外能力生效时暴击率为 90–100%；有妮可 6 影时上限为 55%。暴击伤害按未使用「混沌重金属」计算。':
    'CRIT Rate targets 90–100% with Additional Ability active (55% cap with M6 Nicole); CRIT DMG assumes no Chaotic Metal.',
  '暴击率参考为60%–70%；妮可六影时上限为55%，需核对实际队友与影画。':
    'CRIT Rate reference is 60–70% (capped at 55% with M6 Nicole); verify your teammates and Mindscapes.',
  '触发追加能力后，战斗中暴击率以90%～100%为目标。':
    'Aim for 90–100% in-combat CRIT Rate once Additional Ability is active.',
  '搭配6影妮可时，开战前面板暴击率以55%为上限。':
    'With M6 Nicole, cap out-of-combat CRIT Rate at 55%.',
  '暴击伤害目标按未装备「混沌重金属」计算。':
    'CRIT DMG target assumes Chaotic Metal is not equipped.',
  '异常掌控数值为掌控6号位配装参考；改用攻击6号位时，不按该数值判断未达标。':
    'Anomaly Mastery assumes an AM Disc 6; do not treat it as a deficit if running ATK Disc 6.',
  '6号位选异常掌控时，按上方掌控目标培养；选攻击力时不必追求同一掌控数值。':
    'Follow the AM target above with AM Disc 6; skip it if using ATK% Disc 6.',
  '异常掌控数值为掌控6号位配装参考；改用回能或攻击6号位时，不按该数值判断未达标。':
    'Anomaly Mastery assumes an AM Disc 6; do not treat it as a deficit if running ER or ATK Disc 6.',
  '6号位选异常掌控时，按上方掌控目标培养；选回能或攻击力时不必追求同一掌控数值。':
    'Follow the AM target above with AM Disc 6; skip it if using ER or ATK% Disc 6.',
  '暴击率75%–95%；80%只对应冰焰异常积蓄增益封顶，不把更高面板视为额外机制收益。':
    'CRIT Rate 75–95%; 80% caps the Frostburn Anomaly Buildup bonus—higher CRIT does not add extra mechanic scaling.',
  '80%暴击率可使冰焰异常积蓄增益封顶；更高暴击率不再增加该机制收益。':
    '80% CRIT Rate caps the Frostburn Anomaly Buildup bonus.',
  '异常掌控116+只满足折枝剑歌四件套的115门槛；不作为所有分支的通用上限。':
    '116+ Anomaly Mastery satisfies the 115 threshold for 4pc Branch & Blade Song, not a universal cap.',
  '使用「折枝剑歌」四件套时，异常掌控至少堆到116。':
    'Reach at least 116 Anomaly Mastery when running 4pc Branch & Blade Song.',
  '暴击伤害区间受音擎副属性与 4 号位选择影响；仅作配装参考，不是唯一毕业线或精确实战结论。':
    'CRIT DMG range depends on W-Engine substat and Disc 4 main stat; use as a build reference only.',
  '能量回复加成按百分比计，与每秒能量自动回复分开。':
    'Energy Regen % bonus is tracked separately from flat Energy Regen/s.',

  // Contextual mechanic preparation lines (Lucy, Soukaku, Yuzuha, Pan Yinhu, Astra, Rina, Roxy, Sigrid, Zhao)
  '加油增益由强化特殊技触发，影画2另支持连携或终结技触发；接受者为全队、邦布与亲卫队，不依赖核心技等级或追加能力队伍条件。':
    'Cheer On triggers from EX Special (or Chain/Ultimate at M2), buffing the squad, Bangboo, and Guard Boars regardless of Core level or Additional Ability.',
  '用强化特殊技触发「加油」，提升全队、邦布和亲卫队的攻击力；2影后也可用连携技或终结技触发。':
    'Trigger Cheer On via EX Special (or Chain/Ultimate at M2) to buff squad, Bangboo, and Guard Boars ATK.',
  '准备值与整数配装记录分别显示；达到准备值不代表加油窗口已生效。':
    'Exact preparation thresholds are shown separately from rounded guide targets; meeting them does not guarantee active buff uptime.',
  '攻击增益转交给展旗所触发快速支援或连携的接收者；不要求同冰属性或同阵营，额外冰增伤另按追加能力条件。':
    'ATK buff transfers to the Agent entering via Fly the Flag Quick Assist or Chain Attack; Ice DMG bonus separately requires Additional Ability.',
  '用展旗触发快速支援或连携，再切入需要攻击力加成的角色；冰伤加成另需触发追加能力。':
    'Use Fly the Flag to trigger Quick Assist or Chain Attack for the recipient; Ice DMG bonus still requires Additional Ability.',
  '机制准备线不取整，也不证明展旗、涡流消耗或增益转交已经发生。':
    'Mechanic thresholds are unrounded and do not assume Fly the Flag, Vortex consumption, or handoff has occurred.',
  '两种强化特殊技或终结技命中后给予全队40秒狸愿；攻击转化不要求追加能力队伍条件，额外异常掌控另按追加条件。':
    'Hitting with either EX Special or Ultimate grants 40s Tanuki Wish to the squad; ATK transfer does not require Additional Ability, while bonus AM does.',
  '用任一种强化特殊技或终结技命中敌人，为全队附加40秒「狸愿」；异常掌控加成另需触发追加能力。':
    'Hit with either EX Special or Ultimate for 40s squad Tanuki Wish; bonus Anomaly Mastery also requires Additional Ability.',
  '建议先培养攻击力，再培养异常精通；异常精通不触发核心攻击转化，准备值达标不代表狸愿窗口生效。':
    'Build ATK first, then Anomaly Proficiency; AP does not trigger Core ATK transfer, and meeting the threshold does not guarantee Tanuki Wish uptime.',
  '强化特殊技命中触发快速支援后，随后经该快速支援或连携入场的代理人接收25秒贯穿力；不视为无条件全队增益。':
    'After EX Special triggers Quick Assist, the Agent entering via that Quick Assist or Chain Attack receives 25s Sheer Force (not an unconditional squad buff).',
  '强化特殊技命中后，用快速支援或连携切入需要贯穿力的角色，增益持续25秒。':
    'After EX Special hits, Quick Assist or Chain into the recipient to grant 25s Sheer Force.',
  '静听嘉音四件套、达标后优先回能属于配装选择；准备值达标不代表转交窗口已激活。':
    '4pc Astral Voice and Energy Regen after meeting ATK are build choices; meeting the threshold does not guarantee buff handoff.',
  '攻击力达标后优先能量自动回复；增益仍需完成快速支援或连携交接。':
    'Prioritize Energy Regen once ATK is met; buff transfer still requires Quick Assist or Chain handoff.',
  '咏叹华彩有效、通过快速支援或连携交接时给予耀嘉音与接收者攻击增益；准备线不证明窗口或转交已发生。':
    'While Idyllic Cadenza is active, Quick Assist or Chain handoffs grant ATK to Astra Yao and the recipient; threshold alone does not confirm handoff.',
  '保持「咏叹华彩」，用快速支援或连携技把攻击增益交给下一名角色。':
    'Keep Idyllic Cadenza active and pass the ATK buff to the next Agent via Quick Assist or Chain Attack.',
  '3430及3429/2963是特定配装记录；满档所需数值按实际核心与影画计算。':
    '3,430 and 3,429/2,963 are guide reference snapshots; exact max-buff thresholds scale with your actual Core Skill and Mindscape.',
  '玩偶在场时给其他队员提供穿透；影画1近距离同时放大增益与上限，因此不改变本准备线，但不假定玩偶或距离窗口常驻。':
    'Dolls grant PEN Ratio to teammates while on-field; M1 scales both ratio and cap equally at close range, leaving this threshold unchanged.',
  '玩偶在场时向其他队员提供穿透；1影近距离同时提高增益与上限，不改变初始穿透目标。':
    'Dolls grant PEN Ratio to teammates while active; M1 raises both ratio and cap at close range without changing the initial PEN target.',
  '38%–72%是配装参考区间；各核心的增益上限准备值分别计算。':
    '38%–72% is a guide reference range; exact max-buff thresholds are calculated per Core Skill level.',
  '暴击率74.6%–100%随音擎与配置变化；使用「绯月银棺」时，初始76%可在音擎加成后达到100%。':
    '74.6%–100% CRIT Rate varies by W-Engine; with Crimson Moon Casket, 76% initial CRIT Rate reaches 100% after the W-Engine buff.',
  '满核心时回能转换的冲击加成在3.12达到上限；该参考数值按两个回能2件套计算，常规4+2搭配不必强求。':
    'At Max Core, Energy Regen-to-Impact caps at 3.12 (based on double 2pc ER sets); standard 4+2 builds do not need to force it.',
  '回能转冲击的上限随核心等级变化；双回能2件套为可选方案。':
    'Energy-to-Impact cap scales with Core level; double 2pc ER sets are optional.',
  '按未预支其他音擎或队友战斗暴击增益的配置计算初始暴击准备线；有额外增益时可进一步比较。':
    'Initial CRIT Rate threshold assumes no extra W-Engine or teammate in-combat CRIT buffs; compare further if you have them.',
  '暴伤增益仅给非锋御接受者，锐暴增益仅给锋御接受者；均需浸染或涤净对应属性及风属性窗口，不代表增益常驻。':
    'CRIT DMG buffs apply only to non-Armorer teammates and Laceration DMG buffs only to Armorer teammates during active element/Wind windows.',
  '触发「浸染」或「涤净」的对应属性及风属性增益时，锋御队友获得锐暴增益，其他队友获得暴击伤害增益。':
    'During active Infuse/Purify element and Wind buffs, Armorer teammates gain Laceration DMG while others gain CRIT DMG.',
  '巡空枪势需要触发并保持对应状态；准备线不代表该战斗窗口正在生效。':
    'Aerial Patrol stance must be triggered and maintained; meeting the threshold does not mean the window is active.',
  '需触发并保持巡空枪势。': 'Trigger and maintain Aerial Patrol stance.',
  '33.8%是特定配装记录；满核心配合66%增益时为99.8%。机制满暴需初始暴击34%，两者不能混用。':
    '33.8% is a guide build observation (99.8% with +66% at Max Core); exact 100% mechanic threshold is 34% initial CRIT Rate.',
  '60级配装参考暴击率33.8%，不是精确满暴线；满核心且巡空枪势有效、无其他暴击加成时为99.8%，数学满暴点为34%。状态失效或配置改变时需重新计算。':
    '33.8% is a Lv. 60 guide reference (99.8% at Max Core with Aerial Patrol); exact 100% threshold is 34%. Recalculate if buffs or gear change.',
  '满核心时，面板暴击率达到34%，开启「巡空枪势」即可满暴。':
    'At Max Core, 34% menu CRIT Rate reaches 100% CRIT Rate during Aerial Patrol.',
  '初始生命27000可使追加能力增益满档；该生命目标不随核心技等级变化。':
    '27,000 initial HP maxes the Additional Ability buff and does not vary with Core Skill level.',
  '初始生命27000可使追加能力增益满档，不随核心等级变化。':
    '27,000 initial HP maxes the Additional Ability buff regardless of Core level.',
  '一般生命参考为25000+；毕业推荐采用追加能力的27000初始生命满档目标。':
    'General HP reference is 25,000+; endgame targets 27,000 initial HP to max the Additional Ability.',
  '这是初始生命对应的追加增益满档目标，不是全部生命收益的上限。':
    'This caps the Additional Ability initial-HP bonus, not total HP scaling.',
  '追加能力队伍条件成立且位于以太帷幕中时生效。':
    'Active when Additional Ability team conditions are met inside Ether Veil.',

  // Claret
  '60级养成参考；防御力2300–2600+，生命值9500+。':
    'Lv. 60 reference: 2,300–2,600+ DEF, 9,500+ HP.',
  '60级养成参考：防御力2300–2600+，生命值9500+；生命值为基础参考，无需专门堆叠，防御力不代表机制满档或最佳配置。':
    'Lv. 60 reference: 2,300–2,600+ DEF and 9,500+ HP (HP is baseline only; DEF is a guide target, not a mechanic cap).',
  '128.9%暴击率为「猩红渴望」专武参考；当前未装备该音擎，不作为当前初始暴击目标。':
    '128.9% CRIT Rate is a Crimson Thirst signature reference and does not apply without that W-Engine.',
  '128.9%暴击率以「猩红渴望」为前提，不能套用于其他音擎。':
    '128.9% CRIT Rate assumes Crimson Thirst and does not apply to other W-Engines.',
  '128.9%暴击率以「猩红渴望」为前提，不能套用于其他音擎；计入核心、音擎和队友加成后，局内暴击率尽量接近200%。':
    '128.9% CRIT Rate assumes Crimson Thirst; aim close to 200% in-combat CRIT Rate after Core, W-Engine, and teammate buffs.',
  '初始暴伤按0.35转换为初始暴击；锐暴伤害不直接使用普通暴伤倍率。核心状态下的战斗暴击另算，不能重复算入初始面板。':
    'Initial CRIT DMG converts to CRIT Rate at 0.35x; Laceration DMG does not use regular CRIT DMG multipliers, and in-combat Core CRIT is counted separately.',
  '按开战前面板培养：暴击伤害的35%会转为暴击率，暴击率超过100%后仍能提高锐暴伤害。':
    'Build around pre-combat stats: 35% of CRIT DMG converts to CRIT Rate, and CRIT Rate above 100% continues to boost Laceration DMG.',

  // 3.3 / 3.4 agents: Sunbringer, Robin, Phoenix, Remielle, Severian
  '200%是战斗中的锐暴满档参考。先核对极昼和实际生效的音擎、盘套及队友增益，不将其作为初始面板线。':
    '200% is the in-combat Laceration CRIT cap reference; account for Polar Day, W-Engine, Disc set, and teammate buffs rather than menu stats alone.',
  '防御力2300–2600+是60级配装参考。丽娜穿透方案另按所选套装的防御触发条件核对。':
    '2,300–2,600+ DEF is a Lv. 60 reference; for Rina PEN builds, check your Disc set DEF trigger separately.',
  '满核心「极昼」提供40%暴击率，精1蜃炎梦火提供20%，星之碑4件提供12%。按 Soda 当前面板的局外口径，128%加上这三项正好到200%。':
    'Max Core Polar Day (+40%), P1 Dragonfire Mirage (+20%), and 4pc Starbound Monument (+12%) add 72% CRIT Rate, bringing 128% out-of-combat CRIT Rate to 200% in combat.',
  '无暴击率战斗增益的音擎，满核心和星之碑4件都生效时，局外参考为148%。其他精炼或套装按各自的增益折算。':
    'With a W-Engine without combat CRIT buffs, aim for 148% out-of-combat CRIT Rate (with Max Core and 4pc Starbound Monument). Adjust for other refinements or sets.',
  '防御力示例来自零影60级、精1蜃炎梦火、星之碑4件＋啄木鸟电音2件，4／5／6号位为暴击率／火伤／防御力。示例局外暴击率127.22%，满额还差0.78个百分点。':
    'DEF example assumes M0 Lv. 60, P1 Dragonfire Mirage, 4pc Starbound Monument + 2pc Woodpecker Electro, and CRIT Rate / Fire DMG / DEF% main stats (127.22% menu CRIT Rate).',
  '每1%初始暴击伤害折算0.35%暴击率，已经计入 Soda 局外暴击率。暴击率词条的折算效率更高，战斗内达到200%后优先补防御。':
    'Every 1% initial CRIT DMG converts to 0.35% CRIT Rate (already included in Soda out-of-combat CRIT Rate). CRIT Rate rolls scale better; stack DEF after hitting 200% in combat.',
  '暴击率足够时可换防御力。暴击伤害盘词条更好时，按折算后的暴击率与暴击率主词条比较。':
    'Switch to DEF% once CRIT Rate is sufficient, or compare a strong CRIT DMG Disc 4 by its converted CRIT Rate.',
  '火属性伤害为默认主词条。防御盘的有效副词条更好时，可按现有配装比较。':
    'Fire DMG% is the default main stat; DEF% is viable when its substats are significantly stronger.',
  '初始最大生命值达到 26,000 时，幕后协奏的生命值转防御增益达到上限。':
    'At 26,000 initial Max HP, Backstage Concerto reaches its maximum HP-to-DEF conversion.',
  '初始异常掌控255时，「灼蚀」下敌人受到的异常伤害暴击率达到上限。战斗中的临时掌控增益不计入。':
    'At 255 initial Anomaly Mastery, Anomaly CRIT Rate against Scorched enemies hits its cap (temporary combat AM buffs do not count).',
  '开战前将异常掌控堆到255，可吃满「灼蚀」的异常暴击率加成。':
    'Reach 255 pre-combat Anomaly Mastery to cap the Scorch Anomaly CRIT Rate bonus.',
  '满核心搭配60级专属音擎、法厄同之歌2件和6号位异常掌控，局外异常掌控约255.36。':
    'Max Core with Lv. 60 signature W-Engine, 2pc Phaethon’s Melody, and AM Disc 6 reaches ~255.36 out-of-combat AM.',
  '6号位优先异常掌控；换成攻击力百分比后，开战前掌控仍能达到255时，可选攻击盘。':
    'Prioritize AM on Disc 6; switch to ATK% only if pre-combat AM still reaches 255.',
  '这组参考使用「空羽复归之诗」、谶羽之誓4件＋自由蓝调2件，4号位异常精通、5／6号位攻击力；其他配置按词条方向取舍。':
    'Reference build uses Poem of Returning Feathers, 4pc Oath of the Wing + 2pc Freedom Blues, and AP / ATK% / ATK% main stats; adjust for other setups.',
  '使用「空羽复归之诗」，搭配「谶羽之誓」4件＋「自由蓝调」2件。':
    'Uses Poem of Returning Feathers with 4pc Oath of the Wing + 2pc Freedom Blues.',
  '4号位选异常精通，5、6号位选攻击力百分比。':
    'Uses Anomaly Proficiency on Disc 4 and ATK% on Discs 5–6.',
  '攻击力和异常精通来自同一套参考配装。':
    'ATK and Anomaly Proficiency values come from the same reference build.',
  '三名异常代理人时，初始攻击力的40%转成全队攻击力，最多1600点。蕾米埃尔初始攻击力4000时达到上限。':
    'In a triple-Anomaly squad, 40% of initial ATK transfers to the squad (up to +1,600 ATK, capped at 4,000 initial ATK).',
  '异常精通仍影响异化及耀变；这里的攻击目标只覆盖追加能力的攻击转化。':
    'Anomaly Proficiency still scales Aberration and Lumiflare; this ATK target only covers the Additional Ability ATK transfer.',
  '60级、1影、核心技7级，装备精1专属音擎时，按上方攻击力和异常精通目标培养。':
    'Follow the ATK and Anomaly Proficiency targets above at Lv. 60, M1, Core Lv. 7 with P1 signature W-Engine.',
  '1影：对「灼蚀」敌人造成的异常暴击伤害额外提高25%；「燃烧攻击」造成伤害时，燔焰获取效率提高15%。':
    'M1: +25% Anomaly CRIT DMG against Scorched enemies; +15% Flame buildup when Burning Attacks deal DMG.',
  '队伍中再带一名异常或同阵营角色，即可触发追加能力。':
    'Include another Anomaly or same-faction teammate to activate the Additional Ability.',
  '1影攻击命中时无视15%风抗，连携技积累50点流息。「清场时刻」每60秒可替换为连携技一次，「苍风影猎」可获得一层凭风。':
    'M1 ignores 15% Wind RES on hit and grants 50 Flow on Chain Attack; Clearing Time swaps to Chain once per 60s and Azure Wind’s Shadowhunt grants 1 Wind stack.',
  '2影入场回复150点流息，勘域模式每180秒限一次。极限闪避或发动「苍风影猎」后，穿透率提升20%，持续25秒。':
    'M2 restores 150 Flow on entry (once per 180s in exploration); Perfect Dodge or Azure Wind’s Shadowhunt grants +20% PEN Ratio for 25s.',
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
    (stat) => `${statNameEn[stat] ?? stat} is marked optional and excluded from out-of-combat gap checks.`,
  ],
  [
    /^参考配置：(.+)$/u,
    (rest) => `Reference build: ${formatDevelopmentEntityText(rest)}`,
  ],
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
