import type { TeamStructuredRhythm } from './teamRotationSummaryPresentation'

// Skills and core passives in current-encyclopedia-display.3.4. These are input
// suggestions, never a reviewed axis, elapsed-time estimate, or rating evidence.
type Cue = readonly [zh: string, en: string]
type Sequence = Readonly<{
  primary: string
  order: string
  opening: Cue
  handoff: Cue
  burst: Cue
  loop: Cue
}>

const wind: Cue = [
  '维琳娜先用普攻积蓄风异常，能量够时接「扬清」。',
  'Build Wind Anomaly with Velina’s Basics. Use her first EX Special when Energy allows.',
]
const tint: Cue = [
  '维琳娜攒到2点风蚀后，等目标浸染，再让下一次乱流的广域气旋命中。',
  'At two Windbite stacks, aim Velina’s next Vortex at a tinted target so the larger whirlwind can pick up its element.',
]
const scorch: Cue = [
  '菲欧妮用「眩焰」接普攻第三、四段。趁目标有灼蚀，继续打火异常。',
  'Follow Phoenix’s spinning EX Special with Basics 3 and 4. Build Fire Anomaly while her mark is active.',
]
const plunge: Cue = [
  '菲欧妮有足够能量时用「眩焰」接「坠阳」，再按普攻接第三段。',
  'With enough Energy, chain Phoenix’s two EX Specials and tap Basic to resume at hit 3.',
]
const fire: Cue = [
  '菲欧妮用普攻第三、四段积攒燔焰。再次打出异常伤害就能刷新灼蚀。',
  'Use Phoenix’s third and fourth Basics to build her gauge. Deal Anomaly damage again to refresh her mark.',
]
const piper: Cue = [
  '派派先用普攻攒能量，留好长按特殊技持续旋转的消耗。',
  'Build Energy with Piper’s Basics. Save enough to sustain her spin by holding Special.',
]
const chase: Cue = [
  '波可娜用强化特殊技进入猎步，随后切人。',
  'Enter Hunter’s Gait with Pulchra’s EX Special, then switch out.',
]
const feathers: Cue = [
  '薇薇安用强化特殊技补飞羽，浮游时按普攻打「悬落」，把飞羽转成护羽。',
  'Have Vivian use EX Special for feathers, then tap Basic while airborne to convert them into Guard Feathers with Plunge.',
]
const bloom: Cue = [
  '目标已有异常、薇薇安还有护羽时，让队友的强化特殊技命中，触发落羽生花和异放。',
  'With Guard Feathers ready, hit an enemy under Anomaly with an ally’s EX Special to trigger Vivian’s Featherbloom and Abloom.',
]
const refill: Cue = [
  '护羽快用完就让薇薇安回来补飞羽，再用「悬落」补护羽。同一招强化特殊技只触发一次落羽生花。',
  'Bring Vivian back to refill feathers with EX Special and Plunge. Each EX Special can trigger Featherbloom only once.',
]
const aria: Cue = [
  '敌人已有异常时，让爱芮吸收应援能量，长按普攻蓄到三段再砸下。失衡时优先出手。',
  'Against an enemy under Anomaly, hold Aria’s Basic near her pickups and release at charge level 3. Prioritize the Stun window.',
]
const bite: Cue = [
  '简先命中挂上啮咬，再用普攻打出强击。敌人出招时用闪避反击接续。',
  'Mark the target with a hit from Jane, then use Basics to trigger Assault. Dodge Counter when attacked.',
]
const kindle: Cue = [
  '柏妮思在燃油特调下长按普攻挂灼伤，切人命中触发余烬。',
  'While Burnice is in Nitro-Fuel Cocktail, hold Basic to mark the enemy. Switch and hit it to trigger Afterburn.',
]

const sequences: Readonly<Partial<Record<string, Sequence>>> = {
  'sha256:60391329fa4ab3244844e5a0f041a5f54afd9824d65e1236a1df0fc2594f4e5c': {
    primary: 'agent-burnice',
    order: 'agent-remielle|agent-burnice|agent-vivian',
    opening: [
      '蕾米埃尔·丹用强化特殊技命中，给目标留下两个流明积蓄点。',
      'Land Remielle Dan’s EX Special to leave two Lumiflux points on the target.',
    ],
    handoff: feathers,
    burst: [
      '柏妮思用强化特殊技命中消耗护羽，能量够时再按一次接双份喷火。',
      'Land Burnice’s EX Special to spend a Guard Feather. Press EX Special again if she has enough Energy for the double spray.',
    ],
    loop: [
      '趁柏妮思的灼伤还在，让队友命中触发余烬。蕾米埃尔·丹可用普攻第四段补流明积蓄点。',
      'While Burnice’s mark is active, hit the enemy with allies to trigger Afterburn. Remielle Dan can refresh buildup points with Basic 4.',
    ],
  },
  'sha256:b25dbfec750fc60347900a0f9bcbe0c8c4efc34755aec21c754cbd11a77a0a0d': {
    primary: 'agent-seed',
    order: 'agent-cissia|agent-rina|agent-seed',
    opening: [
      '希希芙用强化特殊技补毒素，给「席德」开强袭。',
      'Use Cissia’s EX Special to refill Venom and grant Seed her buff.',
    ],
    handoff: [
      '丽娜普攻派出人偶，趁两只还没回来切「席德」用强化特殊技。',
      'Send out Rina’s dolls with Basic. Switch to Seed and use EX Special while the dolls are out.',
    ],
    burst: [
      '「席德」攒到120点钢能，长按普攻打「重戮」，再按普攻接两段「崩坠」。',
      'At 120 Steel Charge, hold Seed’s Basic for the heavy punch and press Basic again for the two slams.',
    ],
    loop: [
      '两只人偶都回到丽娜身边再补穿透。希希芙和「席德」轮流放强化特殊技续增益。',
      'Redeploy both dolls when they return. Alternate Cissia’s and Seed’s EX Specials to renew their buffs.',
    ],
  },
  'sha256:8a3527786f953966c34b0792aba412bd80cc9f0edc6f5f2f63f14de42269ade2': {
    primary: 'agent-aria',
    order: 'agent-velina|agent-aria|agent-phoenix',
    opening: wind,
    handoff: [
      '切菲欧妮打到普攻第四段。敌人出现异常后，切爱芮用强化特殊技命中补应援能量。',
      'Use Phoenix’s full Basic string. Once an Anomaly is active, land Aria’s EX Special to generate pickups.',
    ],
    burst: aria,
    loop: tint,
  },
  'sha256:4a984c16b7620781944098b8678c51db80c767ae163e7ea276d07fd456c6e421': {
    primary: 'agent-norma',
    order: 'agent-norma|agent-zhao|agent-roxy',
    opening: [
      '诺姆有能量就用「嗯呢弹幕」架炮台，先积累失衡。',
      'Use Norma’s EX Special when ready to set up turrets and build Daze.',
    ],
    handoff: [
      '照在战斗中满霜寒值换入，发动登场技开涌泉。洛克茜接招架支援后再按支援键追击。',
      'Switch Zhao in during combat at full gauge to open Ether Veil. After Roxy’s Defensive Assist, tap Assist again to follow up.',
    ],
    burst: [
      '敌人失衡后切回诺姆，用「嗯呢弹幕」打高爆弹。有连携提示时可选诺姆。',
      'Return to Norma during Stun and fire the high-explosive barrage. Select her for a Chain Attack if prompted.',
    ],
    loop: [
      '洛克茜有能量时长按强化特殊技自旋。诺姆预热膛温到80%后，用帽子把戏把快支转为连携。',
      'Hold Roxy’s EX Special to spin when Energy allows. At 80% heat, use Norma’s Hat Trick to convert Quick Assist into a Chain.',
    ],
  },
  'sha256:4c42a13ff333614034262f14e6f5327474f431210b681ac7235ec3f8ecce5b4d': {
    primary: 'agent-phoenix',
    order: 'agent-velina|agent-grace|agent-phoenix',
    opening: wind,
    handoff: [
      '格莉丝用普攻的物理命中攒满8层电能，接特殊技投手雷打感电。',
      'Land physical hits with Grace’s Basics for 8 Zap stacks, then use Special to throw grenades and build Shock.',
    ],
    burst: scorch,
    loop: tint,
  },
  'sha256:240a84a9e36d4980ab4f6b7a12e5e6e686e66950e81aa6fd514c513a8d99c00c': {
    primary: 'agent-norma',
    order: 'agent-norma|agent-lighter|agent-orphie-magus',
    opening: [
      '诺姆用「嗯呢弹幕」架炮台，莱特留意士气。',
      'Set up Norma’s turrets with EX Special and watch Lighter’s Morale.',
    ],
    handoff: [
      '莱特士气到80时用升拳接普攻第四、五段。奥菲丝攒够100点蓄炎，长按特殊技让激光命中。',
      'At 80 Morale, follow Lighter’s EX uppercut with Basics 4 and 5. At 100 Bottled Heat, hold Orphie’s Special and land the laser.',
    ],
    burst: [
      '趁准星聚焦生效，失衡时让诺姆回场打「嗯呢弹幕」。有连携机会时选诺姆。',
      'With Orphie’s ATK buff active, bring Norma back for her EX barrage during Stun. Choose Norma if a Chain opens.',
    ],
    loop: [
      '让奥菲丝留在后台回蓄炎。诺姆预热膛温够80%后，再用帽子把戏开下一轮连携。',
      'Let Orphie recover heat off field. Once Norma reaches 80% heat, use Hat Trick to open another Chain.',
    ],
  },
  'sha256:44543a925950e2f3e97103e00caa17242d1df7fc6d58aa63863df1b0858429fe': {
    primary: 'agent-piper',
    order: 'agent-piper|agent-phoenix|agent-velina',
    opening: piper,
    handoff: [
      '菲欧妮用普攻第三、四段铺火异常，维琳娜攒能量后接「扬清」打风异常。',
      'Use Phoenix’s third and fourth Basics to build Fire Anomaly. Switch to Velina for her first EX Special when ready.',
    ],
    burst: [
      '切回派派，长按特殊技旋转积累动力。打出强击后松手下砸，有连携机会时选派派。',
      'Return to Piper and hold Special to spin and stack Power. Release for the slam after Assault. Pick Piper when a Chain opens.',
    ],
    loop: tint,
  },
  'sha256:159998ec465558692295425106651a9cee935a8393477ea2be0b2c4d86eeb2e3': {
    primary: 'agent-phoenix',
    order: 'agent-anby|agent-phoenix|agent-velina',
    opening: [
      '安比普攻第三段后接强化特殊技打失衡，能量不足就长按普攻接落雷。',
      'Use Anby’s EX Special after Basic 3 for Daze. Hold Basic for Thunderbolt if Energy is low.',
    ],
    handoff: [
      '切维琳娜用普攻积蓄风异常。快要失衡时保留菲欧妮的能量。',
      'Use Velina’s Basics for Wind Anomaly and save Phoenix’s Energy as the Daze gauge fills.',
    ],
    burst: plunge,
    loop: fire,
  },
  'sha256:4b096e3bc3ea16666e04f6491f4fc7287d1bc5ee921a9ba8fe6240d72a6972d2': {
    primary: 'agent-phoenix',
    order: 'agent-velina|agent-burnice|agent-phoenix',
    opening: wind,
    handoff: kindle,
    burst: scorch,
    loop: [
      '柏妮思快耗完燃点就回场用强化特殊技补充，再交给维琳娜触发乱流。',
      'Bring Burnice back for an EX Special before Heat runs out, then switch to Velina for Vortex.',
    ],
  },
  'sha256:cca6662195d47009475d1bb25a1f9a50ff7e60f49519fbd5636b98ae58d46a2c': {
    primary: 'agent-phoenix',
    order: 'agent-velina|agent-miyabi|agent-phoenix',
    opening: wind,
    handoff: [
      '星见雅先用烈霜攻击挂冰焰。落霜有6点时长按普攻打满三段蓄力。',
      'Have Miyabi apply Icefire with Frost damage. At 6 Fallen Frost, hold Basic for a full three-level charge.',
    ],
    burst: plunge,
    loop: tint,
  },
  'sha256:0943ca7092cfe86ae61518802df2cc5f03816f2d31cee7fffbfb75802ac30840': {
    primary: 'agent-phoenix',
    order: 'agent-velina|agent-alice|agent-phoenix',
    opening: wind,
    handoff: [
      '爱丽丝攒够3格剑仪，长按普攻蓄满三段再松手。物理异常生效后切菲欧妮。',
      'Build three bars of Blade Etiquette with Alice. Hold Basic for the full charge, then switch to Phoenix once Physical Anomaly is active.',
    ],
    burst: scorch,
    loop: tint,
  },
  'sha256:adc25dc06922e5f45d709f52000ce6ee2cf5964a7f84743c40485be30b33b85b': {
    primary: 'agent-phoenix',
    order: 'agent-pulchra|agent-phoenix|agent-velina',
    opening: chase,
    handoff: [
      '让维琳娜的强化特殊技重击命中，启动波可娜的后台追击。',
      'Land the heavy hit of Velina’s EX Special to trigger Pulchra’s off-field attack.',
    ],
    burst: plunge,
    loop: [
      '追击收尾后，波可娜可接回避支援，再按普攻回到猎步。',
      'After the final follow-up, take an Evasive Assist with Pulchra and tap Basic to restart Hunter’s Gait.',
    ],
  },
  'sha256:e7e8f4fd565cab9d4d2f3249ea0c587730ae0863f34125b61c24014f82738536': {
    primary: 'agent-phoenix',
    order: 'agent-velina|agent-jane|agent-phoenix',
    opening: wind,
    handoff: bite,
    burst: scorch,
    loop: tint,
  },
  'sha256:667a5d07ab1ce00bc7d0ab92b859e3a6824575e779093450110523ef947c123e': {
    primary: 'agent-piper',
    order: 'agent-piper|agent-vivian|agent-remielle',
    opening: piper,
    handoff: feathers,
    burst: [
      '蕾米埃尔·丹用强化特殊技留下流明积蓄点。切回派派长按特殊技转到强击，有连携机会时选派派。',
      'Land Remielle Dan’s EX Special to leave Lumiflux points. Return to Piper and hold Special for Assault. If a Chain Attack opens, select Piper.',
    ],
    loop: refill,
  },
  'sha256:0c1aa0d3888a2d2f1b24f0b9c20fb517937916d98b2b9a962e44bd5867b883e5': {
    primary: 'agent-aria',
    order: 'agent-velina|agent-vivian|agent-aria',
    opening: wind,
    handoff: feathers,
    burst: aria,
    loop: [
      '爱芮的强化特殊技命中能补应援能量。薇薇安有护羽时，这一击还能触发落羽生花。',
      'Land Aria’s EX Special to generate pickups. The hit also triggers Featherbloom if Vivian has a Guard Feather.',
    ],
  },
  'sha256:b7ee2ea81a3a7a43c5933a8f87be7d80e0144849587aa885f6498e805dfe7011': {
    primary: 'agent-grace',
    order: 'agent-velina|agent-vivian|agent-grace',
    opening: wind,
    handoff: feathers,
    burst: [
      '格莉丝用普攻物理命中攒满8层电能，再用强化特殊技投手雷。有连携机会时选格莉丝。',
      'Build 8 Zap stacks with physical hits from Grace’s Basics, then throw her EX grenades. Select Grace if a Chain opens.',
    ],
    loop: bloom,
  },
  'sha256:2b7773a29dfc34a1274ba8e2a2b76c7f758739a3faa5e531457390023ebbe02f': {
    primary: 'agent-vivian',
    order: 'agent-velina|agent-vivian|agent-promeia',
    opening: wind,
    handoff: feathers,
    burst: [
      '普罗米娅用强化特殊技命中消耗护羽，继续积蓄冰异常。连携亮起时可让薇薇安接手。',
      'Land Promeia’s EX Special to spend a Guard Feather and build Ice Anomaly. Pick Vivian if a Chain opens.',
    ],
    loop: refill,
  },
  'sha256:5b5217ea67bd21857984046211afb36e6cbbddad1131042eddc073de29f16133': {
    primary: 'agent-vivian',
    order: 'agent-trigger|agent-vivian|agent-velina',
    opening: [
      '「扳机」长按普攻进入狙击姿态，射击积攒绝意。',
      'Hold Trigger’s Basic to enter Sniper Stance and fire to build Purge.',
    ],
    handoff: feathers,
    burst: [
      '维琳娜用「扬清」触发落羽生花。能量够时再接「三重绝息」，有连携机会时选薇薇安。',
      'Trigger Featherbloom with Velina’s first EX Special. Follow with her second EX if Energy allows and choose Vivian for an available Chain.',
    ],
    loop: [
      '「扳机」绝意见底就回场补狙击。薇薇安切回时先看护羽，快用完再补。',
      'Return to Trigger for more shots as Purge runs low. Check Vivian’s Guard Feathers before refreshing them.',
    ],
  },
  'sha256:8e4b74d9c9f85cff2096829c6b85191aa5741c0a3df7cb0819ad62182aaab704': {
    primary: 'agent-vivian',
    order: 'agent-velina|agent-nicole|agent-vivian',
    opening: wind,
    handoff: [
      '薇薇安先用强化特殊技接「悬落」备好护羽，再切妮可。',
      'Use Vivian’s EX Special and Plunge for Guard Feathers, then switch to Nicole.',
    ],
    burst: [
      '妮可用强化特殊技打出能量场，趁减防切回薇薇安。有连携提示时选薇薇安。',
      'Drop Nicole’s EX Energy Field and return to Vivian while DEF is down. Choose Vivian if a Chain opens.',
    ],
    loop: bloom,
  },
  'sha256:2177f6505b48200856dcbff980ab79290aa590b7ad0986a6bd24ed31dd08ae86': {
    primary: 'agent-vivian',
    order: 'agent-velina|agent-vivian|agent-burnice',
    opening: wind,
    handoff: feathers,
    burst: [
      '柏妮思在燃油特调下用强化特殊技命中，给目标挂灼伤并触发落羽生花。',
      'During Nitro-Fuel Cocktail, land Burnice’s EX Special to mark the enemy and trigger Featherbloom.',
    ],
    loop: [
      '切薇薇安命中灼伤目标触发余烬。看护羽和燃点余量，缺哪项就先补哪项。',
      'Hit the marked enemy with Vivian to trigger Afterburn. Refresh Guard Feathers or Heat as each runs low.',
    ],
  },
  'sha256:673c3ce2d1dc56cfcddc6393f7b2f36d258a4e4e3bf73d71160b4c09858fd790': {
    primary: 'agent-vivian',
    order: 'agent-velina|agent-vivian|agent-yanagi',
    opening: wind,
    handoff: feathers,
    burst: [
      '目标有异常时，柳长按强化特殊技，让下落攻击命中打极性紊乱，同时消耗一枚护羽。',
      'Against a target under Anomaly, hold Yanagi’s EX Special and land the plunge for Polarity Disorder and a Guard Feather proc.',
    ],
    loop: refill,
  },
  'sha256:3086eac59cabb6c2e74c790dc2cd35fd32b0ca8a82bd515926ffbe0f0fe69295': {
    primary: 'agent-vivian',
    order: 'agent-piper|agent-velina|agent-vivian',
    opening: piper,
    handoff: [
      '切维琳娜打风异常，再让薇薇安用强化特殊技接「悬落」补护羽。',
      'Build Wind Anomaly with Velina, then use Vivian’s EX Special and Plunge to prepare Guard Feathers.',
    ],
    burst: [
      '派派长按特殊技转入强化旋转，命中触发落羽生花。连携亮起时选薇薇安。',
      'Hold Piper’s Special through the EX spin to trigger Featherbloom on hit. Pick Vivian when a Chain opens.',
    ],
    loop: refill,
  },
  'sha256:2c4bb0a0795a5f31da0feb21618d9ee35e497caf0a4b84418fcb20fbf6a0c467': {
    primary: 'agent-vivian',
    order: 'agent-velina|agent-vivian|agent-jane',
    opening: wind,
    handoff: feathers,
    burst: bite,
    loop: bloom,
  },
  'sha256:4d032b908d2509707f648419b445c3a0ffbc1c58a89df943cfa9ce8d1888eb12': {
    primary: 'agent-vivian',
    order: 'agent-pulchra|agent-vivian|agent-velina',
    opening: chase,
    handoff: [
      '薇薇安用强化特殊技命中，浮游时按普攻打「悬落」补护羽。',
      'Land Vivian’s EX Special, then tap Basic in the air to Plunge and restore Guard Feathers.',
    ],
    burst: [
      '维琳娜用强化特殊技命中消耗护羽。波可娜仍在猎步时，重击还能触发后台追击。',
      'Spend a Guard Feather with Velina’s EX Special. Its heavy hit can also trigger Pulchra’s Aftershock while Hunter’s Gait is active.',
    ],
    loop: refill,
  },
}

export function teamMechanicHandoff(
  playId: string,
  primary: string,
  order: readonly string[],
  english: boolean,
): TeamStructuredRhythm | undefined {
  const row = sequences[playId]
  if (!row || row.primary !== primary || row.order !== order.join('|')) return
  const language = english ? 1 : 0
  return {
    opening: row.opening[language],
    handoff: row.handoff[language],
    burst: row.burst[language],
    loop: row.loop[language],
  }
}
