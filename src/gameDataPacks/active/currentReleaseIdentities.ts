import type { GameData31CatalogEntity } from '../gameData31CatalogSources'

export const activeReleaseCheckedAt = '2027-01-01T04:25:42.000Z'
export const activeReleaseScopeEffectiveAsOf = '2027-01-01T04:00:00.000Z'
export const activeReleaseOfficialUpdateUrl = 'https://zzz.mihoyo.com/news/167408'
export const activeReleaseOfficialPhaseOneUrl = 'https://zenless.hoyoverse.com/zh-cn/news/167399'
export const activeReleaseOfficialPhaseTwoUrl = 'https://zenless.hoyoverse.com/zh-cn/news/168538'
export const activeReleaseOfficialEventUrl = 'https://zenless.hoyoverse.com/zh-cn/news/167400'
export const activeReleaseProviderManifestSha256 =
  'a9f9d799d61f1b356b40fca07517109093f65b4c96ecc8020831fa63c7e8c741'
export const activeReleaseSourceDeltaSha256 =
  'b6729431886f8c8a293f4b4a796e90d3a55f2341b69a09f6215c258b67b148c1'

export type ActiveReleaseSourceIdentity = Readonly<{
  stableId: string
  gameId: string
  domain: 'agent' | 'wengine' | 'bangboo' | 'drive_disc_set'
  displayName: string
  releaseState: 'released' | 'scheduled'
  releaseAt: string
  rawSha256: string
  rarity: 'S' | 'A' | 'B' | null
  specialty?: string | null
  attribute?: string | null
  faction?: string | null
  factionSourceKey?: string | null
  signatureAgentId?: string | null
  baseStatKey?: 'atk' | 'def'
  rawBaseStatValue?: number
  secondaryStatKey?: string
  rawSecondaryStatValue?: number
  sourceRawSecondaryStatValue?: number
  sourceSecondaryStatDivisor?: number
}>

/** Phase II retains the verified 3.4 numeric snapshot. The live Kafka file
 * adds only live2_d, outside the game-data projection. */
export const activeReleaseSourceIdentities: readonly ActiveReleaseSourceIdentity[] = Object.freeze([
  {
    stableId: 'agent-sunbringer',
    gameId: '1601',
    domain: 'agent',
    displayName: '挽昼',
    releaseState: 'released',
    releaseAt: '2026-12-02T03:00:00.000Z',
    rawSha256: '59cb879dab01a3d143d08f8106186d845000c158cf34aa7e242ac9a4b978f0d1',
    rarity: 'S',
    specialty: 'armorer',
    attribute: 'blazeforge',
    faction: '罗斯凯利法',
    factionSourceKey: 'nanoka:camp:16',
  },
  {
    stableId: 'agent-robin',
    gameId: '1661',
    domain: 'agent',
    displayName: '知更鸟',
    releaseState: 'released',
    releaseAt: '2026-12-02T03:00:00.000Z',
    rawSha256: '55c8abc0f77b2d65ea02d250db4d3b274379179cdec629f8bd675db6e9f44065',
    rarity: 'S',
    specialty: 'defense',
    attribute: 'ether',
    faction: '未明界域',
    factionSourceKey: 'nanoka:camp:18',
  },
  {
    stableId: 'agent-kafka',
    gameId: '1651',
    domain: 'agent',
    displayName: '卡芙卡',
    releaseState: 'released',
    releaseAt: '2027-01-01T04:00:00.000Z',
    rawSha256: '5eae42d3593583cdfa31a41a94c7beb1784cd4a9de344bfe7cc839b36e9827b9',
    rarity: 'S',
    specialty: 'anomaly',
    attribute: 'electric',
    faction: '未明界域',
    factionSourceKey: 'nanoka:camp:18',
  },
  {
    stableId: 'wengine-14160',
    gameId: '14160',
    domain: 'wengine',
    displayName: '蜃炎梦火',
    releaseState: 'released',
    releaseAt: '2026-12-02T03:00:00.000Z',
    rawSha256: '9b4c98a5928912aace1a56d845d6054655546430b06d11a168ddde8b1d2446e5',
    rarity: 'S',
    specialty: 'armorer',
    signatureAgentId: 'agent-sunbringer',
    baseStatKey: 'def',
    rawBaseStatValue: 30,
    secondaryStatKey: 'def_',
    rawSecondaryStatValue: 0.192,
    sourceRawSecondaryStatValue: 1920,
    sourceSecondaryStatDivisor: 10000,
  },
  {
    stableId: 'wengine-14166',
    gameId: '14166',
    domain: 'wengine',
    displayName: '星韵流彩',
    releaseState: 'released',
    releaseAt: '2026-12-02T03:00:00.000Z',
    rawSha256: 'e7db06fa03d11b65bf3c5e32eeb27089ddc17b89b1824023bdc655371b9b1d5d',
    rarity: 'S',
    specialty: 'defense',
    signatureAgentId: 'agent-robin',
    baseStatKey: 'atk',
    rawBaseStatValue: 48,
    secondaryStatKey: 'hp_',
    rawSecondaryStatValue: 0.12,
    sourceRawSecondaryStatValue: 1200,
    sourceSecondaryStatDivisor: 10000,
  },
  {
    stableId: 'wengine-14165',
    gameId: '14165',
    domain: 'wengine',
    displayName: '蛛蜕遗歌',
    releaseState: 'released',
    releaseAt: '2026-12-02T03:00:00.000Z',
    rawSha256: 'c6f1604e66e77ef5ca1133e3fac68e521acbb67b4ad51d4f6773a281bbb73b7b',
    rarity: 'S',
    specialty: 'anomaly',
    signatureAgentId: 'agent-kafka',
    baseStatKey: 'atk',
    rawBaseStatValue: 48,
    secondaryStatKey: 'enerRegen_',
    rawSecondaryStatValue: 0.24,
    sourceRawSecondaryStatValue: 2400,
    sourceSecondaryStatDivisor: 10000,
  },
  {
    stableId: 'bangboo-sleepwalkerboo',
    gameId: '54024',
    domain: 'bangboo',
    displayName: '梦游布',
    releaseState: 'released',
    releaseAt: '2026-12-02T03:00:00.000Z',
    rawSha256: '3d25c59265ccb27448a63c9194e59b6703a61e6904368f60b5084babcf9e4bb5',
    rarity: 'S',
  },
  {
    stableId: 'bangboo-pom-pom',
    gameId: '54025',
    domain: 'bangboo',
    displayName: '「帕姆」',
    releaseState: 'released',
    releaseAt: '2026-12-02T03:00:00.000Z',
    rawSha256: '970aec335e5badad0e127cd728454403df3dea315f932ab7e1091f464397b9e2',
    rarity: 'A',
  },
  {
    stableId: 'set-34300',
    gameId: '34300',
    domain: 'drive_disc_set',
    displayName: '星之碑',
    releaseState: 'released',
    releaseAt: '2026-12-02T03:00:00.000Z',
    rawSha256: '31c45c0a52d03130f4a6850f9697e9f27a441d8989b4c7cb85b820b8708a7ed2',
    rarity: null,
  },
  {
    stableId: 'set-34400',
    gameId: '34400',
    domain: 'drive_disc_set',
    displayName: '赤翼夜曲',
    releaseState: 'released',
    releaseAt: '2026-12-02T03:00:00.000Z',
    rawSha256: 'bf12d0b3a985421fc43ffed57fc8243b4115f22d1b5761e2b31dd9fc58279106',
    rarity: null,
  },
])

export function activeReleaseNumericSourceUrl(
  domain: ActiveReleaseSourceIdentity['domain'],
  id: string,
) {
  const seg =
    domain === 'agent'
      ? 'character'
      : domain === 'wengine'
        ? 'weapon'
        : domain === 'drive_disc_set'
          ? 'equipment'
          : 'bangboo'
  return `https://static.nanoka.cc/zzz/3.4/zh/${seg}/${id}.json`
}

export const activeReleaseCatalogEntities: GameData31CatalogEntity[] = activeReleaseSourceIdentities
  .filter((identity) => identity.releaseState === 'released')
  .map((identity) => {
    const url = activeReleaseNumericSourceUrl(identity.domain, identity.gameId)
    return {
      id: identity.stableId,
      domain: identity.domain,
      displayName: identity.displayName,
      identity: {
        kind: 'game_evidence',
        projectStableId: identity.stableId,
        gameStableId: identity.gameId,
        sourceLocator: `${url}#sha256=${identity.rawSha256}`,
      },
      status: 'candidate',
      fields: {
        ...(identity.rarity ? { rarity: identity.rarity } : {}),
        ...(identity.specialty ? { specialty: identity.specialty } : {}),
        ...(identity.attribute ? { attribute: identity.attribute } : {}),
        ...(identity.faction ? { faction: identity.faction } : {}),
        ...(identity.factionSourceKey ? { factionSourceKey: identity.factionSourceKey } : {}),
        ...(identity.signatureAgentId ? { signatureAgentId: identity.signatureAgentId } : {}),
        ...(identity.baseStatKey ? { baseStatKey: identity.baseStatKey } : {}),
        ...(identity.rawBaseStatValue !== undefined
          ? { rawBaseStatValue: identity.rawBaseStatValue }
          : {}),
        ...(identity.secondaryStatKey ? { secondaryStatKey: identity.secondaryStatKey } : {}),
        ...(identity.rawSecondaryStatValue !== undefined
          ? { rawSecondaryStatValue: identity.rawSecondaryStatValue }
          : {}),
        ...(identity.sourceRawSecondaryStatValue !== undefined
          ? { sourceRawSecondaryStatValue: identity.sourceRawSecondaryStatValue }
          : {}),
        ...(identity.sourceSecondaryStatDivisor !== undefined
          ? { sourceSecondaryStatDivisor: identity.sourceSecondaryStatDivisor }
          : {}),
        releasePhase: identity.stableId === 'agent-kafka' ? 'phase_2' : 'phase_1',
        releaseAt: identity.releaseAt,
        officialScopeUrl:
          identity.stableId === 'agent-kafka'
            ? activeReleaseOfficialPhaseTwoUrl
            : activeReleaseOfficialUpdateUrl,
        evidenceGameVersion: '3.4',
        numericSourceProvider: 'nanoka',
        upstreamRawSha256: identity.rawSha256,
        providerManifestSha256: activeReleaseProviderManifestSha256,
      },
      source: {
        id: `nanoka-3.4-${identity.domain}-${identity.gameId}`,
        url,
        sourceVersion: '3.4',
        checkedAt: activeReleaseCheckedAt,
        contentHash: identity.rawSha256,
        licenseBoundary:
          'Nanoka 3.4 live 派生的最小结构化字段；官方公告闭合 3.4 发行与可获取身份；未确认媒体再分发许可，不复制正文或媒体进入公开构建，不晋升 Formal 或精准 DPS。',
      },
      gaps: ['目录与图鉴存在不代表账户拥有；战斗事件、社区配装共识与 BOX 实算由独立合同准入。'],
    }
  })
