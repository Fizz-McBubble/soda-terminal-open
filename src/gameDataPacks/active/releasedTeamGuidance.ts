import type { ReviewedTeamOutputModuleEvidence } from '../reviewedTeamOutputModuleEvidence'
import type { ReviewedTeamSourceDirection } from '../reviewedTeamSourceDirectionTypes'
import { teamOutputModules } from '../teamOutputModuleContract'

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
]

export function reviewedReleasedTeamDirections(version: string): ReviewedTeamSourceDirection[] {
  if (version !== gameVersion) return []
  return teams.map((team) => ({
    ...team,
    conditionsBySourceId: Object.fromEntries(
      team.sourceRefs.map((source) => [source.id, team.conditions]),
    ),
  }))
}

export const reviewedReleasedTeamOutput: readonly ReviewedTeamOutputModuleEvidence[] = teams.map(
  (team) => ({
    memberIds: team.memberIds,
    classification: 'current_exact_team_review',
    module: {
      ...teamOutputModules.sharpStun,
      executionChannels: ['stun_window'],
      teamFunctions: ['stun', 'support'],
    },
    sourceEvidence: team.sourceRefs.map((source) => ({
      sourceId: source.id,
      sourceVersion: source.sourceVersion,
      contentHash: source.contentHash,
      locator: source.locator ?? source.url,
      text: team.conditions.join(' '),
    })),
  }),
)
