import {
  gameData33CatalogCheckedAt,
  gameData33OfficialPhaseOneUrl,
  gameData33OfficialPhaseTwoUrl,
  gameData33OfficialUpdateUrl,
  gameData33SourceIdentities,
} from '../domain/releasedIdentitySource33.ts'
import {
  activeReleaseCheckedAt,
  activeReleaseOfficialEventUrl,
  activeReleaseOfficialPhaseOneUrl,
  activeReleaseOfficialPhaseTwoUrl,
  activeReleaseOfficialUpdateUrl,
  activeReleaseSourceIdentities,
} from './active/currentReleaseIdentities.ts'

export const currentReleasedIdentitySourceRegistry = {
  schema: 'soda-released-identity-source-registry/v1',
  gameVersion: '3.4' as string,
  sources: [
    {
      id: 'official-3.4-phase-ii-2027-01-01',
      url: activeReleaseOfficialPhaseTwoUrl,
      sourceVersion: '3.4',
      publishedAt: '2026-12-30',
      checkedAt: activeReleaseCheckedAt,
      contentHash: null,
      stableIds: ['agent-kafka'],
      boundary: '3.4下半卡芙卡自国服时间2027年1月1日12时开放。账户拥有和机制证据独立核对。',
    },
    {
      id: 'official-3.4-update-2026-12-02',
      url: activeReleaseOfficialUpdateUrl,
      sourceVersion: '3.4',
      publishedAt: '2026-12-02',
      checkedAt: activeReleaseCheckedAt,
      contentHash: null,
      stableIds: activeReleaseSourceIdentities.map((identity) => identity.stableId),
      boundary:
        '官方公告闭合3.4「长日终尽」上半（2026-12-02）发行与可获取身份，并明确卡芙卡为2027-01-01下半开放；不据发行身份推导账户拥有、Formal或媒体许可。',
    },
    {
      id: 'official-3.4-phase-i-2026-12-02',
      url: activeReleaseOfficialPhaseOneUrl,
      sourceVersion: '3.4',
      publishedAt: '2026-12-02',
      checkedAt: activeReleaseCheckedAt,
      contentHash: null,
      stableIds: [
        'agent-sunbringer',
        'agent-robin',
        'wengine-14160',
        'wengine-14166',
        'bangboo-sleepwalkerboo',
        'set-34300',
        'set-34400',
      ],
      boundary:
        '3.4上半挽昼、知更鸟、蜃炎梦火、星韵流彩、梦游布与双新盘套（星之碑/赤翼夜曲）已开放；不据发行身份推导数值、账户拥有、Formal或媒体许可。',
    },
    {
      id: 'official-3.4-event-2026-12-02',
      url: activeReleaseOfficialEventUrl,
      sourceVersion: '3.4',
      publishedAt: '2026-12-02',
      checkedAt: activeReleaseCheckedAt,
      contentHash: null,
      stableIds: ['agent-robin', 'wengine-14165', 'bangboo-pom-pom'],
      boundary:
        '3.4上半限时活动开放知更鸟登录即送、点映返礼自选蛛蜕遗歌及戏梦不知归处免费帕姆；不推导账户拥有或媒体许可。',
    },
    {
      id: 'official-3.3-update-2026-10-21',
      url: gameData33OfficialUpdateUrl,
      sourceVersion: '3.3',
      publishedAt: '2026-10-21',
      checkedAt: gameData33CatalogCheckedAt,
      contentHash: null,
      stableIds: gameData33SourceIdentities.map((identity) => identity.stableId),
      boundary:
        '官方仅闭合3.3发行身份与具名时间；网页壳或本地摘录哈希不是公告正文哈希，未来对象不进入采用目录。',
    },
    {
      id: 'official-3.3-phase-i-2026-10-21',
      url: gameData33OfficialPhaseOneUrl,
      sourceVersion: '3.3',
      publishedAt: '2026-10-21',
      checkedAt: gameData33CatalogCheckedAt,
      contentHash: null,
      stableIds: ['agent-phoenix', 'wengine-14164'],
      boundary: '上半菲欧妮与涅槃初翎已开放；不据发行身份推导数值、账户拥有、Formal或媒体许可。',
    },
    {
      id: 'official-3.3-phase-ii-2026-11-11',
      url: gameData33OfficialPhaseTwoUrl,
      sourceVersion: '3.3',
      publishedAt: '2026-11-11',
      checkedAt: '2026-11-11T04:00:00.000Z',
      contentHash: null,
      stableIds: ['agent-severian', 'wengine-14163'],
      boundary:
        '下半赛维里安与禁罪囚笼已开放（2026-11-11 12:00至12-01 14:59服务器时间，同期复刻诺姆与首席跟班）；不据发行身份推导数值、账户拥有、Formal或媒体许可。',
    },
    {
      id: 'official-3.2-update-2026-09-09',
      url: 'https://zzz.mihoyo.com/news/166026?nav=news%3Fnav%3Dnews',
      sourceVersion: '3.2',
      publishedAt: '2026-09-09',
      checkedAt: '2026-09-30T00:00:00.000Z',
      contentHash: null,
      stableIds: [
        'agent-claret',
        'agent-roxy',
        'wengine-14161',
        'wengine-14162',
        'wengine-13021',
        'wengine-13017',
        'wengine-12016',
      ],
      boundary: '官方公告仅闭合3.2发布范围；数值使用独立锁定来源，未存正文哈希不伪造原文哈希。',
    },
    {
      id: 'official-3.2-phase-ii-2026-09-30',
      url: 'https://zenless.hoyoverse.com/en-us/news/166475?catchSpider=1',
      sourceVersion: '3.2',
      publishedAt: '2026-09-30',
      checkedAt: '2026-09-30T00:00:00.000Z',
      contentHash: null,
      stableIds: ['agent-roxy', 'wengine-14162'],
      boundary: '下半开放2026-09-30 12:00服务器时间；不推导玩家拥有、伤害或精算资格。',
    },
    {
      id: 'official-3.1-update-2026-07-29',
      url: 'https://zenless.hoyoverse.com/zh-cn/news/165414?catchSpider=1',
      sourceVersion: '3.1',
      publishedAt: '2026-07-29',
      checkedAt: '2026-09-04T00:00:00.000Z',
      contentHash: 'E1907C7DE561CEE48E38E38C70E29D4E9B21977C5D6D33177DC18D5AE8911AD2',
      stableIds: [
        'agent-remielle',
        'agent-sigrid',
        'wengine-14158',
        'wengine-14159',
        'bangboo-ariel',
        'set-34100',
        'set-34200',
      ],
      boundary:
        '官方更新公告用于版本、发布和可获取身份；不单独证明攻略排序、运行时热修、账户拥有或 Formal 计算。',
    },
  ],
} as const

export const currentReleasedIdentityMap = {
  schema: 'soda-released-identity-map/v1',
  gameVersion: '3.4' as string,
  cutoff: '2026-12-02',
  entries: [
    ...activeReleaseSourceIdentities.map((identity) => ({
      stableId: identity.stableId,
      aliases: [`candidate-3.4-${identity.stableId}`],
      gameEvidenceId: identity.gameId,
      playerName: identity.displayName,
      releaseState:
        identity.releaseState === 'released' ? ('released' as const) : ('unreleased' as const),
      releaseAt: identity.releaseAt,
      sourceRefs: [
        identity.releaseState === 'released'
          ? identity.stableId === 'agent-kafka'
            ? 'official-3.4-phase-ii-2027-01-01'
            : identity.stableId === 'wengine-14165' || identity.stableId === 'bangboo-pom-pom'
              ? 'official-3.4-event-2026-12-02'
              : 'official-3.4-phase-i-2026-12-02'
          : 'official-3.4-update-2026-12-02',
      ],
      boundary:
        identity.releaseState === 'released'
          ? '3.4已发布身份；Nanoka 3.4 live 数值保持独立来源与 candidate 字段，不推导账户拥有、精准DPS或媒体再分发许可。'
          : '排期身份；明确采用前不进入生产可拥有目录。',
    })),
    ...gameData33SourceIdentities.map((identity) => ({
      stableId: identity.stableId,
      aliases: [`candidate-3.3-${identity.stableId}`],
      gameEvidenceId: identity.gameId,
      playerName: identity.displayName,
      releaseState:
        identity.releaseState === 'released' ? ('released' as const) : ('unreleased' as const),
      releaseAt: identity.releaseAt,
      sourceRefs: [
        identity.releaseState === 'released'
          ? identity.stableId === 'wengine-13022'
            ? 'official-3.3-update-2026-10-21'
            : identity.stableId === 'agent-severian' || identity.stableId === 'wengine-14163'
              ? 'official-3.3-phase-ii-2026-11-11'
              : 'official-3.3-phase-i-2026-10-21'
          : 'official-3.3-update-2026-10-21',
      ],
      boundary:
        identity.releaseState === 'released'
          ? '已发布身份；Nanoka数值保持独立来源与candidate字段，不推导账户拥有或精算资格。'
          : '仅保存未来发行身份和完整时间；明确采用前不进入生产目录或账户可拥有集合。',
    })),
    {
      stableId: 'agent-claret',
      aliases: ['candidate-3.2-agent-claret'],
      gameEvidenceId: '1611',
      playerName: '克拉蕾',
      releaseState: 'released',
      releaseAt: '2026-09-09',
      sourceRefs: ['official-3.2-update-2026-09-09'],
      boundary: '稳定身份、锋御特性和发布范围已核验；精算按能力与具名上下文分别准入。',
    },
    {
      stableId: 'agent-roxy',
      aliases: ['candidate-3.2-agent-roxy'],
      gameEvidenceId: '1621',
      playerName: '洛克茜',
      releaseState: 'released',
      releaseAt: '2026-09-30',
      sourceRefs: ['official-3.2-phase-ii-2026-09-30'],
      boundary: '稳定身份和下半开放时间已核验；数值与固定循环精算资格分别核验。',
    },
    ...[
      ['14161', '猩红渴望', '2026-09-09'],
      ['14162', '绯月银棺', '2026-09-30'],
      ['13021', '血髓秘匣', '2026-09-09'],
      ['13017', '喵运当头', '2026-09-09'],
      ['12016', '「月相」-弦', '2026-09-09'],
    ].map(([id, playerName, releaseAt]) => ({
      stableId: `wengine-${id}`,
      aliases: [`candidate-3.2-wengine-${id}`],
      gameEvidenceId: id,
      playerName,
      releaseState: 'released' as const,
      releaseAt,
      sourceRefs: [
        id === '14162' ? 'official-3.2-phase-ii-2026-09-30' : 'official-3.2-update-2026-09-09',
      ],
      boundary: '发布身份与锁定上游相交核验；基础属性保留atk/def类型，效果与触发条件独立准入。',
    })),
    {
      stableId: 'agent-remielle',
      aliases: ['candidate-3.1-agent-remielle'],
      gameEvidenceId: '1581',
      playerName: '蕾米埃尔·丹',
      releaseState: 'released',
      releaseAt: '2026-07-29',
      sourceRefs: ['official-3.1-update-2026-07-29'],
      boundary:
        '稳定项目身份与 released 状态已闭合；gameEvidenceId 和全部战斗/养成字段继续服从各自 Candidate/Formal 门。',
    },
    {
      stableId: 'agent-sigrid',
      aliases: ['candidate-3.1-agent-sigrid'],
      gameEvidenceId: '1591',
      playerName: '希格莉德·德拉叙尔',
      releaseState: 'released',
      releaseAt: '2026-08-19',
      sourceRefs: ['official-3.1-update-2026-07-29', 'game-evidence-3.1-sigrid-1591'],
      boundary:
        '3.1 Phase II 稳定项目身份与 released 状态已闭合；战斗、构筑和精确伤害字段继续服从 Candidate/Formal 门。',
    },
    {
      stableId: 'wengine-14158',
      aliases: ['candidate-3.1-wengine-ode-of-resurrected-wings'],
      gameEvidenceId: '14158',
      playerName: '空羽复归之诗',
      releaseState: 'released',
      releaseAt: '2026-07-29',
      sourceRefs: ['official-3.1-update-2026-07-29'],
      boundary:
        '官方3.1更新公告闭合身份、上线和可获取状态；精炼、被动数值与触发条件仍按独立字段来源准入。',
    },
    {
      stableId: 'wengine-14159',
      aliases: ['candidate-3.1-wengine-knights-extolment'],
      gameEvidenceId: '14159',
      playerName: '骁骑礼赞',
      releaseState: 'released',
      releaseAt: '2026-08-19',
      sourceRefs: ['official-3.1-update-2026-07-29', 'game-evidence-3.1-wengine-14159'],
      boundary:
        '3.1 Phase II 发布、强攻类型与稳定 ID 已闭合；数值和被动来自锁定上游与公开结构化页，保持 Candidate，正式素材仍须独立补齐。',
    },
    {
      stableId: 'bangboo-ariel',
      aliases: [],
      gameEvidenceId: '54023',
      playerName: '艾瑞儿',
      releaseState: 'released',
      releaseAt: '2026-07-29',
      sourceRefs: ['official-3.1-update-2026-07-29', 'game-evidence-3.1-ariel-54023'],
      boundary:
        '3.1 更新公告闭合可获取与 released 状态；主动技、连携倍率和循环频率继续服从 Candidate/Formal 门。',
    },
    {
      stableId: 'set-34100',
      aliases: ['candidate-3.1-drive-disc-feathered-fate'],
      gameEvidenceId: '34100',
      playerName: '谶羽之誓',
      releaseState: 'released',
      releaseAt: '2026-07-29',
      sourceRefs: ['official-3.1-update-2026-07-29', 'game-evidence-3.1-drive-disc-34100'],
      boundary:
        '官方 3.1 更新公告闭合可获取与 released 状态；套装效果数值与本地化映射继续服从 Candidate/Formal 门。',
    },
    {
      stableId: 'set-34200',
      aliases: ['candidate-3.1-drive-disc-thorned-rose'],
      gameEvidenceId: '34200',
      playerName: '荆棘玫瑰',
      releaseState: 'released',
      releaseAt: '2026-07-29',
      sourceRefs: ['official-3.1-update-2026-07-29', 'game-evidence-3.1-drive-disc-34200'],
      boundary:
        '官方 3.1 更新公告闭合可获取与 released 状态；套装效果数值与本地化映射继续服从 Candidate/Formal 门。',
    },
  ],
} as const

export function getCurrentReleasedIdentity(identity: string) {
  return (
    currentReleasedIdentityMap.entries.find(
      (entry) =>
        entry.stableId === identity || (entry.aliases as readonly string[]).includes(identity),
    ) ?? null
  )
}

export function resolveCurrentReleasedIdentity(identity: string) {
  return getCurrentReleasedIdentity(identity)?.stableId ?? identity
}

/** Registry announcements may cover more IDs than this map; mapped IDs must cite matching coverage. */
export function findReleasedIdentityRegistryMismatches(
  identities: readonly { stableId: string; sourceRefs: readonly string[] }[],
  sources: readonly { id: string; stableIds: readonly string[] }[],
) {
  const sourceById = new Map(sources.map((source) => [source.id, source]))
  return identities
    .filter((identity) => identity.sourceRefs.some((ref) => ref.startsWith('official-')))
    .filter(
      (identity) =>
        !identity.sourceRefs.some((ref) =>
          sourceById.get(ref)?.stableIds.includes(identity.stableId),
        ),
    )
    .map((identity) => identity.stableId)
}

/** Every explicitly announced agent ID needs a stable identity mapping; other domains may be supersets. */
export function findUnmappedAnnouncedAgentIds(
  identities: readonly { stableId: string }[],
  sources: readonly { stableIds: readonly string[] }[],
) {
  const mappedIds = new Set(identities.map((identity) => identity.stableId))
  return [...new Set(sources.flatMap((source) => source.stableIds))]
    .filter((stableId) => stableId.startsWith('agent-') && !mappedIds.has(stableId))
    .sort()
}
