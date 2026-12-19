import type { CandidateSetPlan } from '../candidateSetPlans'
import type { CandidateWarehouseConstraint } from '../candidateWarehouseConstraintTypes'
import { stableContentHash } from '../types'
import type { ReviewedTeamDiscDirection } from '../reviewedTeamDiscConditionTypes'
import { gameData32BuildSources } from '../gameData32BuildSources'
import { activeReleaseSourceIdentities } from './currentReleaseIdentities'

const skillNames = {
  core: '核心技',
  special: '特殊技',
  chain: '连携技与终结技',
  basic: '普通攻击',
  assist: '支援技',
  dodge: '闪避',
}

type Skill = keyof typeof skillNames

const robinBuildSources = [
  {
    id: 'uu-top-34-robin-disc-conditions',
    url: 'https://uu-top.com/zh-hant/blog/zzz-robin-build-guide',
    locator: '知更鸟驱动盘与词条推荐：主副词条、生命门槛和6号位切换条件',
  },
  {
    id: 'ldshop-34-robin-disc-conditions',
    url: 'https://www.ldshop.gg/tw/blog/zenless-zone-zero/robin-guide.html',
    locator: '知更鸟驱动盘主词条与技能说明：生命、防御增益和回能备选',
  },
].map((source) => ({
  id: source.id,
  url: source.url,
  sourceVersion: '3.4',
  checkedAt: '2026-12-02T07:08:00.000Z',
  contentHash: stableContentHash({
    ...source,
    mainStats: ['hp_percent', 'hp_percent', 'hp_percent'],
    slot6Alternative: 'energy_regen',
    skillHealthGrowth: { base: 16000, step: 1000, stepsToCap: 10 },
  }),
  licenseBoundary: source.locator + '。采用字段摘要，保留原文链接。',
  verified: true,
}))

const reviewedBuilds = {
  'agent-sunbringer': {
    primary: 'set-34300',
    secondary: ['set-woodpecker-electro', 'set-34200'],
    mainStats: { 4: ['crit_rate'], 5: ['fire_dmg', 'def_percent'], 6: ['def_percent'] },
    subStatWeights: { crit_rate: 1, def_percent: 1, crit_dmg: 1 },
    engine: 'wengine-14160',
    groups: [['core', 'special', 'chain', 'basic'], ['assist'], ['dodge']],
    gaps: ['5号位通常选火伤，防御力百分比盘的有效副词条更好时可比较。'],
  },
  'agent-robin': {
    primary: 'set-bunny-in-wonderland',
    secondary: ['set-yunkui-tales', 'set-swing-jazz'],
    mainStats: { 4: ['hp_percent'], 5: ['hp_percent'], 6: ['hp_percent'] },
    subStatWeights: { hp_percent: 1, hp_flat: 1, crit_rate: 1 },
    engine: 'wengine-14166',
    // Guardian Aria scales with Special. Chain and Assist add Daze, not the team DEF buff.
    groups: [
      ['core', 'special'],
      ['chain', 'assist'],
      ['basic', 'dodge'],
    ],
    gaps: ['实战回能需求随队伍的毁伤触发频率变化。'],
  },
} satisfies Record<
  string,
  {
    primary: string
    secondary: string[]
    mainStats: CandidateWarehouseConstraint['mainStats']
    subStatWeights: CandidateWarehouseConstraint['subStatWeights']
    engine: string
    groups: Skill[][]
    gaps: string[]
  }
>

export function getActiveReleasedSkillPriority(agentId: string, gameVersion: string) {
  return gameVersion === '3.4'
    ? reviewedBuilds[agentId as keyof typeof reviewedBuilds]?.groups
    : undefined
}

export function getActiveReleasedBuildConstraint(
  agentId: string,
): CandidateWarehouseConstraint | undefined {
  const reviewed = reviewedBuilds[agentId as keyof typeof reviewedBuilds]
  if (!reviewed) return undefined
  const identity = activeReleaseSourceIdentities.find(
    (entry) => entry.stableId === agentId && entry.releaseState === 'released',
  )
  if (!identity) return undefined

  const setPlans: CandidateSetPlan[] = reviewed.secondary.map((secondary) => ({
    pattern: '4+2',
    primarySetIds: [reviewed.primary],
    secondarySetIds: [secondary],
    purpose: 'recommended',
  }))
  const [{ pattern, primarySetIds, secondarySetIds }] = setPlans
  const gameSourceId = 'nanoka-3.4-fairy-recommend:' + identity.gameId
  const isRobin = agentId === 'agent-robin'
  const candidate = {
    agentId,
    agentName: identity.displayName,
    gameVersion: '3.4',
    status: 'candidate',
    setPlanReadiness: { status: 'executable', pattern, primarySetIds, secondarySetIds },
    sources: [
      {
        id: gameSourceId,
        url: 'https://static.nanoka.cc/zzz/3.4/zh/character/' + identity.gameId + '.json',
        sourceVersion: '3.4',
        checkedAt: '2026-12-02T06:00:00.000Z',
        contentHash: identity.rawSha256,
        licenseBoundary: '采用已核的盘套、合法盘位、技能分组、音擎身份和技能机制。',
        verified: true,
      },
      ...(isRobin ? robinBuildSources : []),
    ],
    setIds: [reviewed.primary, ...reviewed.secondary],
    setPlans,
    mainStats: reviewed.mainStats,
    ...(isRobin && {
      mainStatAlternatives: [
        {
          slot: '6',
          stats: ['energy_regen'],
          purpose: 'secondary',
          condition: '初始最大生命值已达到 26,000，且强化追加攻击回能不足时，可换能量自动回复。',
          automaticEligibility: false,
          source: robinBuildSources[0],
        },
      ],
      targetPanel: {
        level: 60,
        values: { hp: { min: 26000 } },
        conditions: ['初始最大生命值达到 26,000 时，幕后协奏的生命值转防御增益达到上限。'],
        sourceIds: [gameSourceId, ...robinBuildSources.map((source) => source.id)],
        label: 'guide_reference_range',
        targetSemantics: {
          hp: { requirement: 'required', boundary: 'minimum', observation: 'out_of_combat' },
        },
      },
    }),
    subStatWeights: reviewed.subStatWeights,
    wEngineDirections: [reviewed.engine],
    teamAndBangbooPreconditions: [],
    progressionDirection: reviewed.groups.map((group) =>
      group.map((skill) => skillNames[skill]).join('、'),
    ),
    gaps: reviewed.gaps,
    boundary: '候选装备条件。副词条按同一计数政策处理，实战收益与配置上限仍待验证。',
  } satisfies Omit<CandidateWarehouseConstraint, 'contentHash'>
  return { ...candidate, contentHash: stableContentHash(candidate) }
}

const sunbringerRinaPenetrationClaim = {
  postId: '79904588',
  url: 'https://www.miyoushe.com/wd/article/79904588',
  memberIds: ['agent-sunbringer', 'agent-robin', 'agent-rina'],
  primarySetId: 'set-34200',
  secondarySetId: 'set-puffer-electro',
  mainStats: { '4': ['crit_rate'], '5': ['pen_ratio'], '6': ['def_percent'] },
} as const

export const sunbringerRinaPenetrationDirectionId =
  'miyoushe-79904588-sunbringer-robin-rina-penetration'

const roxyBloodwingClaim = {
  postId: '79908448',
  url: 'https://www.miyoushe.com/planet/article/79908448',
  memberIds: ['agent-roxy', 'agent-robin', 'agent-sunbringer'],
  primarySetId: 'set-34400',
  secondarySetId: 'set-moonlight-lullaby',
} as const

const roxyBloodwingDirection: ReviewedTeamDiscDirection = {
  id: 'miyoushe-79908448-roxy-robin-sunbringer-bloodwing',
  agentId: 'agent-roxy',
  exactMemberSets: [roxyBloodwingClaim.memberIds],
  requiresExplicitSelection: true,
  potentialMinimumByAgentId: {},
  setPlan: {
    pattern: '4+2',
    primarySetIds: [roxyBloodwingClaim.primarySetId],
    secondarySetIds: [roxyBloodwingClaim.secondarySetId],
    purpose: 'conditional',
    sourceText: '挽昼／知更鸟／洛克茜：赤翼夜曲4件，保留洛克茜已有的月光骑士颂2件备选。',
  },
  source: {
    postId: roxyBloodwingClaim.postId,
    url: roxyBloodwingClaim.url,
    contentHash: stableContentHash(roxyBloodwingClaim),
    hashBasis: 'reviewed_claim',
    sourceVersion: '3.4',
    authorVersion: '3.4',
    targetVersion: '3.4',
    localReviewVersion: '3.4',
    localReviewedAt: '2026-12-04',
    secondaryEvidence: [
      {
        url: gameData32BuildSources.roxyGuide!.url,
        contentHash: gameData32BuildSources.roxyGuide!.contentHash,
        sourceVersion: '3.2',
        locator: '洛克茜既有配装的月光骑士颂2件参考。',
      },
    ],
    locator: {
      kind: 'structured_text_span',
      text: '队伍搭配的单击破段：挽昼队比较击破位的赤翼夜曲4件。',
    },
  },
  boundary:
    '洛克茜暴击率达到50%后，以强化特殊技或连携技触发25秒的全队锐化增益。重复触发刷新持续时间，全队只生效一份。按挽昼的实际爆发窗口比较。',
}

const zhuYuanOnField = {
  members: ['agent-zhu-yuan', 'agent-astra', 'agent-nicole'],
  sets: ['set-the-sky-ablaze', 'set-woodpecker-electro'],
  engine: 'wengine-14124',
  guide: 'https://www.icy-veins.com/zenless-zone-zero/zhu-yuan-guide-best-builds',
} as const
const evelynDoubleSupport = {
  id: 'reviewed-34-evelyn-astra-nicole-on-field',
  members: ['agent-evelyn', 'agent-astra', 'agent-nicole'],
  sets: ['set-astral-voice', 'set-inferno-metal'],
  engine: 'wengine-14132',
  guide: 'https://www.prydwen.gg/zenless/characters/evelyn',
} as const
const cissiaSoloCarry = {
  id: 'reviewed-34-cissia-m2-solo-carry',
  members: ['agent-cissia', 'agent-dialyn', 'agent-astra'],
  sets: ['set-dawns-bloom', 'set-moonlight-lullaby', 'set-woodpecker-electro'],
  engine: 'wengine-14152',
  guide: 'https://www.qbnews.tw/slug-url-zenless-zone-zero-xisifu-build-guide/',
} as const

// These are alternative warehouse searches. The trios are examples for the
// development page, while the support is the actual condition in Team Loadouts.
const ellenAlternatives = [
  {
    id: 'reviewed-34-ellen-rina-pen',
    partner: 'agent-rina',
    example: 'agent-lycaon',
    title: '丽娜穿透配装',
    target: '河豚电音2件，5号位穿透率',
    note: '满级S级穿透盘提供24%，河豚电音再加8%。比较换盘后的双暴，爆发时保持丽娜的人偶在场。',
    primary: 'set-woodpecker-electro',
    secondary: 'set-puffer-electro',
    slot5: ['pen_ratio'],
    url: 'https://wiki.biligame.com/zzz/%E4%B8%BD%E5%A8%9C',
    basis: '丽娜的穿透率支援与输出位堆叠穿透。啄木鸟四件与河豚两件为本站同仓对照组合。',
  },
  {
    id: 'reviewed-34-ellen-dialyn-puffer',
    partner: 'agent-dialyn',
    example: 'agent-astra',
    title: '琉音终结配装',
    target: '河豚电音4件，啄木鸟电音2件',
    note: '琉音让艾莲更频繁地施放终结技。把后续输出放在河豚电音的攻击加成期间。',
    primary: 'set-puffer-electro',
    secondary: 'set-woodpecker-electro',
    slot5: ['ice_dmg', 'pen_ratio', 'atk_percent'],
    url: 'https://www.prydwen.gg/zenless/characters/ellen',
    basis: 'Drive Disks / Puffer Electro (4-PC) 与 Dialyn 条件。两件套、主词条按本站配装筛选。',
  },
] as const

const ellenTeamDirections = ellenAlternatives.map(
  (claim): ReviewedTeamDiscDirection => ({
    id: claim.id,
    agentId: 'agent-ellen',
    exactMemberSets: [['agent-ellen', claim.partner, claim.example]],
    requiredMemberIds: [claim.partner],
    requiresExplicitSelection: true,
    potentialMinimumByAgentId: {},
    // Both variants are direct damage and keep Ellen’s ordinary ATK and CRIT targets.
    development: { title: claim.title, target: claim.target, note: claim.note },
    mainStats: { '4': ['crit_rate', 'crit_dmg'], '5': [...claim.slot5], '6': ['atk_percent'] },
    setPlan: {
      pattern: '4+2',
      primarySetIds: [claim.primary],
      secondarySetIds: [claim.secondary],
      sourceText: claim.title + ' · ' + claim.target,
    },
    source: {
      postId: claim.id,
      url: claim.url,
      hashBasis: 'reviewed_claim',
      contentHash: stableContentHash(claim),
      sourceVersion: null,
      targetVersion: '3.4',
      localReviewVersion: '3.4',
      localReviewedAt: '2026-12-19',
      locator: { kind: 'structured_text_span', text: claim.basis },
    },
    boundary: claim.note,
  }),
)

const teamDiscDirections: readonly ReviewedTeamDiscDirection[] = [
  ...ellenTeamDirections,
  {
    id: sunbringerRinaPenetrationDirectionId,
    agentId: 'agent-sunbringer',
    development: {
      title: '穿透配装',
      target: '局外暴击率 124%（满核心技、精1蜃炎梦火、荆棘玫瑰4件）',
      note: '挽昼初始防御力达到 1,800 时，荆棘玫瑰提供 16% 暴击率。丽娜一影并带专属音擎时优先比较这套，爆发前让丽娜的人偶留在场上。',
    },
    exactMemberSets: [sunbringerRinaPenetrationClaim.memberIds],
    wEngineIdsByAgentId: { 'agent-rina': 'wengine-14121' },
    requiresExplicitSelection: true,
    potentialMinimumByAgentId: {},
    mainStats: {
      '4': [...sunbringerRinaPenetrationClaim.mainStats['4']],
      '5': [...sunbringerRinaPenetrationClaim.mainStats['5']],
      '6': [...sunbringerRinaPenetrationClaim.mainStats['6']],
    },
    setPlan: {
      pattern: '4+2',
      primarySetIds: [sunbringerRinaPenetrationClaim.primarySetId],
      secondarySetIds: [sunbringerRinaPenetrationClaim.secondarySetId],
      sourceText: '挽昼／知更鸟／丽娜：荆棘玫瑰4＋河豚电音2，5号位穿透率。',
    },
    source: {
      postId: sunbringerRinaPenetrationClaim.postId,
      url: sunbringerRinaPenetrationClaim.url,
      contentHash: stableContentHash(sunbringerRinaPenetrationClaim),
      hashBasis: 'reviewed_claim',
      sourceVersion: '3.4',
      authorVersion: '3.4',
      targetVersion: '3.4',
      localReviewVersion: '3.4',
      localReviewedAt: '2026-12-04',
      secondaryEvidence: [
        {
          url: 'https://www.miyoushe.com/dby/article/79908356',
          contentHash: stableContentHash({
            postId: '79908356',
            rinaMindscape: 1,
            rinaSignature: true,
          }),
          sourceVersion: '3.4',
          locator: 'P3 配装选择：带一影加专武丽娜和知更鸟时比较荆棘玫瑰4件。',
        },
      ],
      locator: {
        kind: 'structured_text_span',
        text: '驱动盘装配推荐的丽娜穿透备选，与配队推荐中的知更鸟／丽娜双辅助。',
      },
    },
    boundary:
      '丽娜一影并装备专属音擎时优先比较这套。核对挽昼的荆棘玫瑰防御触发，以及丽娜人偶覆盖挽昼爆发的时机。',
  },
  {
    id: 'reviewed-34-zhu-yuan-m1-on-field',
    agentId: 'agent-zhu-yuan',
    exactMemberSets: [zhuYuanOnField.members],
    requiresExplicitSelection: true,
    mindscapeRangeByAgentId: { 'agent-zhu-yuan': { minimum: 1, maximum: 6 } },
    potentialMinimumByAgentId: {},
    development: {
      title: '一影站场配装',
      target:
        '局外暴击率 60%–70%、暴击伤害 160%–180%、攻击力约 3,000。妮可六影光场覆盖稳定时，可按局外暴击率 55%配装。',
    },
    mainStats: {
      '4': ['crit_dmg', 'crit_rate'],
      '5': ['atk_percent', 'ether_dmg'],
      '6': ['atk_percent'],
    },
    wEngineIdsByAgentId: { 'agent-zhu-yuan': zhuYuanOnField.engine },
    setPlan: {
      pattern: '4+2',
      primarySetIds: [zhuYuanOnField.sets[0]],
      secondarySetIds: [zhuYuanOnField.sets[1]],
      sourceText: '一影朱鸢搭配耀嘉音、妮可的站场参考。',
    },
    source: {
      postId: 'icy-veins-zhu-yuan-field-m1',
      url: zhuYuanOnField.guide,
      contentHash: stableContentHash(zhuYuanOnField),
      hashBasis: 'reviewed_claim',
      sourceVersion: null,
      targetVersion: '3.4',
      localReviewVersion: '3.4',
      localReviewedAt: '2026-12-08',
      locator: {
        kind: 'structured_text_span',
        text: '一影快速装填可支持失衡外的站场输出。驱动盘、音擎、主词条及暴击目标见同篇配装章节。',
      },
    },
    boundary:
      '朱鸢需至少一影。用耀嘉音和妮可的快速支援交还站场，让强化霰弹持续输出。额外能力的临时 30% 暴击率由强化特殊技、连携或终结技启动，妮可六影暴击也随光场命中生效。',
  },
  {
    id: evelynDoubleSupport.id,
    agentId: 'agent-evelyn',
    exactMemberSets: [evelynDoubleSupport.members],
    requiresExplicitSelection: true,
    potentialMinimumByAgentId: {},
    development: {
      title: '双支援站场配装',
      target:
        '局外暴击率至少 55%、建议 55%–75%，暴击伤害 160%–200%、攻击力 2,600–3,400。缠锁后暴击率达到 80%可吃满连携与终结的额外倍率条件。',
    },
    mainStats: {
      '4': ['atk_percent', 'crit_dmg', 'crit_rate'],
      '5': ['fire_dmg', 'pen_ratio'],
      '6': ['atk_percent'],
    },
    wEngineIdsByAgentId: { 'agent-evelyn': evelynDoubleSupport.engine },
    setPlan: {
      pattern: '4+2',
      primarySetIds: [evelynDoubleSupport.sets[0]],
      secondarySetIds: [evelynDoubleSupport.sets[1]],
      sourceText: '伊芙琳搭配耀嘉音、妮可，利用快速支援续静听嘉音。',
    },
    source: {
      postId: 'prydwen-evelyn-astral-voice',
      url: evelynDoubleSupport.guide,
      contentHash: stableContentHash(evelynDoubleSupport),
      hashBasis: 'reviewed_claim',
      sourceVersion: null,
      targetVersion: '3.4',
      localReviewVersion: '3.4',
      localReviewedAt: '2026-12-08',
      locator: {
        kind: 'structured_text_span',
        text: '静听嘉音与耀嘉音月光骑士颂可同时使用；培养目标按缠锁的 25% 暴击率拆分局内、局外。',
      },
    },
    boundary:
      '耀嘉音换月光骑士颂四件，用快速支援给伊芙琳续静听嘉音。妮可在连携与终结前补光场，队内只装备一套静听嘉音四件。',
  },
  {
    id: 'reviewed-34-astra-for-evelyn-nicole-on-field',
    agentId: 'agent-astra',
    exactMemberSets: [evelynDoubleSupport.members],
    requiredGuideByAgentId: { 'agent-evelyn': evelynDoubleSupport.id },
    potentialMinimumByAgentId: {},
    mainStats: { '4': ['atk_percent'], '5': ['atk_percent'], '6': ['energy_regen', 'atk_percent'] },
    setPlan: {
      pattern: '4+2',
      primarySetIds: ['set-moonlight-lullaby'],
      secondarySetIds: ['set-astral-voice'],
      sourceText: '伊芙琳选双支援站场、承担静听嘉音四件后，耀嘉音改用月光骑士颂。',
    },
    source: {
      postId: 'icy-veins-astra-moonlight-lullaby',
      url: 'https://www.icy-veins.com/zenless-zone-zero/astra-yao-guide-best-builds',
      contentHash: stableContentHash({
        members: evelynDoubleSupport.members,
        four: 'set-moonlight-lullaby',
        two: 'set-astral-voice',
      }),
      hashBasis: 'reviewed_claim',
      sourceVersion: null,
      targetVersion: '3.4',
      localReviewVersion: '3.4',
      localReviewedAt: '2026-12-08',
      locator: {
        kind: 'structured_text_span',
        text: '队友承担静听嘉音时，耀嘉音可用月光骑士颂四件、静听嘉音两件，六号位回能或攻击。',
      },
    },
    boundary: '只随伊芙琳的双支援站场配装启用。耀嘉音先保证核心技需要的初始攻击，再补回能。',
  },
  {
    id: cissiaSoloCarry.id,
    agentId: 'agent-cissia',
    exactMemberSets: [cissiaSoloCarry.members],
    requiresExplicitSelection: true,
    mindscapeRangeByAgentId: { 'agent-cissia': { minimum: 2, maximum: 6 } },
    potentialMinimumByAgentId: {},
    development: {
      title: '二影主输出配装',
      target: '精1专武下局外暴击率 50%–57%、暴击伤害 110% 以上、攻击力约 2,500–2,700。',
      note: '优先保证失衡内能施放强化特殊技。局外能量自动回复 3.68 可吃满核心技的无视防御。能量循环稳定时，可比较啄木鸟电音两件。',
    },
    mainStats: {
      '4': ['crit_rate', 'crit_dmg'],
      '5': ['electric_dmg', 'atk_percent'],
      '6': ['energy_regen'],
    },
    wEngineIdsByAgentId: { 'agent-cissia': cissiaSoloCarry.engine },
    setPlan: {
      pattern: '4+2',
      primarySetIds: [cissiaSoloCarry.sets[0]],
      secondarySetIds: [cissiaSoloCarry.sets[1], cissiaSoloCarry.sets[2]],
      sourceText: '希希芙搭配琉音、耀嘉音，失衡期集中打蛇吻。',
    },
    source: {
      postId: 'qbnews-cissia-dialyn-astra-solo-carry',
      url: cissiaSoloCarry.guide,
      contentHash: stableContentHash(cissiaSoloCarry),
      hashBasis: 'reviewed_claim',
      sourceVersion: null,
      targetVersion: '3.4',
      localReviewVersion: '3.4',
      localReviewedAt: '2026-12-08',
      secondaryEvidence: [
        {
          url: 'https://www.prydwen.gg/zenless/characters/cissia',
          contentHash: stableContentHash({ energyRegen: 3.68, preCombatCrit: [50, 57] }),
          sourceVersion: '2.7',
          locator: '核心技说明与毕业属性章节。回能门槛和暴击目标按 3.4 机制核对。',
        },
        {
          url: 'https://news.17173.com/content/04182026/100819493.shtml',
          contentHash: stableContentHash(cissiaSoloCarry.members),
          sourceVersion: '2.7',
          locator: '配队玩法中希希芙、琉音、耀嘉音的主输出打法。',
        },
      ],
      locator: {
        kind: 'structured_text_span',
        text: '阵容与邦布搭配的希希芙单输出队，以及回能满足时的拂晓生花、啄木鸟电音组合。',
      },
    },
    boundary:
      '二影以上用琉音制造并延长失衡，让耀嘉音快速支援交还站场。希希芙留足能量和蛇影，连携或终结命中失衡敌人补毒素后，集中施放蛇吻。',
  },
  roxyBloodwingDirection,
  {
    ...roxyBloodwingDirection,
    id: 'miyoushe-79944400-roxy-bloodwing-sunbringer-scarlet',
    wEngineIdsByAgentId: { 'agent-sunbringer': 'wengine-14161' },
    source: {
      ...roxyBloodwingDirection.source,
      secondaryEvidence: [
        ...(roxyBloodwingDirection.source.secondaryEvidence ?? []),
        {
          url: 'https://www.miyoushe.com/zzz/article/79944400',
          contentHash: stableContentHash({
            postId: '79944400',
            memberIds: roxyBloodwingClaim.memberIds,
            comparisonWEngineId: 'wengine-14161',
          }),
          sourceVersion: '3.4',
          locator: '音擎对比：以挽昼、洛克茜、知更鸟比较不同音擎，包含猩红渴望。',
        },
      ],
    },
    boundary:
      '赤翼夜曲由洛克茜触发。若挽昼没有蜃炎梦火，可用猩红渴望试配，按这套音擎重新比较仓库方案。',
  },
  {
    id: 'reviewed-34-trigger-robin-sunbringer-bloodwing',
    agentId: 'agent-trigger',
    exactMemberSets: [['agent-trigger', 'agent-robin', 'agent-sunbringer']],
    requiresExplicitSelection: true,
    potentialMinimumByAgentId: {},
    setPlan: {
      pattern: '4+2',
      primarySetIds: ['set-34400'],
      secondarySetIds: ['set-shockstar-disco'],
      purpose: 'conditional',
      sourceText: '挽昼／知更鸟／扳机：赤翼夜曲4件＋震星迪斯科2件。',
    },
    source: {
      postId: '167559',
      url: 'https://zenless.hoyoverse.com/en-us/news/167559',
      contentHash: stableContentHash({
        postId: '167559',
        team: ['agent-robin', 'agent-sunbringer', 'agent-trigger'],
        set: 'set-34400',
        threshold: 50,
        durationSeconds: 25,
      }),
      hashBasis: 'reviewed_claim',
      sourceVersion: '3.4',
      targetVersion: '3.4',
      localReviewVersion: '3.4',
      localReviewedAt: '2026-12-05',
      locator: {
        kind: 'structured_text_span',
        text: '新增驱动盘的效果与现版本触发条件。组队和收益取自本地同实装、同出招双场对照。',
      },
    },
    boundary:
      '扳机面板暴击率达到50%后，用强化特殊技或连携技触发全队锐化。在相同配装投入和出招顺序下，同队两场整队伤害约增加3.4%。',
  },
]

export function reviewedActiveTeamDiscDirections(gameVersion: string) {
  return teamDiscDirections.filter((direction) => direction.source.targetVersion === gameVersion)
}
