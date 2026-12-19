// 3.4 editorial milestones, cross-checked with the character and signature kit.
// The links document the source direction. Branch conditions and compact stopping
// points are Soda's judgement, not a DPS comparison or a pull requirement.
const paths = {
  S1: ['0+0', '0+1', '1+1'],
  S12: ['0+0', '0+1', '1+1', '2+1'],
  S2: ['0+0', '0+1', '2+1'],
  M1: ['0+0', '1+0', '1+1'],
  M12: ['0+0', '1+0', '1+1', '2+1'],
  M2: ['0+0', '1+0', '2+0', '2+1'],
} as const
type Route = { zh: string; en: string; routes: readonly (keyof typeof paths)[]; sourceUrl: string }
const reviews: Readonly<Partial<Record<string, Route>>> = {
  'agent-severian': {
    zh: '专武补暴击与风抗无视，再用一影改善流息循环',
    en: 'Build CRIT and Wind RES ignore first, then improve resource generation.',
    routes: ['S1'],
    sourceUrl: 'https://www.miyoushe.com/hna/article/79782570',
  },
  'agent-roxy': {
    zh: '先补击破与增益，有余力再追一、二影',
    en: 'Prioritize Stun and buffs, then consider M1 and M2.',
    routes: ['S12'],
    sourceUrl: 'https://a.4399.cn/gl/54262756_308605.html',
  },
  'agent-claret': {
    zh: '缺合适音擎时先补暴击和防御',
    en: 'Prioritize CRIT if you lack a suitable W-Engine.',
    routes: ['S1'],
    sourceUrl: 'https://www.hoyolab.com/article/46712075',
  },
  'agent-norma': {
    zh: '缺击破音擎先专武，已有替代可先一影',
    en: 'Start with the signature for Stun, or M1 with a good alternative.',
    routes: ['S12', 'M12'],
    sourceUrl: 'https://www.miyoushe.com/zzz/article/76528334',
  },
  'agent-pyrois': {
    zh: '先领日冕遗蜕，影画按商店兑换进度补',
    en: 'Claim the free signature first. Get Mindscapes through the shop.',
    routes: ['S12'],
    sourceUrl: 'https://www.taptap.cn/moment/876883340051874263',
  },
  'agent-velina': {
    zh: '缺合适音擎先专武，已有替代可先一影',
    en: 'Choose the signature if you lack an alternative, otherwise M1.',
    routes: ['S12', 'M12'],
    sourceUrl: 'https://www.miyoushe.com/zzz/article/76055360',
  },
  'agent-starlight-billy': {
    zh: '优先失衡期的爆发，再补影画',
    en: 'Prioritize the Stun window, then invest in Mindscapes.',
    routes: ['S12'],
    sourceUrl: 'https://www.miyoushe.com/zzz/article/75633121',
  },
  'agent-promeia': {
    zh: '专武补异常掌控，继续投入再看二影',
    en: 'Get Anomaly Mastery from the signature. M2 is the next milestone.',
    routes: ['S2'],
    sourceUrl: 'https://www.miyoushe.com/zzz/article/75168225',
  },
  'agent-nangong': {
    zh: '以异常队为主，先补专武再考虑影画',
    en: 'For Anomaly teams, start with the signature.',
    routes: ['S12'],
    sourceUrl: 'https://www.miyoushe.com/zzz/article/74134359',
  },
  'agent-aria': {
    zh: '先补异放输出，再考虑二影',
    en: 'Build Abloom damage first, then consider M2.',
    routes: ['S2'],
    sourceUrl: 'https://www.miyoushe.com/zzz/article/73717575',
  },
  'agent-sunna': {
    zh: '通用辅助可停零影，专武和一影按现有装备选',
    en: 'M0 works for general support. Choose the signature or M1 based on your gear.',
    routes: ['S12', 'M12'],
    sourceUrl: 'https://www.miyoushe.com/zzz/article/72984392',
  },
  'agent-zhao': {
    zh: '先补辅助能力，预算充足再考虑一影',
    en: 'Start with support utility, then consider M1.',
    routes: ['S1'],
    sourceUrl: 'https://www.taptap.cn/moment/755008957881253970',
  },
  'agent-ye-shunguang': {
    zh: '主力输出优先专武，再逐步补一、二影',
    en: 'For a main DPS, get the signature before M1 and M2.',
    routes: ['S12'],
    sourceUrl: 'https://www.miyoushe.com/zzz/article/71890615',
  },
  'agent-banyue': {
    zh: '常驻场打连招，先补专武',
    en: 'Prioritize the signature for on-field combos.',
    routes: ['S12'],
    sourceUrl: 'https://www.miyoushe.com/zzz/article/71526574',
  },
  'agent-dialyn': {
    zh: '缺击破音擎先专武，已有替代可先一影',
    en: 'Choose the signature for Stun, or M1 with a good alternative.',
    routes: ['S12', 'M12'],
    sourceUrl: 'https://www.miyoushe.com/zzz/article/70915554',
  },
  'agent-yidhari': {
    zh: '先补失衡期输出，再补一、二影',
    en: 'Build burst damage during Stun before M1 and M2.',
    routes: ['S12'],
    sourceUrl: 'https://www.miyoushe.com/zzz/article/70303559',
  },
  'agent-lucia': {
    zh: '主辅命破队，先补专武再加影画',
    en: 'Prioritize the signature when supporting Rupture teams.',
    routes: ['S12'],
    sourceUrl: 'https://www.miyoushe.com/zzz/article/69626974',
  },
  'agent-orphie-magus': {
    zh: '后台追击队优先专武',
    en: 'Prioritize the signature for off-field Aftershocks.',
    routes: ['S12'],
    sourceUrl: 'https://www.miyoushe.com/zzz/article/69310376',
  },
  'agent-seed': {
    zh: '专武缓解暴击压力，继续投入看二影',
    en: 'Ease CRIT Rate requirements first, then aim for M2.',
    routes: ['S2'],
    sourceUrl: 'https://wiki.biligame.com/zzz/%E5%B8%AD%E5%BE%B7',
  },
  'agent-alice': {
    zh: '先补异常输出，预算更高再追二影',
    en: 'Build Anomaly damage first. M2 is a higher-budget option.',
    routes: ['S2'],
    sourceUrl: 'https://www.miyoushe.com/zzz/article/67197387',
  },
  'agent-yuzuha': {
    zh: '零影能用。少量投入选专武，能到二影可先补影画',
    en: 'M0 works. Pick the signature for one upgrade or save for M2.',
    routes: ['S2', 'M2'],
    sourceUrl: 'https://www.miyoushe.com/zzz/article/66458093',
  },
  'agent-ju-fufu': {
    zh: '想改善手感先一影，缺音擎可先专武',
    en: 'Choose M1 for smoother play or the signature if you need a Stun engine.',
    routes: ['M12', 'S12'],
    sourceUrl: 'https://www.miyoushe.com/zzz/article/65745145',
  },
  'agent-yixuan': {
    zh: '缺命破音擎先专武，长期投入看二影',
    en: 'Start with the Rupture signature, then work toward M2.',
    routes: ['S12'],
    sourceUrl: 'https://www.miyoushe.com/zzz/article/65025747',
  },
  'agent-hugo': {
    zh: '先补爆发伤害，长期投入看二影',
    en: 'Prioritize burst damage and work toward M2.',
    routes: ['S2'],
    sourceUrl: 'https://news.17173.com/content/05092025/192406210.shtml',
  },
  'agent-vivian': {
    zh: '先补异常精通和积蓄，再考虑二影',
    en: 'Prioritize Anomaly Proficiency and Buildup before M2.',
    routes: ['S2'],
    sourceUrl: 'https://www.miyoushe.com/zzz/article/63809342',
  },
  'agent-trigger': {
    zh: '先补队伍减防，再考虑一影',
    en: 'Prioritize team DEF reduction before M1.',
    routes: ['S1'],
    sourceUrl: 'https://news.17173.com/content/04022025/192701933.shtml',
  },
  'agent-soldier-0-anby': {
    zh: '追加攻击队先专武，继续投入看二影',
    en: 'Prioritize the signature for Aftershocks, then consider M2.',
    routes: ['S2'],
    sourceUrl: 'https://www.taptap.cn/moment/648835740616098084',
  },
  'agent-evelyn': {
    zh: '已有可用强攻音擎可停零影，升配先专武',
    en: 'M0 works with an Attack alternative. Upgrade the signature first.',
    routes: ['S1'],
    sourceUrl: 'https://esportstw.com/news/503837/',
  },
  'agent-astra': {
    zh: '已有回能替代，优先一影的全队减抗',
    en: 'With enough Energy Regen, take M1 for team RES reduction.',
    routes: ['M1'],
    sourceUrl: 'https://news.17173.com/content/01252026/170749992.shtml',
  },
  'agent-miyabi': {
    zh: '先补暴击和霜烈输出，再考虑二影',
    en: 'Prioritize CRIT for Frost damage before pursuing M2.',
    routes: ['S12'],
    sourceUrl: 'https://www.hoyolab.com/article/35684951',
  },
  'agent-harumasa': {
    zh: '想改善操作循环先一影',
    en: 'Start with M1 for a smoother rotation.',
    routes: ['M1'],
    sourceUrl: 'https://www.taptap.cn/moment/618933583377072996',
  },
  'agent-lighter': {
    zh: '先补专武，再按队伍需求考虑二影',
    en: 'Prioritize the signature, then consider M2 for your team.',
    routes: ['S2'],
    sourceUrl: 'https://www.taptap.cn/moment/610805516448302806',
  },
  'agent-yanagi': {
    zh: '紊乱队优先专武，继续投入看二影',
    en: 'Prioritize the signature for Disorder, then consider M2.',
    routes: ['S2'],
    sourceUrl: 'https://www.ldplayer.tw/blog/24425.html',
  },
  'agent-burnice': {
    zh: '先补后台燃烧输出，再考虑二影',
    en: 'Build off-field Burn damage first, then consider M2.',
    routes: ['S2'],
    sourceUrl: 'https://news.17173.com/content/10202024/013003161.shtml',
  },
  'agent-caesar': {
    zh: '零影可用，先补护盾和团队增益',
    en: 'M0 works. Upgrade shielding and team buffs first.',
    routes: ['S12'],
    sourceUrl: 'https://news.17173.com/content/09182024/090601932.shtml',
  },
  'agent-jane': {
    zh: '已有合适异常音擎，优先一、二影',
    en: 'With a suitable Anomaly W-Engine, prioritize M1 and M2.',
    routes: ['M2'],
    sourceUrl: 'https://news.17173.com/content/09052024/230316388.shtml',
  },
  'agent-qingyi': {
    zh: '有击破替代优先一、二影，缺音擎可先专武',
    en: 'Prioritize M1 and M2 with a Stun alternative, otherwise the signature.',
    routes: ['M2', 'S12'],
    sourceUrl: 'https://news.17173.com/content/08142024/165401948.shtml',
  },
  'agent-zhu-yuan': {
    zh: '优先一影改善强化霰弹循环',
    en: 'Take M1 first for smoother Enhanced Shotshell management.',
    routes: ['M1'],
    sourceUrl: 'https://news.17173.com/z/juequling/content/07242024/193407558.shtml',
  },
  'agent-ellen': {
    zh: '偏重输出先专武，偏重手感可先一影',
    en: 'Choose the signature for damage or M1 for smoother play.',
    routes: ['S1', 'M1'],
    sourceUrl: 'https://www.ldplayer.tw/blog/22707.html',
  },
}

export function investmentRoutes34(agentId: string) {
  const entry = reviews[agentId]
  if (!entry) return
  return entry.routes.map((route, index) => ({
    condition: index === 0 ? entry.zh : '另一条路线',
    steps: paths[route],
    sourceUrl: entry.sourceUrl,
  }))
}

export function investmentConditionsEn34(agentId: string) {
  const entry = reviews[agentId]
  return entry ? { [entry.zh]: entry.en, 另一条路线: 'Alternative' } : undefined
}
