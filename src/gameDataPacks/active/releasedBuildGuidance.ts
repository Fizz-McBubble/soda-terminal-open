import type { CandidateSetPlan } from '../candidateSetPlans'
import type { CandidateWarehouseConstraint } from '../candidateWarehouseConstraintTypes'
import { stableContentHash } from '../types'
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

const robinBuildSourceFacts = [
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
]

const robinBuildSources = robinBuildSourceFacts.map((source) => ({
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
    mainStats: { 4: ['crit_rate'], 5: ['fire_dmg'], 6: ['def_percent'] },
    subStatWeights: { crit_rate: 1, def_percent: 1, crit_dmg: 1 },
    engine: 'wengine-14160',
    groups: [['core', 'special', 'chain'], ['basic', 'assist'], ['dodge']],
    gaps: ['5号位防御力备选仍待独立装备条件。'],
  },
  'agent-robin': {
    primary: 'set-bunny-in-wonderland',
    secondary: ['set-yunkui-tales', 'set-swing-jazz'],
    mainStats: { 4: ['hp_percent'], 5: ['hp_percent'], 6: ['hp_percent'] },
    subStatWeights: { hp_percent: 1, hp_flat: 1, crit_rate: 1 },
    engine: 'wengine-14166',
    groups: [
      ['core', 'special'],
      ['assist', 'chain'],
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
  const [defaultPlan] = setPlans
  const gameSourceId = 'nanoka-3.4-fairy-recommend:' + identity.gameId
  const isRobin = agentId === 'agent-robin'
  const candidate = {
    agentId,
    agentName: identity.displayName,
    gameVersion: '3.4',
    status: 'candidate',
    setPlanReadiness: {
      status: 'executable',
      pattern: defaultPlan.pattern,
      primarySetIds: defaultPlan.primarySetIds,
      secondarySetIds: defaultPlan.secondarySetIds,
    },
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
