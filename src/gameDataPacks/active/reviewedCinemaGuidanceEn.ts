import { investmentConditionsEn34 } from './investmentRoutes'
export type CinemaReviewEn = {
  effects?: Readonly<Record<number, string>>
  conditions?: Readonly<Record<string, string>>
}

const reviewsEn: Readonly<Partial<Record<string, CinemaReviewEn>>> = {
  'agent-sunbringer': {
    effects: {
      1: 'Start with 120 Wishfire for Gathering Blades. Buildup increases by 10% and attacks ignore 15% Fire RES.',
      2: 'Other Sharp hits build Ember Marks at 30% of damage. Maim and Sunbringer gain 35% more buildup. Gathering Blades grants 200 extra Decibels and the cap increases by 1,000.',
      4: 'Gain 1,000 Decibels on entry; the first Gathering Blades enhances Ember Mark buildup on the next designated move.',
      6: 'When this Ultimate triggers Ember Detonation, follows up with a Flag-free EX Special Attack that settles Ember Detonation again.',
    },
    conditions: {
      '缺少强力替代音擎，先补专武': 'Lack strong alternative W-Engines; prioritize signature first',
      '已有猩红渴望或高阶血髓秘匣，且预算能到二影':
        'With Crimson Thirst or a high-refinement Bloodmarrow Coffer and enough pulls for M2',
    },
  },
  'agent-kafka': {
    conditions: {
      '先配蛛蜕遗歌。想提高全队紊乱伤害可补一影，再考虑二影提升自身输出':
        'Equip Requiem Araneae first. Consider M1 for squad Disorder DMG, then M2 for Kafka’s own damage.',
    },
    effects: {
      1: 'Squad Disorder DMG increases by 25%. Kafka’s additional Disorder hit ignores 15% All-Attribute RES. Her Ultimate restores 10 Energy.',
      2: 'Gain 35 Anomaly Proficiency and 25% DMG during her enhanced state and for 20s after it ends.',
      4: 'When a Chain Attack lands a heavy hit on a Stunned enemy affected by an Anomaly, Kafka deals 60% of the original Disorder DMG. Once per enemy per Stun.',
      6: 'Chain up to six EX Special Attacks. After the Ultimate, the next six cost half as much Energy and Recitative gains 45% Anomaly Buildup Rate. Recitative and the extra Disorder hit it triggers ignore 30% DEF.',
    },
  },
  'agent-robin': {
    effects: {
      1: 'Start with two charges for special shields. Spending an Accent Beat lets the squad ignore 20% DEF for 80s. Each trigger refreshes the duration.',
      2: 'Aftershocks let the squad ignore 15% All-Attribute RES for 20s. Each trigger refreshes the duration.',
    },
    conditions: {
      '主要辅助锋御队，缺少高收益替代音擎':
        'Mainly supports Armorer teams without high-value alternative W-Engines',
      '已有凯撒专武，队伍可以利用它的失衡增益':
        'Already own Caesar’s signature and the squad can use its Daze bonus',
    },
  },
  'agent-severian': {
    effects: {
      1: 'Replaces Entry Skill with a Chain Attack once every 60s. Chain Attacks boost Flow gain, and Azure Wind’s Shadowhunt stacks Gale.',
      2: 'Restores 150 Flow on entry and increases PEN Ratio after a Perfect Dodge or Azure Wind’s Shadowhunt.',
    },
  },
  'agent-phoenix': {
    effects: {
      1: 'Gain Ascension on entry for a faster opener and higher Sear Anomaly CRIT DMG.',
      2: 'Extends Burn duration, fitting teams where Velina converts Burn into Vortex.',
    },
    conditions: {
      '缺少能补异常掌控的音擎，常与蕾米埃尔、维琳娜组队':
        'Lack an Anomaly Mastery W-Engine and often pair with Remielle and Velina',
      '已有爱芮专武「壳中之灵」可用': 'Already have Aria’s signature W-Engine available',
    },
  },
  'agent-cissia': {
    effects: {
      1: 'Gain 6 Venom on entry, add DEF ignore to Core Electric DMG, and grant teamwide Electric RES ignore.',
      2: 'Restores Venom when Chain Attacks or Ultimates hit Stunned enemies, supporting on-field Serpent Bite DPS play.',
    },
    conditions: {
      '希希芙担任主输出，优先补足自身回能与伤害':
        'Cissia as main DPS; prioritize her own Energy Regen and damage',
      '主要辅助席德，优先给队友补电伤收益':
        'Mainly supporting Seed; prioritize team Electric DMG value first',
    },
  },
  'agent-remielle': {
    effects: {
      1: 'Start with 3 Special Lumina; Lumiflare ignores 50% of the target’s All-Attribute DMG RES.',
      2: 'Increases Aberration multiplier and lets Anomaly teammates ignore part of DEF against Chromatic targets.',
      6: 'Triggers Lumiflare twice on key attacks and restores Special Lumina on the 4th Basic Attack hit.',
    },
  },
  'agent-sigrid': {
    effects: {
      1: 'The 3rd hit of Retract refunds one Retract charge; overflow adds bonus Ice DMG to the next Retract.',
      2: 'Extends Skyward Spear duration and grants PEN Ratio to Thrust and Retract.',
      6: 'Adds bonus Ice DMG to Retract and removes the trigger cap on Stun-window Breaks.',
    },
    conditions: {
      '缺少高收益替代音擎，先补伤害': 'Lack high-value alternative W-Engines; secure damage first',
      '更需要敛枪式循环容错，先补影画':
        'Value smoother Retract rotation forgiveness; prioritize Mindscape first',
    },
  },
  'agent-zhu-yuan': {
    effects: {
      1: 'Chain Attacks and Ultimates grant Quick Reload, refilling Enhanced Shotshells as soon as they empty.',
    },
  },
  'agent-nicole': {
    effects: {
      6: 'Energy Field hits stack CRIT Rate against the target, up to 15%.',
    },
  },
  'agent-rina': {
    effects: {
      1: 'Extends doll field duration, making it easier to cover the main DPS burst window.',
    },
  },
  'agent-roxy': {
    effects: {
      1: 'Hitting with EX Special Attack: Kindly Rest in Peace lowers the target’s All-Attribute DMG RES.',
    },
  },
  'agent-claret': {
    effects: {
      1: 'Sharp CRITs speed up Scar buildup and boost Claret’s Ruin triggers.',
    },
  },
  'agent-norma': {
    effects: {
      1: 'Extends turret missile-pod uptime; armor-piercing or high-explosive hits reduce target All-RES.',
    },
  },
  'agent-pyrois': {
    effects: {
      1: 'Gain 1,000 Decibels on entry to launch the first Ultimate earlier.',
      2: 'Raises max Decibels and restores Decibels after activating Triumphal Way.',
    },
  },
  'agent-velina': {
    effects: {
      1: 'Wide Vortex deals extra Daze, and both Velina’s Vortex and the squad’s Windswept gain RES ignore.',
    },
  },
  'agent-promeia': {
    effects: {
      1: 'Ultimate adds a Frost Verdict stack, and the squad’s Abloom against Marked targets ignores DEF.',
    },
  },
  'agent-sunna': {
    effects: {
      1: 'Restores Energy on entry, and Cat’s Gaze hits stack a DEF reduction on the target.',
    },
  },
  'agent-ye-shunguang': {
    effects: {
      1: 'Gain 6 Sword Stance stacks on entry, boosting DMG and ignoring part of DEF during Unity.',
      2: 'Raises resource caps and adds DEF ignore to Enlightened Mind enhanced attacks and Ultimate.',
    },
  },
  'agent-dialyn': {
    effects: {
      1: 'Builds Positive Reviews faster and ignores part of enemy All-Attribute RES during Rave Reviews.',
      2: 'Strengthens Malicious Complaint’s DMG bonus and raises the target’s Stun DMG Multiplier.',
    },
  },
  'agent-yuzuha': {
    effects: {
      2: 'EX Special Attack and Ultimate add teamwide Anomaly buildup and DMG, and Heavy Attacks can trigger Chain Attacks outside Stun.',
      6: 'Assist Follow-Up can charge extra shells that increase the squad’s Disorder multiplier on hit.',
    },
  },
  'agent-ju-fufu': {
    effects: {
      2: 'Raises Tiger’s Roar CRIT DMG buff and restores Might whenever teammates cast Ultimates.',
    },
  },
  'agent-yixuan': {
    effects: {
      2: 'Extends Stun once and lets Inkfollow chain an extra EX Special Attack after Talisman Array.',
      6: 'Grants a cooldown charge that casts Talisman Array again without spending Technique Points.',
    },
  },
  'agent-vivian': {
    effects: {
      1: 'Spending Guard Feathers refunds Flight Feathers and boosts Attribute Anomaly and Disorder DMG on Prophesied targets.',
      2: 'Increases Ether buildup and strengthens Abloom’s Anomaly Proficiency scaling and RES ignore.',
      6: 'Plunge consumes all Guard Feathers to trigger an enhanced Abloom scaling with stacks spent.',
    },
  },
  'agent-evelyn': {
    effects: {
      1: 'Gain 1,500 Decibels on entry and ignore part of DEF when attacking bound targets.',
      6: 'Designated moves can trigger follow-up hits for 20s after a Chain Attack or Ultimate, counting as Chain Attack DMG.',
    },
  },
  'agent-astra': {
    effects: {
      1: 'Hits stack All-RES reduction on enemies, restore Decibels on entry, and her Ultimate shields the squad.',
      6: 'Enhances Idyllic Cadenza’s Tremolo and Tone Clusters, adding Capriccio follow-ups on Precise Assists.',
    },
  },
  'agent-miyabi': {
    effects: {
      2: 'Start with 6 Fallen Frost stacks, and the final hit of her 5th Basic Attack restores Fallen Frost.',
      6: 'Unleashes consecutive draws while charging Shimotsuki without losing charge progress.',
    },
  },
  'agent-yanagi': {
    effects: {
      1: 'Teammate Anomaly procs stack Clarity, raising Yanagi’s Anomaly Proficiency while active.',
      2: 'EX Special Attack can spend extra Energy for follow-up thrusts; up to two thrusts raise Polarity Disorder multiplier.',
    },
  },
}

export function getReviewedCinemaGuidanceEn(agentId: string): CinemaReviewEn | undefined {
  const existing = reviewsEn[agentId]
  const conditions = investmentConditionsEn34(agentId)
  return conditions ? { ...existing, conditions } : existing
}
