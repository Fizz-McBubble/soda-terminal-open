import type { ReviewedTeamOutputModuleEvidence } from '../reviewedTeamOutputModuleEvidence'
import type { ReviewedTeamSourceDirection } from '../reviewedTeamSourceDirectionTypes'
import { teamOutputModules } from '../teamOutputModuleContract'
import { stableContentHash } from '../types'

type ReleasedTeamDirection = Pick<
  ReviewedTeamSourceDirection,
  'memberIds' | 'sourceRefs' | 'conditions'
>

const gameVersion = '3.4'
const guideHash = '074ba722c994f5f4a42bce1761b4985d678cac3697d68c48c843fca226df7ffe'
const guide = {
  url: 'https://zenless.hoyoverse.com/zh-cn/news/167460',
  sourceVersion: gameVersion,
  checkedAt: '2026-12-02',
  sourceUpdatedAt: '2026-11-27',
  contentHash: guideHash,
  hashDefinition: 'official CDN response bytes',
  verificationStatus: 'reviewed_official_team_membership',
}

const officialTeams = [
  {
    id: 'hoyoverse-167460-robin-sunbringer-norma',
    memberIds: ['agent-sunbringer', 'agent-robin', 'agent-norma'],
    region: '部分配队推荐第1行，原图 1080×2031',
    condition: '挽昼负责锋御输出，知更鸟提供护盾与增益，诺姆补充失衡。',
  },
  {
    id: 'hoyoverse-167460-robin-claret-roxy',
    memberIds: ['agent-claret', 'agent-robin', 'agent-roxy'],
    region: '部分配队推荐第2行，原图 1080×2031',
    condition: '克拉蕾负责锋御输出，知更鸟提供护盾与增益，洛克茜补充失衡。',
  },
] as const

function communitySource(
  source: Pick<
    ReleasedTeamDirection['sourceRefs'][number],
    'id' | 'url' | 'locator' | 'contentHash'
  >,
) {
  return {
    ...source,
    sourceVersion: gameVersion,
    checkedAt: '2026-12-02',
    hashDefinition: 'SHA-256 of reviewed guide locator and team identity',
    verificationStatus: 'reviewed_community_team_membership',
  }
}

const communityTeams: ReleasedTeamDirection[] = [
  {
    memberIds: ['agent-sunbringer', 'agent-robin', 'agent-roxy'],
    conditions: ['用洛克茜替换击破位，知更鸟在后台维持护盾和防御增益，挽昼在失衡时集中输出。'],
    sourceRefs: [
      communitySource({
        id: 'uu-top-robin-roxy',
        url: 'https://uu-top.com/zh-hant/blog/zzz-robin-build-guide',
        locator: '知更鸟配队推荐：挽昼＋知更鸟＋洛克茜',
        contentHash: 'b7ea3b2dff653471e642ff5fbcaadae4783e8d1f5d3a20a80d54ea7b51e6a456',
      }),
      communitySource({
        id: 'enjoygm-robin-roxy',
        url: 'https://www.enjoygm.com/zh-TW/blog/zenless-zone-zero/zzz-robin-best-teams',
        locator: '第三节：挽昼＋洛克茜＋知更鸟',
        contentHash: '813ccc366a8b9d0293b4da85cc059213e54c4dfca846d03337a650ff0c3e9983',
      }),
    ],
  },
  {
    memberIds: ['agent-sunbringer', 'agent-robin', 'agent-koleda'],
    conditions: [
      '已有珂蕾妲时可用她替换击破位。珂蕾妲解锁强化后的额外能力后，可由挽昼的锋御身份触发。',
    ],
    sourceRefs: [
      communitySource({
        id: 'miyoushe-79814434-koleda',
        url: 'https://www.miyoushe.com/wd/article/79814434',
        locator: '第四节：挽昼与知更鸟为核心，珂蕾妲可替诺姆',
        contentHash: '3bddcc9714722534ac01ff7ca0ad70dd61728caf44125625be83f98b6f2e9231',
      }),
      communitySource({
        id: 'zw148-7949-koleda',
        url: 'https://www.zw148.com/news/7949.html',
        locator: '替换击破位：挽昼＋珂蕾妲＋知更鸟',
        contentHash: '31aeca8d51f03e621045c74d579e2529f35bc03034cf9c74ff5901953c884141',
      }),
    ],
  },
]

function reviewedGuideTeam(
  memberIds: ReleasedTeamDirection['memberIds'],
  conditions: string[],
  id: string,
  url: string,
  locator: string,
  sourceVersion: string,
  checkedAt = '2026-12-02',
): ReleasedTeamDirection {
  return {
    memberIds,
    conditions,
    sourceRefs: [
      {
        id,
        url,
        locator,
        sourceVersion,
        checkedAt,
        contentHash: stableContentHash({ memberIds, id, url, locator, sourceVersion }),
        hashDefinition: 'Local reviewed team claim fingerprint',
        verificationStatus: 'reviewed_community_team_membership',
      },
    ],
  }
}

const triggerTeam = reviewedGuideTeam(
  ['agent-sunbringer', 'agent-robin', 'agent-trigger'],
  ['扳机短暂站场启动后可在后台补失衡，挽昼与知更鸟这组成员无法触发扳机的额外能力。'],
  'miyoushe-79904588-sunbringer-trigger',
  'https://www.miyoushe.com/sr/article/79904588',
  '挽昼配队：知更鸟辅助、扳机替换击破位',
  gameVersion,
)

const rinaTeam = reviewedGuideTeam(
  ['agent-sunbringer', 'agent-robin', 'agent-rina'],
  ['缺少击破位时可尝试双辅助，主要靠挽昼的支援反击积累失衡。'],
  'miyoushe-79904588-sunbringer-rina',
  'https://www.miyoushe.com/sr/article/79904588',
  '挽昼配队：知更鸟与丽娜双辅助',
  gameVersion,
)

const additionalDirections = [
  reviewedGuideTeam(
    ['agent-kafka', 'agent-vivian', 'agent-yuzuha'],
    ['先用柚叶提供增益，让薇薇安补充羽毛并施加以太异常，换卡芙卡触发掣电。'],
    'enjoygm-34-kafka-vivian-yuzuha',
    'https://www.enjoygm.com/zh-TW/blog/zenless-zone-zero/zzz-kafka-best-team',
    '配队推荐：卡芙卡、薇薇安、浮波柚叶',
    '3.4',
    '2027-01-01',
  ),
  reviewedGuideTeam(
    ['agent-kafka', 'agent-yanagi', 'agent-yuzuha'],
    ['柚叶先提供增益，月城柳与卡芙卡轮流上场。留意两人的能量，避免同时耗尽。'],
    'enjoygm-34-kafka-yanagi-yuzuha',
    'https://www.enjoygm.com/zh-TW/blog/zenless-zone-zero/zzz-kafka-best-team',
    '配队推荐：卡芙卡、月城柳、浮波柚叶',
    '3.4',
    '2027-01-01',
  ),
  reviewedGuideTeam(
    ['agent-kafka', 'agent-burnice', 'agent-yuzuha'],
    ['让柏妮思先挂火，柚叶补充增益，换卡芙卡打出电异常和紊乱。'],
    'enjoygm-34-kafka-burnice-yuzuha',
    'https://www.enjoygm.com/zh-TW/blog/zenless-zone-zero/zzz-kafka-best-team',
    '配队推荐：卡芙卡、柏妮思、浮波柚叶',
    '3.4',
    '2027-01-01',
  ),
  reviewedGuideTeam(
    ['agent-kafka', 'agent-nangong', 'agent-vivian'],
    ['薇薇安先准备羽毛，南宫羽打出失衡，卡芙卡接快速支援并集中使用强化特殊技。'],
    'enjoygm-34-kafka-nangong-vivian',
    'https://www.enjoygm.com/zh-TW/blog/zenless-zone-zero/zzz-kafka-best-team',
    '配队推荐：卡芙卡、南宫羽、薇薇安',
    '3.4',
    '2027-01-01',
  ),
  rinaTeam,
  reviewedGuideTeam(
    ['agent-phoenix', 'agent-velina', 'agent-remielle'],
    ['维琳娜触发风化与乱流，菲欧妮的异常暴击可配合蕾米埃尔的耀变。'],
    'miyoushe-79112798-phoenix-remielle',
    'https://www.miyoushe.com/zzz/article/79112798',
    '配队：菲欧妮、维琳娜、蕾米埃尔',
    '3.3',
  ),
  reviewedGuideTeam(
    ['agent-phoenix', 'agent-velina', 'agent-yuzuha'],
    ['没有蕾米埃尔时，柚叶与维琳娜配合积累火异常与触发乱流，菲欧妮承担主要输出。'],
    'miyoushe-79112798-phoenix-yuzuha',
    'https://www.miyoushe.com/zzz/article/79112798',
    '配队：菲欧妮、维琳娜、柚叶',
    '3.3',
  ),
  reviewedGuideTeam(
    ['agent-severian', 'agent-norma', 'agent-astra'],
    ['诺姆补充失衡与连携机会，耀嘉音衔接快速支援，赛维里安通过连携补充流息。'],
    'miyoushe-79580495-severian-norma-astra',
    'https://www.miyoushe.com/planet/article/79580495',
    '配队推荐第二组：赛维里安、诺姆、耀嘉音',
    '3.3',
  ),
  reviewedGuideTeam(
    ['agent-severian', 'agent-dialyn', 'agent-astra'],
    ['琉音可替诺姆，利用赛维里安连携回流息的机制安排爆发。'],
    'miyoushe-79549683-severian-dialyn',
    'https://www.miyoushe.com/sr/article/79549683',
    '连携队：赛维里安、琉音、耀嘉音',
    '3.3',
  ),
  reviewedGuideTeam(
    ['agent-severian', 'agent-norma', 'agent-sunna'],
    ['千夏辅助连携，诺姆提供击破与连携机会，适合按失衡窗口安排赛维里安的爆发。'],
    'miyoushe-79537215-severian-norma-sunna',
    'https://www.miyoushe.com/planet/article/79537215',
    '诺姆配队第三组：赛维里安、诺姆、千夏',
    '3.3',
  ),
  reviewedGuideTeam(
    ['agent-severian', 'agent-roxy', 'agent-astra'],
    ['洛克茜与赛维里安同为风属性，负责拉长失衡窗口，耀嘉音衔接快速支援与攻击增益。'],
    'taptap-871446900421691625-severian-roxy',
    'https://www.taptap.cn/moment/871446900421691625?group_id=330333',
    '配队推荐：赛维里安、洛克茜、耀嘉音',
    '3.3',
  ),
]

const teams: ReleasedTeamDirection[] = [
  ...officialTeams.map((team) => ({
    memberIds: team.memberIds,
    conditions: [team.condition],
    sourceRefs: [
      {
        ...guide,
        id: team.id,
        locator: team.region,
        imageEvidence: { imageSha256: guideHash, region: team.region },
      },
    ],
  })),
  ...communityTeams,
  triggerTeam,
]

export function reviewedReleasedTeamDirections(version: string): ReviewedTeamSourceDirection[] {
  if (version !== gameVersion) return []
  return [...teams, ...additionalDirections].map((team) => ({
    ...team,
    conditionsBySourceId: Object.fromEntries(
      team.sourceRefs.map((source) => [source.id, team.conditions]),
    ),
  }))
}

function reviewedOutputForTeam(
  team: ReleasedTeamDirection,
): ReviewedTeamOutputModuleEvidence['module'] {
  const ids = team.memberIds
  if (ids.includes('agent-kafka')) {
    const stun = ids.includes('agent-nangong')
    return {
      ...teamOutputModules.anomalyDisorder,
      id: 'module-' + team.sourceRefs[0]!.id,
      reactionMechanisms: ids.includes('agent-yanagi') ? ['polarity', 'disorder'] : ['disorder'],
      executionChannels: stun
        ? ['stun_window', 'quick_swap']
        : ids.includes('agent-yanagi')
          ? ['quick_swap']
          : ['off_field', 'quick_swap'],
      teamFunctions: stun
        ? ['stun', 'anomaly_amplification']
        : ['support', 'anomaly_amplification'],
    }
  }
  return {
    ...teamOutputModules.sharpStun,
    executionChannels: ['stun_window'],
    // Rina is a support, not a dedicated stun agent.
    teamFunctions: team === rinaTeam ? ['support'] : ['stun', 'support'],
  }
}
export const reviewedReleasedTeamOutput: readonly ReviewedTeamOutputModuleEvidence[] = [
  ...teams,
  rinaTeam,
  ...additionalDirections.filter((team) => team.memberIds.includes('agent-kafka')),
].map((team) => ({
  memberIds: team.memberIds,
  classification: 'current_exact_team_review',
  module: reviewedOutputForTeam(team),
  sourceEvidence: team.sourceRefs.map((source) => ({
    sourceId: source.id,
    sourceVersion: source.sourceVersion,
    contentHash: source.contentHash,
    locator: source.locator ?? source.url,
    text: team.conditions.join(' '),
  })),
}))
