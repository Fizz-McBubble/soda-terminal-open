import type { BuildProfile, DriveDisc, StatKey } from '../domain/schemas'
import type { AgentDiscProfile } from '../assault/engine'
import { contentHash } from '../evaluation/contentHash'
import { isAllowedMainStat } from './buildKnowledge'
import {
  optimizeBuild,
  type OptimizerKnowledge,
  type DiscContribution,
  type OptimizedBuild,
  type CandidatePanelInput,
} from './optimizeBuild'
import type { AccountLoadout } from './optimizeAccountBuilds'
import type { CandidateEffectiveCritObjective } from './candidateEffectiveCritObjective'

export type CandidateBuild = AccountLoadout & { discIds: Set<string> }

export function toBuildProfile(profile: AgentDiscProfile): BuildProfile {
  const now = '2026-07-04T00:00:00.000Z'
  return {
    id: `account:${profile.agentId}`,
    agentId: profile.agentId,
    name: profile.scenario ?? '角色候选配装',
    role: 'damage',
    statWeights: profile.statWeights,
    version: profile.version,
    isDefault: true,
    sourceTemplateId: null,
    archived: false,
    mainStatFit: profile.mainStatFit,
    setFit: profile.setFit,
    createdAt: now,
    updatedAt: now,
  }
}

/** Derive executable constraints only: AgentDiscProfile has no source provenance. */
export function createAccountOptimizerKnowledge(
  profile: AgentDiscProfile,
  mainStats: Record<string, StatKey[]>,
): OptimizerKnowledge {
  const core = {
    mainStats,
    minimumSubstatValues: {},
    setPlans: profile.setPlans?.length
      ? profile.setPlans.map(({ pattern, primarySets, secondarySets, fitBonusEligible }) => ({
          pattern,
          primarySets,
          secondarySets,
          ...(fitBonusEligible === undefined ? {} : { fitBonusEligible }),
        }))
      : [
          {
            pattern: '2+2+2' as const,
            primarySets: Object.keys(profile.setFit),
            secondarySets: [],
          },
        ],
  }
  return { ...core, contentHash: contentHash({ profileVersion: profile.version, ...core }) }
}

export function choiceFromContribution(item: DiscContribution, profile: AgentDiscProfile) {
  const effective = item.disc.subStats.filter((stat) => (profile.statWeights[stat.stat] ?? 0) > 0)
  return {
    ...item,
    effectiveStatKeys: effective.map((stat) => stat.stat),
    effectiveLines: effective.length,
    effectiveRolls: effective.reduce((sum, stat) => sum + stat.upgrades + 1, 0),
    wastedUpgrades: item.disc.subStats
      .filter((stat) => (profile.statWeights[stat.stat] ?? 0) <= 0)
      .reduce((sum, stat) => sum + stat.upgrades, 0),
  }
}

export function toCandidate(
  build: OptimizedBuild,
  profile: AgentDiscProfile,
  degraded: boolean,
  degradeReasons: string[],
): CandidateBuild {
  const discs = build.discs.map((item) => choiceFromContribution(item, profile))
  return {
    agentId: profile.agentId,
    discs,
    totalScore: build.totalScore,
    ...(build.effectiveCritObjective
      ? { effectiveCritObjective: build.effectiveCritObjective }
      : {}),
    ...(build.panelObjective ? { panelObjective: build.panelObjective } : {}),
    ...(build.panelObjectiveStatus ? { panelObjectiveStatus: build.panelObjectiveStatus } : {}),
    setCounts: build.setCounts,
    setPattern: build.setPattern,
    confidence: profile.confidence,
    scenario: profile.scenario ?? '角色候选配装',
    contextRationale: profile.contextRationale ?? [],
    teamAssumptions: profile.teamAssumptions ?? [],
    bangbooIds: profile.bangbooIds ?? [],
    degraded,
    degradeReasons: [
      ...degradeReasons,
      ...(build.effectiveCritObjective?.status === 'unsupported'
        ? ['当前事件比较条件不足，保留完整来源候选方案。']
        : build.effectiveCritObjective?.status === 'limited'
          ? ['部分效果条件尚未确认或搜索有界；结果仅适用于声明的比较条件。']
          : []),
    ],
    discIds: new Set(discs.map((item) => item.disc.id)),
  }
}

export function configuredMainStats(profile: AgentDiscProfile) {
  return Object.fromEntries(
    ['4', '5', '6'].map((slot) => [
      slot,
      (profile.mainStats?.[slot] ?? Object.keys(profile.mainStatFit[slot] ?? {})) as StatKey[],
    ]),
  )
}

export function fallbackMainStats(discs: DriveDisc[], profile: AgentDiscProfile) {
  const supportedSets = new Set(
    profile.setPlans?.flatMap((plan) => [...plan.primarySets, ...plan.secondarySets]) ??
      Object.keys(profile.setFit),
  )
  return Object.fromEntries(
    ['4', '5', '6'].map((slot) => {
      // A fallback can widen a source recommendation to other positively fitted
      // main stats, but it must never turn an arbitrary inventory element-damage
      // disc into a recommendation. Explicit source mainStats remain valid even
      // when they are cross-attribute for the profile's usual role.
      const supportedMainStats = new Set<StatKey>([
        ...((profile.mainStats?.[slot] ?? []) as StatKey[]),
        ...Object.entries(profile.mainStatFit[slot] ?? {})
          .filter(([, weight]) => weight > 0)
          .map(([stat]) => stat as StatKey),
      ])
      return [
        slot,
        [
          ...new Set(
            discs
              .filter(
                (disc) =>
                  String(disc.slot) === slot &&
                  supportedSets.has(disc.setId) &&
                  supportedMainStats.has(disc.mainStat),
              )
              .map((disc) => disc.mainStat),
          ),
        ],
      ]
    }),
  ) as Record<string, StatKey[]>
}

export function generateCandidates(
  discs: DriveDisc[],
  profile: AgentDiscProfile,
  options: {
    fixedDiscId?: string
    excludedDiscIds?: Set<string>
    allowLocked: boolean
    topK: number
    panelInput?: CandidatePanelInput
    effectiveCritObjective?: CandidateEffectiveCritObjective
    effectiveCritProjectionCache?: Map<
      string,
      import('./candidateEffectiveCritObjective').CandidateEffectiveCritProjection
    >
    warehouseSnapshot?: { discs: DriveDisc[]; hash: string }
  },
) {
  const available = options.excludedDiscIds?.size
    ? discs.filter((disc) => !options.excludedDiscIds?.has(disc.id))
    : discs
  const warehouseSnapshot =
    options.warehouseSnapshot?.discs === available
      ? options.warehouseSnapshot
      : { discs: available, hash: contentHash(available) }
  const strictMainStats = configuredMainStats(profile)
  const fixedDisc = options.fixedDiscId
    ? available.find((disc) => disc.id === options.fixedDiscId)
    : undefined
  const fixedSlot = fixedDisc ? String(fixedDisc.slot) : ''
  const overrideSuggestedMain = Boolean(
    fixedDisc &&
    strictMainStats[fixedSlot] &&
    !strictMainStats[fixedSlot].includes(fixedDisc.mainStat),
  )
  // A concrete user selection overrides source preferences for that slot.
  // optimizeBuild still checks the actual disc's game legality and eligibility.
  const fixedReasons = overrideSuggestedMain ? ['保留手动固定的' + fixedSlot + '号位盘。'] : []
  if (fixedDisc && overrideSuggestedMain) strictMainStats[fixedSlot] = [fixedDisc.mainStat]
  const strictKnowledge = createAccountOptimizerKnowledge(profile, strictMainStats)
  if (
    fixedDisc &&
    fixedDisc.rarity === 'S' &&
    (options.allowLocked || !fixedDisc.locked) &&
    isAllowedMainStat(strictKnowledge, fixedDisc.slot, fixedDisc.mainStat) &&
    !strictKnowledge.setPlans.some(
      (plan) =>
        plan.primarySets.includes(fixedDisc.setId) || plan.secondarySets.includes(fixedDisc.setId),
    )
  ) {
    // There is no sourced set assignment for this lock. The caller can continue
    // with its existing transition or game-legal team search.
    return { candidates: [], strictCandidateCounts: {}, relaxedCandidateCounts: {} }
  }
  const strict = optimizeBuild(
    available,
    toBuildProfile(profile),
    strictKnowledge,
    'zzz-drive-disc-3.0-s4.1',
    {
      fixedDiscId: options.fixedDiscId,
      allowLocked: options.allowLocked,
      topK: options.topK,
      panelInput: options.panelInput,
      effectiveCritObjective: options.effectiveCritObjective ?? profile.effectiveCritObjective,
      effectiveCritProjectionCache: options.effectiveCritProjectionCache,
      warehouseSnapshot,
    },
  )
  if (strict.builds.length)
    return {
      candidates: strict.builds.map((build) =>
        toCandidate(build, profile, overrideSuggestedMain, [
          ...fixedReasons,
          ...(strict.panelObjectiveStatus ? strict.warnings.slice(0, 1) : []),
        ]),
      ),
      strictCandidateCounts: strict.candidateCounts,
      relaxedCandidateCounts: strict.candidateCounts,
    }

  const relaxedMainStats = fallbackMainStats(available, profile)
  if (fixedDisc && overrideSuggestedMain) relaxedMainStats[fixedSlot] = [fixedDisc.mainStat]
  const relaxed = optimizeBuild(
    available,
    toBuildProfile(profile),
    createAccountOptimizerKnowledge(profile, relaxedMainStats),
    'zzz-drive-disc-3.0-s4.1',
    {
      fixedDiscId: options.fixedDiscId,
      allowLocked: options.allowLocked,
      topK: options.topK,
      panelInput: options.panelInput,
      effectiveCritObjective: options.effectiveCritObjective ?? profile.effectiveCritObjective,
      effectiveCritProjectionCache: options.effectiveCritProjectionCache,
      warehouseSnapshot,
    },
  )
  const relaxedSlots = ['4', '5', '6'].filter(
    (slot) =>
      relaxedMainStats[slot]?.some((stat) => !strictMainStats[slot]?.includes(stat)) ?? false,
  )
  const reasons = relaxedSlots.length
    ? [
        `库存无法同时满足推荐套装与${relaxedSlots.join('/')}号位主词条，保留合法套装组合并放宽主词条。`,
      ]
    : []
  return {
    candidates: relaxed.builds.map((build) =>
      toCandidate(build, profile, true, [
        ...fixedReasons,
        ...reasons,
        ...(relaxed.panelObjectiveStatus ? relaxed.warnings.slice(0, 1) : []),
      ]),
    ),
    strictCandidateCounts: strict.candidateCounts,
    relaxedCandidateCounts: relaxed.candidateCounts,
  }
}
