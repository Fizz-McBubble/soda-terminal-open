/** A move or observable resource for each Agent, never a timestamp or a damage coefficient.
 * Use with the selected finite play only. Recheck affected agents on kit changes. */
export const teamActionCues: Readonly<Record<string, readonly [string, string]>> = {
  'agent-alice': ['攒满剑仪再长按普攻', 'hold Basic at full Blade Etiquette'],
  'agent-anby': ['普攻三段后长按普攻接落雷', 'hold Basic after hit 3 for Thunderbolt'],
  'agent-anton': ['存够能量再开爆发模式', 'save Energy for Burst Mode'],
  'agent-aria': ['攒好应援能量再打蓄力普攻', 'save resources for a full charged Basic'],
  'agent-astra': [
    '用特殊技开歌，等快速支援亮起',
    'start singing with Special and watch for Quick Assist',
  ],
  'agent-banyue': ['普攻接派生，留好强化特殊技', 'chain Basic follow-ups and save the EX Special'],
  'agent-ben': ['看准敌人出招再用特殊技格挡反击', 'time a Special block and counter'],
  'agent-billy': ['找好射角，蹲姿持续射击', 'line up the target and hold Crouching Shot'],
  'agent-burnice': ['补足燃点，给目标挂灼伤标记', 'refill Heat and apply Scorched'],
  'agent-caesar': ['用招架接强化特殊技补盾', 'parry into an EX Special to refresh the shield'],
  'agent-cissia': [
    '普攻衔接强化特殊技，续上毒伤',
    'chain Basics into an EX Special to refresh venom',
  ],
  'agent-claret': [
    '先补锐能，开猩红铭刻后盯住残痕',
    'build Sharpness and check marks after engraving',
  ],
  'agent-corin': [
    '等目标站定，长按强化特殊技持续切割',
    'hold EX Special once the target stops moving',
  ],
  'agent-dialyn': [
    '先积累好评，把强化连携留给输出位',
    'build Positive Reviews and save the upgraded Chain for the damage dealer',
  ],
  'agent-ellen': [
    '巡游蓄力剪击补急冻充能',
    'use a charged scissor strike in Roaming to refill Flash Freeze charges',
  ],
  'agent-evelyn': [
    '先缠绕目标，攒够燎火再接连携',
    'bind the target and build up to a Chain Attack',
  ],
  'agent-grace': [
    '普攻攒电能，满层再扔手雷',
    'build Zap with Basics before throwing a grenade at full stacks',
  ],
  'agent-harumasa': [
    '瞄准引爆电壶，接冲刺斩',
    'detonate Electro Quivers with an aimed shot and dash in',
  ],
  'agent-hugo': ['等敌人失衡，尽早打出总决算', 'trigger Totalize early in Stun'],
  'agent-jane': [
    '靠闪避反击续狂热，接普攻打强击',
    'sustain Passion with Dodge Counters and build Assault with Basics',
  ],
  'agent-ju-fufu': [
    '让虎威在后台积累失衡，留意连携',
    'let Hu Wei build Daze off field and watch for a Chain',
  ],
  'agent-koleda': [
    '普攻接强化特殊技，再打炉火强化段',
    'use EX Special between Basics to spend Furnace Fire',
  ],
  'agent-lighter': ['士气充足时打完第五段连拳', 'finish the fifth-hit barrage with Morale ready'],
  'agent-lucia': [
    '先准备梦境，爆发前确认增益还在',
    'set up Dreamland and check its uptime before bursting',
  ],
  'agent-lucy': ['用强化特殊技续上加油', 'refresh Cheer On! with EX Special'],
  'agent-lycaon': ['长按普攻打冰伤，穿插强化特殊技', 'charge ice Basics and weave in EX Special'],
  'agent-manato': ['普攻衔接强化特殊技的下落段', 'follow Basics with the plunging EX Special'],
  'agent-miyabi': [
    '攒满落霜，长按普攻打出三段蓄力',
    'fill Fallen Frost and hold Basic for a level-three slash',
  ],
  'agent-nangong': [
    '快速支援进场，接强化特殊技推失衡',
    'enter on Quick Assist and build Daze with EX Special',
  ],
  'agent-nekomata': [
    '抓闪避反击或快速支援，贴身追打',
    'stay close after a Dodge Counter or Quick Assist',
  ],
  'agent-nicole': [
    '用能量场减防，立刻交给队友',
    'drop the DEF-reducing field and switch immediately',
  ],
  'agent-norma': [
    '积累失衡，留意快速支援转连携的时机',
    'build Daze and watch for a Quick Assist upgrade to a Chain',
  ],
  'agent-orphie-magus': [
    '留好能量，配合队友攻击穿插追加攻击',
    'save Energy for Aftershocks alongside ally attacks',
  ],
  'agent-pan-yinhu': [
    '强化特殊技后让输出位接快速支援',
    'pass Quick Assist to the damage dealer after EX Special',
  ],
  'agent-phoenix': [
    '用眩焰接普攻第三、四段，继续积攒燔焰',
    'follow the spinning EX Special with Basics 3 and 4 to build her gauge',
  ],
  'agent-piper': [
    '能量充足时长按强化特殊技，转到强击',
    'hold EX Special to spin into Assault when Energy allows',
  ],
  'agent-promeia': [
    '五段普攻后接强化特殊技铺寒蚀',
    'use EX Special after the fifth Basic to apply Frostbite',
  ],
  'agent-pulchra': [
    '用强化特殊技起手，切人触发追加攻击',
    'open with EX Special and switch to trigger Aftershocks',
  ],
  'agent-pyrois': [
    '交替普攻和强化特殊技积攒日珥',
    'alternate Basics and EX Specials to build up to Ultimate',
  ],
  'agent-qingyi': [
    '连打第三段普攻，电压够了再长按收招',
    'repeat Basic 3 and hold to finish once Voltage is ready',
  ],
  'agent-remielle': ['攒够能量，用强化特殊技接力', 'bank Energy and weave in an EX Special'],
  'agent-rina': ['先派出人偶，人偶回身再补一次', 'send out the dolls and redeploy them on return'],
  'agent-robin': [
    '喧响足够就开终结技，转入后台协奏',
    'use Ultimate when Decibels allow, then support off field',
  ],
  'agent-roxy': [
    '有能量时长按强化特殊技启动自旋',
    'hold EX Special to start spinning when Energy allows',
  ],
  'agent-seed': ['和队友轮换使用强化特殊技', 'alternate EX Specials with a teammate'],
  'agent-seth': [
    '攒好意气，长按普攻让前一位接盾',
    'build Resolve and hold Basic to pass the shield to the previous slot',
  ],
  'agent-severian': [
    '存好资源再接强化特殊技的风刃',
    'save resources for the EX Special wind blade',
  ],
  'agent-sigrid': [
    '普攻后接敛枪，留好强化特殊技',
    'follow Basics with a spear recall and save EX Special',
  ],
  'agent-soldier-0-anby': [
    '先攒标记，再连续用特殊技引爆',
    'build marks and detonate them with consecutive Specials',
  ],
  'agent-soldier-11': ['按节奏点普攻，打出火力镇压', 'time Basic hits for Fire Suppression'],
  'agent-soukaku': [
    '攒好涡流再展旗，把增益传给队友',
    'build Vortex and Fly the Flag to pass the buff',
  ],
  'agent-starlight-billy': [
    '用普攻攒能，再接强化特殊技的车轮连段',
    'build Energy with Basics before the EX Special wheel combo',
  ],
  'agent-sunbringer': [
    '穿插招架积攒愿火，留给强化连段',
    'weave in parries and save resources for the enhanced combo',
  ],
  'agent-sunna': [
    '检查泡泡糖，按剩余状态衔接强化特殊技',
    'check the bubblegum effect before chaining EX Specials',
  ],
  'agent-trigger': [
    '进狙击姿态补绝意，切人接后台追击',
    'snipe to refill Purge, then switch out for follow-ups',
  ],
  'agent-velina': [
    '用普攻攒能，打完扬清后有余力再接三重绝息',
    'build Energy with Basics and only chain the second Wind EX Special if Energy allows',
  ],
  'agent-vivian': [
    '用悬落把飞羽转成护羽再切人',
    'convert Flight Feathers into Guard Feathers before switching',
  ],
  'agent-yanagi': [
    '切换架势续增益，目标异常后接强化特殊技',
    'switch stances and use EX Special once Anomaly is active',
  ],
  'agent-ye-shunguang': [
    '快速支援进场，明心境内打完剑势连段',
    'enter through Quick Assist and finish the sword combo in Enlightened Mind',
  ],
  'agent-yidhari': [
    '强化特殊技后长按普攻接蓄力',
    'hold Basic after EX Special for a charged strike',
  ],
  'agent-yixuan': [
    '看好术法值，留足资源再接符法连段',
    'check Adrenaline before committing to the spell combo',
  ],
  'agent-yuzuha': [
    '爆发前用强化特殊技续狸之愿',
    'refresh the team buff with EX Special before bursting',
  ],
  'agent-zhao': [
    '在霜寒值满时发动登场技展开以太帷幕',
    'use the entry attack at full gauge to open Ether Veil',
  ],
  'agent-zhu-yuan': [
    '攒好强化霰弹，长按普攻进入压制模式',
    'stock Enhanced Shotshells and hold Basic for Suppressive Mode',
  ],
}
