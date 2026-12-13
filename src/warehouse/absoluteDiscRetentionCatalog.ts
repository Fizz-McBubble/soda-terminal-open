import { currentAgentDirectory } from '../assault/catalog'
import { driveDiscData } from '../data/gameData'
import type { DriveDisc } from '../domain/schemas'
import {
  candidateSetPlansForConstraint,
  getCandidateWarehouseConstraint,
  type CandidateWarehouseConstraint,
} from '../gameDataPacks/candidateWarehouseConstraints'
import {
  candidateSetIdsInSourceOrder,
  compileCandidateSetPlans,
} from '../gameDataPacks/candidateSetPlans'
import type { CandidateSetPlan } from '../gameDataPacks/candidateSetPlans'
import { currentDriveDiscFormulaCatalog } from '../gameDataPacks/currentDriveDiscFormulaCatalog'
import { currentAssetCatalog } from '../gameDataPacks/currentAssetCatalog'
import { currentVersionProjection } from '../gameDataPacks/currentVersionProjection'
import { reviewedReferenceSupportContinuity32 } from '../gameDataPacks/reviewedReferenceSupportContinuity32'
import { resolveCurrentReleasedIdentity } from '../gameDataPacks/currentReleasedIdentityMap'
import { getReviewedMainStatAlternativeScope } from '../gameDataPacks/reviewedMainStatAlternativeScopes'
import { reviewedTeamDiscDirections } from '../gameDataPacks/reviewedTeamDiscConditions'
import { stableContentHash } from '../gameDataPacks/types'
import { reviewedPlayerDiscAlternative } from '../gameDataPacks/reviewedPlayerDiscAlternatives'
import {
  buildRetentionProfile,
  reserveAlternativeSets,
  retentionConstraintSources,
} from './absoluteDiscRetentionProfile'
import { warehouseInvestmentBranchKey } from './warehouseInvestmentBranch'
import { retentionWeightParameters, retentionWeightPolicyId } from './absoluteDiscRetentionWeights'
import type {
  Catalog,
  Disc,
  Profile,
  QualityPolicy,
  CoverageGap,
} from './absoluteDiscRetentionKernel'

const policyVersion = 'absolute-disc-retention-3.2-stage-r6-quality-dependency-lifecycle'
const calibratedCutoffs = {
  cleanupBelow: 48,
  keepFrom: 60,
  premiumFrom: 67,
} as const
const calibratedRarities = ['S'] as const

const released = currentAgentDirectory.filter(
  (entry) => entry.releaseState === 'released' && entry.accountOwnable,
)
const releasedAgentIds = [
  ...new Set(released.map((entry) => resolveCurrentReleasedIdentity(entry.id))),
]

function primaryOnly(
  primarySetIds: readonly string[],
  sourceText: string,
): NonNullable<Profile['branchSetPlan']> {
  return {
    pattern: '4+unconfirmed',
    primarySetIds,
    secondarySetIds: [],
    sourceText,
    purpose: 'conditional',
  }
}

function buildProfiles() {
  const profiles: Profile[] = []
  const investmentBranchByProfileId = new Map<string, string>()
  const missingAgentIds: string[] = []
  const unresolvedBranchIds: string[] = []
  const coverageGaps: CoverageGap[] = []
  for (const agentId of releasedAgentIds) {
    const base = getCandidateWarehouseConstraint(agentId)
    if (!base) {
      missingAgentIds.push(agentId)
      coverageGaps.push({
        agentId,
        field: `profiles.${agentId}`,
        detail: '该已发布角色缺少已审阅的构筑方向，无法证明与此盘无关。',
        sourceIds: [],
      })
      continue
    }
    if (base.status !== 'candidate') {
      missingAgentIds.push(agentId)
      coverageGaps.push({
        agentId,
        field: `profiles.${agentId}`,
        detail: '角色攻略分支未闭合。',
        sourceIds: retentionConstraintSources(base),
      })
    }
    const plans = candidateSetPlansForConstraint(base)
    if (!plans.length) profiles.push(buildRetentionProfile(base, 'two-piece-only', [], 'valid'))
    else
      plans.forEach((plan, index) => {
        const entry = buildRetentionProfile(
          base,
          `base-${index}:${stableContentHash(plan).slice(0, 10)}`,
          plan.pattern === '4+2' ? plan.primarySetIds : [],
          plan.condition || (plan.purpose && plan.purpose !== 'recommended')
            ? 'conditional'
            : 'valid',
          plan.condition ??
            (plan.purpose && plan.purpose !== 'recommended'
              ? `来源构筑用途：${plan.purpose}`
              : undefined),
          'valid',
          plan,
        )
        profiles.push(entry)
        investmentBranchByProfileId.set(
          entry.id,
          warehouseInvestmentBranchKey(agentId, 'base', plan),
        )
      })
    // Investment still requires a branch that can be selected by the solver.
    const alternative = reviewedPlayerDiscAlternative(base)
    if (alternative) {
      profiles.push(
        buildRetentionProfile(
          {
            ...base,
            setIds: [...base.setIds, ...alternative.plan.secondarySetIds],
            setPlans: [alternative.plan],
            sources: [...base.sources, ...alternative.sources],
          },
          alternative.id,
          alternative.plan.primarySetIds,
          'valid',
          undefined,
          'valid',
          alternative.plan,
        ),
      )
    }

    for (const [index, alternative] of (base.mainStatAlternatives ?? []).entries()) {
      const branch = {
        ...base,
        mainStats: {
          ...base.mainStats,
          [alternative.slot]: [...alternative.stats],
        },
        sources: [...base.sources, alternative.source],
      } satisfies CandidateWarehouseConstraint
      const scope = getReviewedMainStatAlternativeScope(alternative.source.id)
      const mainOnly = scope && !scope.secondarySetIds ? scope.primarySetIds : undefined
      const explicitlySourcedPlans = compileCandidateSetPlans([alternative.condition])
      const alternativePlans = explicitlySourcedPlans.length ? explicitlySourcedPlans : [undefined]
      for (const [planIndex, plan] of alternativePlans.entries())
        profiles.push({
          ...buildRetentionProfile(
            branch,
            `main-alt-${index}:${alternative.purpose}${plan ? `:${planIndex}` : ''}`,
            plan?.pattern === '4+2' ? plan.primarySetIds : [...(mainOnly ?? [])],
            'conditional',
            alternative.condition ?? `来源主词替代用途：${alternative.purpose}`,
            'conditional',
            plan,
          ),
          ...(!plan && mainOnly?.length
            ? { branchSetPlan: primaryOnly(mainOnly, alternative.condition) }
            : {}),
          restrictedSlots: [Number(alternative.slot)],
        })
    }
    for (const [index, direction] of (base.unresolvedSetDirections ?? []).entries()) {
      const setIds = candidateSetIdsInSourceOrder(direction)
      const fourPieceIds = /4\s*件/.test(direction)
        ? setIds.length === 1
          ? setIds
          : /时使用/.test(direction)
            ? setIds.slice(-1)
            : []
        : []
      if (!setIds.length || (/4\s*件/.test(direction) && !fourPieceIds.length)) {
        unresolvedBranchIds.push(`${agentId}:${index}`)
        coverageGaps.push({
          agentId,
          field: `branches.${agentId}.${index}`,
          detail: direction,
          ...(setIds.length ? { setIds } : {}),
          sourceIds: retentionConstraintSources(base),
        })
        continue
      }
      // A named conditional two-piece can replace the secondary of a single
      // sourced four-piece plan; retain its condition and never invent a main.
      const basePrimary = [
        ...new Set(
          plans.filter((plan) => plan.pattern === '4+2').flatMap((plan) => plan.primarySetIds),
        ),
      ]
      const conditionalPlan: CandidateSetPlan | undefined =
        /2\s*件/.test(direction) &&
        !/4\s*件/.test(direction) &&
        setIds.length === 1 &&
        basePrimary.length === 1 &&
        basePrimary[0] !== setIds[0]
          ? {
              pattern: '4+2',
              primarySetIds: basePrimary,
              secondarySetIds: setIds,
              sourceText: direction,
              purpose: 'conditional',
            }
          : undefined
      const conditionalProfile = buildRetentionProfile(
        base,
        `condition-${index}:${stableContentHash(direction).slice(0, 10)}`,
        conditionalPlan?.primarySetIds ?? fourPieceIds,
        'conditional',
        direction,
        'valid',
        conditionalPlan,
      )
      profiles.push(
        !conditionalPlan && fourPieceIds.length === 1
          ? { ...conditionalProfile, branchSetPlan: primaryOnly(fourPieceIds, direction) }
          : conditionalProfile,
      )
    }
    for (const direction of reviewedTeamDiscDirections.filter(
      (row) => resolveCurrentReleasedIdentity(row.agentId) === agentId,
    )) {
      const branch = {
        ...base,
        mainStats: { ...base.mainStats, ...direction.mainStats },
        subStatWeights: direction.subStatWeights ?? base.subStatWeights,
        sources: [
          ...base.sources,
          ...(direction.additionalSources ?? []),
          {
            id: `reviewed-team-disc-${direction.id}`,
            contentHash: direction.source.contentHash,
            url: direction.source.url,
            checkedAt: direction.source.localReviewedAt ?? '2026-09-28T00:00:00.000Z',
            sourceVersion: direction.source.sourceVersion,
            licenseBoundary: direction.boundary,
            verified: true,
          },
        ],
      } satisfies CandidateWarehouseConstraint
      const entry = buildRetentionProfile(
        branch,
        `reviewed-${direction.id}`,
        direction.setPlan.pattern === '4+2' ? direction.setPlan.primarySetIds : [],
        'conditional',
        direction.source.locator.text,
        direction.mainStats ? 'conditional' : 'valid',
        undefined,
        direction.setPlan,
      )
      profiles.push(entry)
      investmentBranchByProfileId.set(
        entry.id,
        warehouseInvestmentBranchKey(agentId, direction.id, direction.setPlan),
      )
    }
  }
  return {
    profiles: reserveAlternativeSets(profiles),
    missingAgentIds,
    unresolvedBranchIds,
    coverageGaps,
    investmentBranchByProfileId,
  }
}

const built = buildProfiles()
export const warehouseInvestmentBranchByProfileId: ReadonlyMap<string, string> =
  built.investmentBranchByProfileId

const rules = driveDiscData?.rules
// Locked upstream consts/disc.ts: discSubstatRollData. Lower rarity spends more
// enhancement nodes unlocking lines; it must not inherit S-rarity's 3/4-line start.
const initialLineCountsByRarity = { B: [1, 2], A: [2, 3], S: [3, 4] }
const rarities = Object.fromEntries(
  (['B', 'A', 'S'] as const).map((rarity) => [
    rarity,
    {
      maxLevel: rules?.maxLevelByRarity[rarity] ?? 0,
      initialLineCounts: initialLineCountsByRarity[rarity],
      steps: Object.fromEntries(
        (rules?.subStatStepsByRarity[rarity] ?? []).map((row) => [row.stat, row.baseValue]),
      ),
    },
  ]),
)

const catalog: Catalog = {
  rules: {
    sourceIds: [
      ...(driveDiscData?.sources ?? []).map((source) => source.id),
      `genshin-optimizer:${currentDriveDiscFormulaCatalog.generatedFrom.commit}:libs/zzz/consts/src/disc.ts:discSubstatRollData`,
    ],
    standardRarity: 'S',
    enhancementInterval: 3,
    maxSubStats: 4,
    mainStatsBySlot: rules?.mainStatsBySlot ?? {},
    rarities,
  },
  sets: currentDriveDiscFormulaCatalog.items.map((item) => ({
    id: item.stableId,
    verified: true,
    sourceIds: [
      `${currentDriveDiscFormulaCatalog.generatedFrom.repository}:${currentDriveDiscFormulaCatalog.generatedFrom.commit}:${item.gameId}`,
    ],
    twoPieceEffects: item.twoPieceModifiers,
  })),
  profiles: built.profiles,
  releasedAgentIds,
  factsGameVersion: currentAssetCatalog.gameVersion,
  assessmentGameVersion: currentVersionProjection.gameVersion,
  versionIdentity: {
    analysisTargetVersion: currentVersionProjection.gameVersion,
    policyCalibrationVersion: '3.1',
    sourceOriginalVersions: [
      ...new Set([
        ...releasedAgentIds.flatMap((id) => {
          const constraint = getCandidateWarehouseConstraint(id)
          return constraint
            ? [constraint.gameVersion, ...constraint.sources.map((source) => source.sourceVersion)]
            : []
        }),
        ...reviewedTeamDiscDirections.map((direction) => direction.source.sourceVersion),
      ]),
    ],
    adoption: {
      id: currentVersionProjection.adoptionId,
      contentHash: currentVersionProjection.adoptionContentHash,
      targetVersion: currentVersionProjection.gameVersion,
      sourceCommit: currentVersionProjection.sourceCommit,
      sourceIdentity: currentVersionProjection.adoptionSourceIdentity,
      scopeContentHash: currentVersionProjection.scopeContentHash,
      referenceContinuityId: reviewedReferenceSupportContinuity32.id,
      referenceReviewVersion: reviewedReferenceSupportContinuity32.sourceReviewVersion,
    },
  },
  reviewedUseScope: `${currentVersionProjection.gameVersion}:released-source-backed-guide-and-mechanic-reserve-objectives:r4:${currentVersionProjection.adoptionId}#${currentVersionProjection.adoptionContentHash}`,
  coverageGaps: built.coverageGaps,
  branchCoverageComplete:
    built.missingAgentIds.length === 0 &&
    built.unresolvedBranchIds.length === 0 &&
    releasedAgentIds.every((id) =>
      built.profiles.some((item) => item.agentId === id && item.verified),
    ),
}

/** Frozen policy identity includes the live branch, set-effect and game-rule inputs. */
export function hashAbsoluteDiscRetentionCatalog(input: Catalog) {
  return stableContentHash({
    profiles: input.profiles,
    sets: input.sets,
    rules: input.rules,
    releasedAgentIds: input.releasedAgentIds,
    coverageGaps: input.coverageGaps,
    reviewedUseScope: input.reviewedUseScope,
    versionIdentity: input.versionIdentity,
    weightPolicy: {
      id: retentionWeightPolicyId,
      parameters: retentionWeightParameters,
    },
    factsVersion: input.factsGameVersion,
    assessmentVersion: input.assessmentGameVersion,
    sourceVersions: [
      currentAssetCatalog.gameVersion,
      driveDiscData?.dataVersion,
      currentDriveDiscFormulaCatalog.gameVersion,
    ],
  })
}
export const absoluteDiscRetentionCatalogHash = hashAbsoluteDiscRetentionCatalog(catalog)

/**
 * The S-rarity cutoffs support the current product retention decision flow.
 * They are not player-population pass or percentile evidence. A/B discs are
 * outside the current analysis scope.
 */
export const absoluteDiscRetentionPolicy: QualityPolicy = {
  id: `${policyVersion}:${absoluteDiscRetentionCatalogHash}`,
  calibration: 'approved',
  calibratedRarities,
  investment: {
    id: 'source-goal-stage-investment-r1',
    calibration: 'approved',
    meaningfulWeightFrom: 0.5,
    leftSlotMinimumLines: 2,
    rightSlotMinimumLines: 1,
    minimumCoreLines: 1,
    growthTarget: 'keepFrom',
    progressFloorBySpentNode: {
      '0': 0,
      '1': 0.25,
      '2': 0.45,
      '3': 0.65,
      '4': 0.85,
      '5': 1,
    },
  },
  byProfile: Object.fromEntries(
    catalog.profiles.map((item) => [
      item.id,
      Object.fromEntries([1, 2, 3, 4, 5, 6].map((slot) => [String(slot), calibratedCutoffs])),
    ]),
  ),
}

export const absoluteDiscRetentionCatalog = catalog
export const absoluteDiscRetentionCoverage = {
  releasedAgentCount: releasedAgentIds.length,
  profileCount: built.profiles.length,
  missingAgentIds: built.missingAgentIds,
  unresolvedBranchIds: built.unresolvedBranchIds,
  complete: catalog.branchCoverageComplete,
} as const

export function toAbsoluteRetentionDisc(disc: DriveDisc): Disc {
  return {
    id: disc.id,
    setId: disc.setId,
    slot: disc.slot,
    rarity: disc.rarity ?? 'unknown',
    level: disc.level,
    mainStat: disc.mainStat,
    subStats: disc.subStats,
  }
}
