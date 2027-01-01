// Community investment advice is kept separate from combat and BOX inputs.
import { investmentRoutes34 } from './investmentRoutes'
type Review = {
  key?: readonly number[]
  optional?: readonly number[]
  effects?: Readonly<Record<number, string>>
  investment?: readonly { condition: string; steps: readonly string[]; sourceUrl: string }[]
}

const reviews: Readonly<Partial<Record<string, Review>>> = {
  'agent-sunbringer': {
    key: [1, 2],
    optional: [4, 6],
    effects: {
      1: '入场获得120点愿火，可直接聚锋。残痕积蓄效率提高10%，招式无视15%火抗。',
      2: '其他锐化招式也按伤害的30%积攒烬痕。全队毁伤和挽昼的烬痕积攒量额外提高35%，聚锋多回200点喧响，上限提高1000点。',
      4: '进场获得1000点喧响，首次聚锋后强化下一次指定招式的烬痕积攒。',
      6: '「此愿，重塑万象」触发烬灭后，追加不耗旗令的强化特殊技，再结算一次烬灭。',
    },
    investment: [
      {
        condition: '缺少强力替代音擎，先补专武',
        steps: ['0+0', '0+1', '1+1', '2+1'],
        sourceUrl: 'https://www.miyoushe.com/zzz/article/79944400',
      },
      {
        condition: '已有猩红渴望或高阶血髓秘匣，且预算能到二影',
        steps: ['0+0', '1+0', '2+0', '2+1'],
        sourceUrl: 'https://www.miyoushe.com/planet/article/79908448',
      },
    ],
  },
  'agent-kafka': {
    key: [1, 2],
    optional: [4, 6],
    investment: [
      {
        condition: '先配蛛蜕遗歌。想提高全队紊乱伤害可补一影，再考虑二影提升自身输出',
        steps: ['0+0', '0+1', '1+1', '2+1'],
        sourceUrl: 'https://www.icy-veins.com/zenless-zone-zero/kafka-guide-best-builds',
      },
    ],
    effects: {
      1: '全队紊乱伤害提高25%。掣电无视15%全属性伤害抗性，终结技回复10点能量。',
      2: '狩猎序曲期间异常精通提高35点、伤害提高25%，退出后再维持20秒。',
      4: '全队连携技重击命中同时处于异常和失衡的敌人时，触发一次按原紊乱伤害60%结算的掣电。每名敌人每次失衡限一次。',
      6: '狩猎序曲期间最多连用6次强化特殊技。终结技后6次强化特殊技能耗减半，宣叙的异常积蓄效率额外提高45%。宣叙和它触发的掣电无视30%防御力。',
    },
  },
  'agent-robin': {
    effects: {
      1: '入场获得2层协律庇佑，可提供特殊护盾。每次消耗重音节拍，全队无视20%防御力，持续80秒，可刷新。',
      2: '发动追加攻击后，全队无视15%全属性伤害抗性，持续20秒，可刷新。',
    },
    key: [1],
    investment: [
      {
        condition: '主要辅助锋御队，缺少高收益替代音擎',
        steps: ['0+0', '0+1', '1+1'],
        sourceUrl: 'https://m.ali213.net/news/gl2612/1831475.html',
      },
      {
        condition: '已有凯撒专武，队伍可以利用它的失衡增益',
        steps: ['0+0', '1+0', '1+1'],
        sourceUrl: 'https://m.ali213.net/news/gl2612/1831475.html',
      },
    ],
  },
  'agent-severian': {
    effects: {
      1: '登场技可替换为连携技，每60秒一次。连携提高流息收益，苍风影猎可叠凭风。',
      2: '进场回复150点流息，极限闪避或苍风影猎后提高穿透率。',
    },
  },
  'agent-phoenix': {
    effects: {
      1: '进场获得升变，加快开局并提高灼蚀异常暴伤。',
      2: '延长灼烧，适合维琳娜把灼烧转成乱流的队伍。',
    },
    investment: [
      {
        condition: '缺少能补异常掌控的音擎，常与蕾米埃尔、维琳娜组队',
        steps: ['0+0', '0+1', '1+1', '2+1'],
        sourceUrl: 'https://www.miyoushe.com/zzz/article/79112798',
      },
      {
        condition: '已有爱芮专武「壳中之灵」可用',
        steps: ['0+0', '1+0', '1+1'],
        sourceUrl: 'https://www.miyoushe.com/zzz/article/79112798',
      },
    ],
  },
  'agent-cissia': {
    effects: {
      1: '开场获得6点毒素，强化核心技的电伤无视防御，并为全队增加电抗无视。',
      2: '连携或终结命中失衡敌人时补毒素，支持集中打蛇吻的主输出玩法。',
    },
    investment: [
      {
        condition: '希希芙担任主输出，优先补足自身回能与伤害',
        steps: ['0+0', '0+1', '1+1', '2+1'],
        sourceUrl: 'https://ol.3dmgame.com/gl/337936_6.html',
      },
      {
        condition: '主要辅助席德，优先给队友补电伤收益',
        steps: ['0+0', '1+0', '1+1', '2+1'],
        sourceUrl: 'https://ol.3dmgame.com/gl/337936_6.html',
      },
    ],
  },
  'agent-remielle': {
    key: [1, 2],
    effects: {
      1: '开场获得三个特殊虚曜，耀变无视目标50%全属性伤害抗性。',
      2: '提高异化系数，队内异常角色对幻色目标造成异常伤害时可无视部分防御。',
      6: '垂虹与惊鸿触发两次耀变，第四段普攻命中后补特殊虚曜。',
    },
  },
  'agent-sigrid': {
    effects: {
      1: '敛枪式第三段返还一次敛枪机会，机会溢出时为下一次敛枪追加冰伤。',
      2: '延长巡空枪势，出枪式和敛枪式获得穿透率。',
      6: '敛枪式追加冰伤，解除失衡期破阵的触发次数限制。',
    },
    investment: [
      {
        condition: '缺少高收益替代音擎，先补伤害',
        steps: ['0+0', '0+1', '1+1'],
        sourceUrl: 'https://www.kocpc.com.tw/archives/667031',
      },
      {
        condition: '更需要敛枪式循环容错，先补影画',
        steps: ['0+0', '1+0', '1+1'],
        sourceUrl: 'https://www.kocpc.com.tw/archives/667031',
      },
    ],
  },
  'agent-zhu-yuan': {
    effects: { 1: '连携或终结获得快速装填，打光强化霰弹后立即补弹。' },
  },
  'agent-nicole': {
    effects: { 6: '能量场命中叠加对该敌人的暴击率，最多提升15%。' },
  },
  'agent-rina': {
    effects: { 1: '延长人偶留场时间，方便覆盖主输出的爆发。' },
  },
  'agent-roxy': {
    effects: { 1: '强化特殊技「敬请安息」命中后降低目标全属性伤害抗性。' },
  },
  'agent-claret': {
    effects: { 1: '锐暴加快残痕积蓄，并提升克拉蕾触发的毁伤。' },
  },
  'agent-norma': {
    effects: { 1: '延长炮塔导弹舱时间，破甲或高爆弹头命中可降低目标全抗。' },
  },
  'agent-pyrois': {
    effects: {
      1: '进场获得1000点喧响，更早打出第一轮终结技。',
      2: '提高喧响上限，并在发动「凯旋坦途」后回复喧响。',
    },
  },
  'agent-velina': {
    effects: { 1: '广域气旋提高失衡，维琳娜的乱流和全队的风化分别获得抗性无视。' },
  },
  'agent-promeia': {
    effects: { 1: '终结技可补一层霜刑，全队对有罪推定目标的异放获得无视防御。' },
  },
  'agent-sunna': {
    effects: { 1: '进场补能量，「猫的凝视」命中会叠加降低目标防御。' },
  },
  'agent-ye-shunguang': {
    effects: {
      1: '入场获得6点青溟剑势，合道期间提升伤害并无视部分防御。',
      2: '提高载物和观止上限，为明心境·飞光和斩妄开天增加无视防御。',
    },
  },
  'agent-dialyn': {
    effects: {
      1: '更快积累好评，好评如潮期间无视敌人部分全属性伤害抗性。',
      2: '强化恶意投诉的增伤，并提高被投诉目标失衡后的易伤倍率。',
    },
  },
  'agent-yuzuha': {
    effects: {
      2: '强化特殊技和终结技可给全队补异常积蓄及增伤，重击还能在非失衡期触发连携。',
      6: '支援突击可蓄力追加炮弹，命中时提高全队紊乱倍率。',
    },
  },
  'agent-ju-fufu': {
    effects: { 2: '提高虎啸的暴伤增益，队友释放终结技时为橘福福回复威势。' },
  },
  'agent-yixuan': {
    effects: {
      2: '青溟云影可延长一次失衡，符法千重后可用聚墨追加强化特殊技。',
      6: '青溟云影获得调息，可无视术法值再发动一次符法千重。',
    },
  },
  'agent-vivian': {
    effects: {
      1: '消耗护羽可回飞羽，提高预言目标受到的属性异常与紊乱伤害。',
      2: '提高以太积蓄，强化异放的精通收益及抗性无视。',
      6: '下落可消耗全部护羽，命中后按消耗层数触发强化异放。',
    },
  },
  'agent-evelyn': {
    effects: {
      1: '进场获得1500点喧响，攻击禁锢目标时无视部分防御。',
      6: '连携或终结后，指定招式可在20秒内追击，追击计作连携技伤害。',
    },
  },
  'agent-astra': {
    effects: {
      1: '攻击命中可叠加降低目标全抗，入场补喧响，终结还能保护全队。',
      6: '强化咏叹华彩的震音与音簇，精准支援还可追加随想曲攻击。',
    },
  },
  'agent-miyabi': {
    effects: {
      2: '入场拿满6点落霜，第五段普攻末击可补落霜。',
      6: '霜月蓄力时可连续拔刀，拔刀斩击保留蓄力进度。',
    },
  },
  'agent-yanagi': {
    effects: {
      1: '队友施加异常可叠洞悉，持有洞悉时提升异常精通。',
      2: '强化特殊技可额外耗能续刺，两次内的追加突刺提高极性紊乱倍率。',
    },
  },
}

export function getReviewedCinemaGuidance(agentId: string) {
  const existing = reviews[agentId]
  if (existing?.investment) return existing
  const investment = investmentRoutes34(agentId)
  return investment ? { ...existing, investment } : existing
}
