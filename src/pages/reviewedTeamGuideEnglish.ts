import type { AppLocale } from '../i18n/locale'

// The source text identifies each reviewed passage across the team and workbench views.
const english: Readonly<Record<string, string>> = {
  强化特殊技与异常接力: 'EX Special Attacks and Anomaly rotations',
  柏妮思补火与卡芙卡接力: 'Refreshing Burn and switching back to Kafka',
  月城柳与卡芙卡接力: 'Switching between Yanagi and Kafka',
  南宫羽失衡期间的异常接力: 'Anomaly rotations during Nangong Yu’s Stun window',
  '先用柚叶提供增益，让薇薇安补充羽毛并施加以太异常，换卡芙卡触发掣电。':
    'Start with Yuzuha’s buffs. Build up feathers and inflict Corruption with Vivian, then switch to Kafka to trigger her extra Disorder hit.',
  '柚叶先提供增益，月城柳与卡芙卡轮流上场。留意两人的能量，避免同时耗尽。':
    'Apply Yuzuha’s buffs, then alternate between Yanagi and Kafka. Keep some Energy in reserve on one of them.',
  '让柏妮思先挂火，柚叶补充增益，换卡芙卡打出电异常和紊乱。':
    'Apply Burn with Burnice, add Yuzuha’s buffs, then switch to Kafka to trigger Shock and Disorder.',
  '薇薇安先准备羽毛，南宫羽打出失衡，卡芙卡接快速支援并集中使用强化特殊技。':
    'Build up feathers with Vivian and Stun the enemy with Nangong Yu. Bring Kafka in with a Quick Assist and chain her EX Special Attacks.',
  '莱卡恩推进失衡，苍角把攻击加成交给星见雅，星见雅在失衡时集中输出。':
    'Lycaon builds Daze, Soukaku passes her ATK buff to Miyabi, and Miyabi deals her burst damage during Stun.',
  '星见雅先施加烈霜。莱卡恩蓄力普攻推进失衡，苍角用展旗把攻击力加成交给星见雅。':
    'Apply Frost with Miyabi first. Build Daze with Lycaon’s charged Basic Attacks, then use Soukaku’s Fly the Flag to pass her ATK buff to Miyabi.',
  '失衡前分别控好普通冰和烈霜积蓄。用莱卡恩或苍角触发冰异常结算紊乱，再切星见雅攒满六点落霜，把满蓄普攻和终结技留给失衡窗口。':
    'Manage the Ice and Frost buildup gauges separately before Stun. Trigger Ice Anomaly with Lycaon or Soukaku to cause Disorder. Return to Miyabi and build six Fallen Frost. Save her fully charged Basic Attack and Ultimate for the Stun window.',
  '扳机补失衡，零号·安比在失衡时打追击，奥菲丝终结后快支切回安比。':
    'Trigger builds Daze and Soldier 0: Anby lands Aftershocks during Stun. Use the Quick Assist after Orphie’s Ultimate to bring Anby back in.',
  '扳机先攒「绝意」，零号·安比贴身积累标记并推进失衡。失衡后接扳机连携，触发山大王四件套增益。':
    'Build Purge with Trigger first. Soldier 0: Anby fights at close range to build marks and Daze. Use Trigger’s Chain Attack once the enemy is Stunned to activate the four-piece King of the Summit buff.',
  '零号·安比至少有 60 点能量时，先用消耗标记的特殊技打满一组追击，再接终结。奥菲丝终结后用快速支援切回零号·安比，以强化特殊技续上追击。':
    'With at least 60 Energy on Soldier 0: Anby, spend her marks with her Special Attack to complete one set of Aftershocks before using her Ultimate. After Orphie’s Ultimate, Quick Assist back to Anby and use her EX Special Attack to continue the Aftershocks.',
  '知更鸟留后台支援，珂蕾妲打失衡，挽昼接连携爆发。':
    'Robin supports from off-field, Koleda Stuns the enemy, and Sunbringer takes the Chain Attack into her burst.',
  '珂蕾妲解锁强化后的额外能力后，挽昼可以触发它。':
    'Once Koleda has unlocked her enhanced Additional Ability, Sunbringer can activate it.',
  '知更鸟用「万籁与我同歌」，接快速支援转入幕后协奏。让珂蕾妲接战。她有能量时，普攻第二或第四段后接强化特殊技「沸腾熔炉」直接引爆。':
    'Use Robin’s Special Attack, All Voices Sing With Me, then take the Quick Assist to move her into Backstage Concerto. Bring in Koleda. When she has enough Energy, use her EX Special Attack, Boiling Furnace, after her second or fourth Basic Attack to trigger an immediate explosion.',
  '珂蕾妲解锁强化后的额外能力后，挽昼的锋御身份可触发该能力。':
    'After Koleda unlocks her enhanced Additional Ability, Sunbringer’s Armorer Specialty satisfies its activation condition.',
  '失衡前让挽昼攒愿火，珂蕾妲打出失衡后再让挽昼接连携。':
    'Build Wishfire with Sunbringer before Stun. After Koleda Stuns the enemy, take the Chain Attack with Sunbringer.',
  '挽昼有 120 愿火且手上没有链齿、旗令和愿核时，可长按普攻打「执旌·聚锋」。一段终结花 3,000 喧响，把已有的旗令转成愿核。若一段命中失衡敌人时手上没有旗令，下一次获得旗令时再转成愿核。有愿核即可放二段。':
    'With 120 Wishfire and no Chain Teeth, Flag Order, or Wishcore, hold Basic Attack to use Flagbearer – Gathering Blades. The first Ultimate costs 3,000 Decibels and converts an existing Flag Order into Wishcore. If it hits a Stunned enemy while Sunbringer has no Flag Order, the next Flag Order she gains is converted instead. Use her second Ultimate once she has Wishcore.',
  '知更鸟留后台支援，丽娜提供穿透率，挽昼靠招架推进失衡并接爆发。':
    'Robin supports from off-field, Rina supplies PEN Ratio, and Sunbringer builds Daze by parrying before her burst.',
  '敌人快失衡时用丽娜补人偶，让穿透增益覆盖挽昼的爆发。':
    'Send Rina’s dolls out again just before Stun so that Sunbringer’s burst benefits from the PEN Ratio buff.',
  '知更鸟用「万籁与我同歌」，接快速支援转入幕后协奏。丽娜有能量时开「笨蛋消失魔法」派出人偶，再切挽昼吃穿透率增益。':
    'Use Robin’s Special Attack, All Voices Sing With Me, then take the Quick Assist to move her into Backstage Concerto. When Rina has enough Energy, use her EX Special Attack, Dimwit Disappearing Trick, to send out the dolls. Switch to Sunbringer while Rina’s PEN Ratio buff is active.',
  '挽昼主要靠招架支援接支援突击积累失衡。等敌人快失衡时，用丽娜补人偶，把穿透增益留给挽昼的爆发。':
    'Sunbringer builds most of her Daze with Defensive Assists followed by Assist Follow-Ups. Refresh Rina’s dolls just before Stun to keep their PEN Ratio buff on Sunbringer’s burst.',
  '扳机攒「绝意」后在后台补失衡，知更鸟留后台支援，挽昼在失衡时爆发。':
    'Trigger builds Purge and provides off-field Daze. Robin supports from off-field, and Sunbringer bursts during Stun.',
  '这队无法激活扳机的额外能力。': 'This team cannot activate Trigger’s Additional Ability.',
  '知更鸟用「万籁与我同歌」，接快速支援转入幕后协奏。长按扳机普攻进入狙击姿态，射击命中攒「绝意」后切挽昼。':
    'Use Robin’s Special Attack, All Voices Sing With Me, then take the Quick Assist to move her into Backstage Concerto. Hold Trigger’s Basic Attack to enter sniper stance. Land shots to build Purge, then switch to Sunbringer.',
  '让挽昼普攻或特殊技命中，触发后台「协奏狙杀」积累失衡。扳机的「绝意」见底时再短暂回场补充。这队的扳机额外能力不会激活。':
    'Land Basic or Special Attacks with Sunbringer to trigger the off-field Harmonizing Shot and build Daze. Bring Trigger back briefly to replenish Purge when it runs low. Her Additional Ability stays inactive in this team.',
  '敌人快失衡时，挽昼留住愿火和终结资源，等扳机的追加攻击或挽昼的招架推入失衡后接爆发。':
    'Near Stun, keep Sunbringer’s Wishfire and Ultimate resources in reserve. Start her burst after Trigger’s Aftershock or Sunbringer’s parry Stuns the enemy.',
  '洛克茜推进失衡并延长输出窗口，知更鸟留后台支援，挽昼接爆发。':
    'Roxy builds Daze and extends the Stun window. Robin supports from off-field, and Sunbringer uses the window for her burst.',
  '知更鸟用「万籁与我同歌」，接快速支援转入幕后协奏。洛克茜有能量时长按「小心风寒」进入自旋，退出自旋时自动接「敬请安息」。':
    'Use Robin’s Special Attack, All Voices Sing With Me, then take the Quick Assist to move her into Backstage Concerto. When Roxy has enough Energy, hold Don’t Catch a Chill to enter Whirlwind. Exiting Whirlwind automatically triggers Kindly Rest in Peace.',
  '风眼与风能合计至少 3 个时，「敬请安息」会接「恕不远送」。洛克茜随后退场交给挽昼攒愿火，留意能量再回场。':
    'With at least three Eyes of the Storm and Wind Energy combined, Kindly Rest in Peace continues into Forgive Me for Not Seeing You Off. Switch to Sunbringer to build Wishfire and bring Roxy back when her Energy allows.',
  '挽昼能启用洛克茜的失衡易伤与延长效果。洛克茜打出失衡后，把延长出的窗口留给挽昼爆发。':
    'Sunbringer enables Roxy’s Stun DMG Multiplier and Stun extension. Once Roxy Stuns the enemy, use the extended window for Sunbringer’s burst.',
  '橘福福攒威风后交给挽昼站场，知更鸟维持护盾，挽昼在「虎啸」期间打连携和终结技。':
    'Build Might with Ju Fufu and switch to Sunbringer. Robin maintains the shield. Use Sunbringer’s Chain Attack and Ultimate while Tiger’s Roar is active.',
  '橘福福用「恶虎七式改·下山猛虎」攒 80 点威风，再换挽昼站场。让知更鸟留在后台维持护盾。':
    'Build 80 Might with Ju Fufu’s EX Special Attack, Tiger Seven Forms Alt – Mountain-Descending Savage Tiger. Switch to Sunbringer and keep Robin off-field to maintain the shield.',
  '橘福福在后台且威风达到 100 点时，「虎威」命中可触发「虎釜震煞」。在随之开启的「虎啸」期间使用挽昼的连携和终结技。':
    'With Ju Fufu off-field and at least 100 Might, a hit from Hu Wei can trigger Suppressing Tiger Cauldron. Use Sunbringer’s Chain Attack and Ultimate during the Tiger’s Roar effect that follows.',
  '柚叶提供全队增益，琉音用升级连携开窗口，让赛维里安接终结技。':
    'Yuzuha buffs the team. Dialyn opens a Chain Attack window and upgrades the next Chain Attack so Severian can use his Ultimate.',
  '柚叶用强化特殊技或终结技命中敌人，可为全队施加持续 40 秒的「狸之愿」。本队能获得攻击力和增伤。':
    'Land Yuzuha’s EX Special Attack or Ultimate to give the team Tanuki Wish for 40 seconds. This team receives the ATK and DMG buffs.',
  '琉音有 90 点好评并打开连携窗口时，可用升级连携让赛维里安接终结技。赛维里安手上有 100 流息时，先用「苍风影猎」消耗，再用终结技补回。':
    'With 90 Positive Reviews, Dialyn can open a Chain Attack window and upgrade Severian’s Chain Attack to his Ultimate. If Severian has 100 Flow, spend it on Azure Wind’s Shadowhunt before using his Ultimate to restore it.',
  '柚叶提供增益，诺姆用炮台提供额外连携，赛维里安接手输出。':
    'Yuzuha provides buffs, Norma’s turret enables an extra Chain Attack, and Severian takes the field to deal damage.',
  '让赛维里安排在诺姆前一位，才能接这次额外连携。':
    'Place Severian immediately before Norma in the lineup so he can take the extra Chain Attack.',
  '柚叶用强化特殊技或终结技命中后开启「狸之愿」，覆盖赛维里安的站场输出。':
    'Hit with Yuzuha’s EX Special Attack or Ultimate to activate Tanuki Wish and buff Severian while he is on-field.',
  '诺姆用「嗯呢弹幕」部署炮台。预热膛温满 80% 时，用「帽子把戏」把快速支援替换为额外连携，让站在诺姆前一位的赛维里安接手。':
    'Deploy Norma’s turret with her barrage. Once Preheated Chamber reaches 80%, use Hat Trick to replace the Quick Assist with an extra Chain Attack. Give it to Severian in the slot immediately before Norma.',
  '洛克茜凑双风并补失衡，琉音用升级连携让赛维里安接终结技。':
    'Roxy provides a second Wind Agent and builds Daze. Dialyn upgrades Severian’s Chain Attack to an Ultimate.',
  '琉音和洛克茜的同类失衡延时不叠加。':
    'Dialyn’s and Roxy’s Stun extensions of the same type do not stack.',
  '洛克茜让队里有两名风属性角色，赛维里安获得额外增伤。琉音和洛克茜的同类失衡延时不叠加。':
    'Roxy gives the team a second Wind Agent, granting Severian bonus damage. Dialyn’s and Roxy’s Stun extensions of the same type do not stack.',
  '留意琉音的好评和洛克茜的风化状态。琉音攒到 90 点好评，用「送客！」打开连携窗口时，可让赛维里安接终结技。赛维里安有 100 流息时，可先花流息，再用终结技补回。':
    'Track Dialyn’s Positive Reviews and Roxy’s Windswept status. At 90 Positive Reviews, open a Chain Attack window with Dialyn’s Get Lost! so Severian can use his Ultimate. At 100 Flow, Severian can spend it first and then refill it with his Ultimate.',
  'Prydwen · 星见雅冻队': 'Prydwen · Miyabi’s Freeze team',
  'Prydwen · 莱卡恩的冰队打法': 'Prydwen · Lycaon’s Ice teams',
  'Prydwen · 零号·安比、扳机、奥菲丝出招':
    'Prydwen · Soldier 0: Anby, Trigger, and Orphie rotation',
  '米游社 · 挽昼与珂蕾妲配队': 'HoYoLAB CN · Sunbringer and Koleda',
  '指玩 · 挽昼击破位选择': 'Zhiwan · Stun partners for Sunbringer',
  '珂蕾妲 · 沸腾熔炉': 'Koleda · Boiling Furnace',
  '米游社 · 挽昼配队攻略': 'HoYoLAB CN · Sunbringer team guide',
  '米游社 · 挽昼与丽娜双辅助': 'HoYoLAB CN · Sunbringer and Rina double Support',
  '丽娜 · 笨蛋消失魔法与迷你毁灭拍档': 'Rina · EX Special Attack and doll support',
  '扳机 · 无音狙杀与协奏狙杀': 'Trigger · sniper stance and Harmonizing Shot',
  'UU TOP · 挽昼、知更鸟、洛克茜': 'UU TOP · Sunbringer, Robin, and Roxy',
  'Enjoygm · 知更鸟队伍循环': 'Enjoygm · Robin team rotations',
  '洛克茜 · 小心风寒、敬请安息与恕不远送': 'Roxy · Whirlwind and its follow-ups',
  '橘福福 · 下山猛虎、虎釜震煞与虎啸':
    'Ju Fufu · Mountain-Descending Savage Tiger, Chain Attack, and Tiger’s Roar',
  'TL;DR ZZZ · 赛维里安与琉音': 'TL;DR ZZZ · Severian and Dialyn',
  '3.4 技能资料 · 柚叶的狸之愿': '3.4 skills · Yuzuha’s Tanuki Wish',
  '3.4 技能资料 · 琉音的升级连携': '3.4 skills · Dialyn’s upgraded Chain Attack',
  '3.4 技能资料 · 赛维里安的流息': '3.4 skills · Severian’s Flow',
  '3.3 历史实战 · 同阵容危局': '3.3 footage · same team in Deadly Assault',
  '3.4 技能资料 · 诺姆的炮台与额外连携': '3.4 skills · Norma’s turret and extra Chain Attack',
  '3.3 历史实战 · 同阵容双击破': '3.3 footage · same double-Stun team',
  '3.4 技能资料 · 洛克茜的风化与失衡': '3.4 skills · Roxy’s Windswept and Stun effects',
  '3.4 技能资料 · 赛维里安的风队增益': '3.4 skills · Severian’s Wind team buff',
  双辅队危局实战: 'Deadly Assault · double-Support team footage',
  卢西娅的梦境与快速支援: 'Lucia’s Dream and Quick Assist',
  诺姆队站位对照: 'Norma team · lineup comparison',
  '璐洛洛 · 雅南柚实战（16:00）': 'Luluoluo · Miyabi, Nangong Yu, and Yuzuha gameplay (16:00)',
  'TL;DR ZZZ · 雅南柚轮转': 'TL;DR ZZZ · Miyabi, Nangong Yu, and Yuzuha rotation',
  '紫罗兰打烊啦 · 3.4 仪橘卢': 'Ziluolan Dayangla · Yixuan, Ju Fufu, and Lucia in 3.4',
  '青枫 · 3.4 橘福福潜能机制': 'Qingfeng · Ju Fufu’s Potential in 3.4',
  '米游社 · 诺姆、赛维里安与千夏': 'HoYoLAB CN · Norma, Severian, and Sunna',
  'BWIKI · 扳机的绝意与后台攻击': 'BWIKI · Trigger’s Purge and off-field attacks',
  '打游戏的老二 · 维琳娜／柚叶／柏妮思': 'Da Youxi De Lao’er · Velina, Yuzuha, and Burnice',
  '卢西娅攻略 · 仪玄与扳机的站位和交接': 'Lucia guide · Yixuan and Trigger lineup and handoffs',
  'TapTap · 菲欧妮、薇薇安与柚叶': 'TapTap · Phoenix, Vivian, and Yuzuha',
  '社区实战 · 同阵容危局 3.3': 'Community footage · same team in 3.3 Deadly Assault',
  '3.4 技能资料 · 琉音的送客与升级连携':
    '3.4 skills · Dialyn’s Get Lost! and upgraded Chain Attack',
  '社区实战 · 同阵容危局 3.4': 'Community footage · same team in 3.4 Deadly Assault',
  '3.4 技能资料 · 诺姆的炮台与快速支援': '3.4 skills · Norma’s turret and Quick Assist',
  '米游社 · 赛维里安的通用击破替位': 'HoYoLAB CN · alternative Stun partners for Severian',
  'TL&D · 赛维里安连携与终结循环': 'TL&D · Severian’s Chain Attack and Ultimate rotation',
  '3.4 技能资料 · 洛克茜': '3.4 skills · Roxy',
  'TL;DR ZZZ · 赛维里安击破与支援替位':
    'TL;DR ZZZ · alternative Stun and Support Agents for Severian',
  '官方 · 3.4 更新与赛维里安影画修正': 'Official · 3.4 update and Severian Mindscape fix',
  'HoyoBuild · 诺姆与赛维里安编队': 'HoyoBuild · Norma and Severian lineup',
  '3.4 技能资料 · 赛维里安': '3.4 skills · Severian',
  '3.4 技能资料 · 珂蕾妲': '3.4 skills · Koleda',
  '社区实战 · 3.4 同队满潜片段': 'Community footage · same team at full Potential in 3.4',
  '米游社 · 维琳娜与爱芮的搭配、柚叶替位':
    'HoYoLAB CN · Velina and Aria team, with Yuzuha as an alternative',
  '3.4 技能资料 · 爱芮的绝对音准': '3.4 skills · Aria’s Perfect Pitch',
  '3.4 技能资料 · 维琳娜的风切变': '3.4 skills · Velina’s Wind Shear',
  '3.4 技能资料 · 耀嘉音的风铃与旧约': '3.4 skills · Astra Yao’s Windchimes & Oaths',
  '社区攻略 · 赛维里安与琉音的流息循环': 'Community guide · Severian and Dialyn’s Flow rotation',
  '挽昼负责锋御输出，知更鸟提供护盾与增益，诺姆补充失衡。':
    'Sunbringer handles Armorer damage, Robin provides shields and buffs, and Norma builds Daze.',
  '克拉蕾负责锋御输出，知更鸟提供护盾与增益，洛克茜补充失衡。':
    'Claret handles Armorer damage, Robin provides shields and buffs, and Roxy builds Daze.',
  '用洛克茜替换击破位，知更鸟在后台维持护盾和防御增益，挽昼在失衡时集中输出。':
    'Roxy fills the Stun slot, Robin maintains shields and DEF buffs from off-field, and Sunbringer bursts during Stun.',
  '已有珂蕾妲时可用她替换击破位。珂蕾妲解锁强化后的额外能力后，可由挽昼的锋御身份触发。':
    'Use Koleda as an alternative Stun partner when owned. Once her enhanced Additional Ability is unlocked, Sunbringer’s Armorer specialty activates it.',
  '扳机短暂站场启动后可在后台补失衡，挽昼与知更鸟这组成员无法触发扳机的额外能力。':
    'Trigger builds off-field Daze after a brief setup, though Sunbringer and Robin cannot activate Trigger’s Additional Ability.',
  '缺少击破位时可尝试双辅助，主要靠挽昼的支援反击积累失衡。':
    'When lacking a Stun Agent, try double Support and build Daze mainly through Sunbringer’s Assist Counters.',
  '维琳娜触发风化与乱流，菲欧妮的异常暴击可配合蕾米埃尔的耀变。':
    'Velina triggers Windswept and Vortex while Phoenix’s Anomaly CRITs pair with Remielle’s Lumiflare.',
  '没有蕾米埃尔时，柚叶与维琳娜配合积累火异常与触发乱流，菲欧妮承担主要输出。':
    'Without Remielle, Yuzuha and Velina pair to build Fire Anomaly and trigger Vortex while Phoenix deals the main damage.',
  '诺姆补充失衡与连携机会，耀嘉音衔接快速支援，赛维里安通过连携补充流息。':
    'Norma adds Daze and Chain Attacks, Astra Yao chains Quick Assists, and Severian refills Flow through Chain Attacks.',
  '琉音可替诺姆，利用赛维里安连携回流息的机制安排爆发。':
    'Dialyn can replace Norma, using Severian’s Chain Attack Flow refund to set up bursts.',
  '千夏辅助连携，诺姆提供击破与连携机会，适合按失衡窗口安排赛维里安的爆发。':
    'Sunna supports Chain Attacks while Norma provides Stun and extra Chain windows for Severian’s Stun bursts.',
  '洛克茜与赛维里安同为风属性，负责拉长失衡窗口，耀嘉音衔接快速支援与攻击增益。':
    'Roxy shares Wind with Severian and extends Stun windows, while Astra Yao links Quick Assists and ATK buffs.',
}

export function localizedTeamGuideText(text: string, locale: AppLocale): string {
  return locale === 'en' ? (english[text] ?? text) : text
}
