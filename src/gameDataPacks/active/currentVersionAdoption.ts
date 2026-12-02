import { currentScopeManifestActive } from '../currentScopeManifest'
import { currentVersionAdoption33, gameBase33Current } from '../currentVersionAdoption33'
import {
  activeReleaseCatalogEntities,
  activeReleaseCheckedAt,
  activeReleaseOfficialEventUrl,
  activeReleaseOfficialPhaseOneUrl,
  activeReleaseOfficialUpdateUrl,
  activeReleaseProviderManifestSha256,
  activeReleaseSourceDeltaSha256,
  activeReleaseSourceIdentities,
} from './currentReleaseIdentities'
import { createManifest, stableContentHash } from '../types'

const adoptionCore = {
  id: 'current-version-adoption-3.4-phase-i-r1',
  gameVersion: '3.4',
  phase: 'phase_i' as const,
  lifecycle: 'current' as const,
  packageId: 'game-base-3.4.0-current',
  packageVersion: '3.4.0-current.1',
  previousPackageId: gameBase33Current.id,
  previousPackageContentHash: gameBase33Current.contentHash,
  sourceIdentity: {
    provider: 'nanoka' as const,
    providerManifestSha256: activeReleaseProviderManifestSha256,
    deltaSha256: activeReleaseSourceDeltaSha256,
    additions: activeReleaseCatalogEntities.map((entity) => ({
      stableId: entity.id,
      domain: entity.domain,
      sourceId: entity.source.id,
      sourceVersion: entity.source.sourceVersion,
      sourceUrl: entity.source.url,
      rawSha256: entity.source.contentHash,
    })),
    scheduledNotAdopted: activeReleaseSourceIdentities.filter(
      ({ releaseState }) => releaseState === 'scheduled',
    ),
  },
  scopeIdentity: {
    manifestId: currentScopeManifestActive.id,
    contentHash: currentScopeManifestActive.contentHash,
    effectiveAsOf: currentScopeManifestActive.effectiveAsOf,
    coverage: currentScopeManifestActive.coverage,
  },
  legacyFieldAuthority: currentVersionAdoption33.legacyFieldAuthority,
  compatibilityRecovery: {
    policyId: 'incremental-34-compatibility-recovery-v1',
    disabledCapabilityScope: '3.4_precision_only',
    preservesReleasedIdentities: true,
    preservesAccountAndSavedPlans: true,
    previousResults: 'requires_reanalysis' as const,
    capabilityIdentity: {
      provider: 'nanoka' as const,
      providerManifestSha256: activeReleaseProviderManifestSha256,
      deltaSha256: activeReleaseSourceDeltaSha256,
      adoptedStableIds: activeReleaseCatalogEntities.map((entity) => entity.id),
    },
  },
  boundary:
    '截至2026-12-02T11:00:00+08:00，3.4「长日终尽」上半正式采用挽昼、知更鸟、蜃炎梦火、星韵流彩、蛛蜕遗歌（点映返礼）、梦游布、「帕姆」、星之碑与赤翼夜曲，并实装薇薇安/橘福福潜能觉醒、佩洛伊斯M6与凯撒/赛斯反制支援；卡芙卡保留scheduled（2027-01-01下半开放）不提前进入可拥有目录。旧3.1/3.2/3.3字段、哈希与审核保留原来源；current包身份不晋升战斗事件、精准DPS或媒体再分发许可。',
} as const

export const currentVersionAdoptionActive = {
  ...adoptionCore,
  contentHash: stableContentHash(adoptionCore),
} as const

export const gameBaseActiveCurrent = createManifest({
  id: adoptionCore.packageId,
  kind: 'game-base',
  gameVersion: adoptionCore.gameVersion,
  packageVersion: adoptionCore.packageVersion,
  status: 'formal',
  publishedAt: activeReleaseCheckedAt,
  effectiveFrom: currentScopeManifestActive.effectiveAsOf,
  effectiveTo: null,
  sources: [
    ...gameBase33Current.sources,
    ...[
      { label: '3.4 official release scope', url: activeReleaseOfficialUpdateUrl },
      { label: '3.4 Phase I official scope', url: activeReleaseOfficialPhaseOneUrl },
      { label: '3.4 Phase I event scope', url: activeReleaseOfficialEventUrl },
    ].map(({ label, url }) => ({
      label,
      url,
      checkedAt: activeReleaseCheckedAt,
      sourceVersion: '3.4',
      contentHash: null,
      verification: 'official_reference' as const,
    })),
    ...activeReleaseCatalogEntities.map((entity) => ({
      label: entity.source.id,
      url: entity.source.url,
      checkedAt: entity.source.checkedAt,
      sourceVersion: entity.source.sourceVersion,
      contentHash: entity.source.contentHash,
      verification: 'community_reference' as const,
    })),
  ],
  coverage: currentScopeManifestActive.entries.map((entry) => {
    const inherited = gameBase33Current.coverage.find((item) => item.stableId === entry.stableId)
    if (inherited) return inherited
    const addition = activeReleaseCatalogEntities.find((entity) => entity.id === entry.stableId)
    if (!addition) throw new Error(`3.4 adopted scope has no field source: ${entry.stableId}`)
    const rarity =
      addition.fields.rarity === 'S' ||
      addition.fields.rarity === 'A' ||
      addition.fields.rarity === 'B'
        ? addition.fields.rarity
        : null
    return {
      stableId: entry.stableId,
      displayName: entry.displayName,
      status: 'covered' as const,
      note: `目录身份 ${entry.identityEvidence}；数值字段 ${entry.evidence}，不晋升战斗审核。`,
      sourceUrl: addition.source.url,
      sourceVersion: addition.source.sourceVersion,
      sourceCheckedAt: addition.source.checkedAt,
      sourceContentHash: addition.source.contentHash,
      entityType: entry.domain,
      rarity,
      classification: '3.4上半实装目录',
      calculationEligibility: 'excluded' as const,
      releaseAt: entry.releaseAt,
      releaseSourceVersion: '3.4',
    }
  }),
  missing: gameBase33Current.missing,
  changesFromPreviousFormal: [
    '3.4「长日终尽」上半增量采用：新增挽昼、知更鸟（卡芙卡保留scheduled）、蜃炎梦火、星韵流彩、蛛蜕遗歌、梦游布、「帕姆」、星之碑与赤翼夜曲，并更新薇薇安/橘福福潜能、佩洛伊斯M6与凯撒/赛斯反制支援。',
  ],
  migrationNotes: [
    '从3.3下半62人父基线平滑迁移至3.4上半64人/106音擎/43邦布/32盘套，保留所有旧账户、驱动盘、方案、锁定、标签与历史哈希。',
  ],
  rollbackTo: null,
})
