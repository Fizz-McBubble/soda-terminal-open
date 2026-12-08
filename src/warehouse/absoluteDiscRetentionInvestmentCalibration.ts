import { stableContentHash } from '../gameDataPacks/types'
import type { Disc, GameRules, Profile, QualityPolicy } from './absoluteDiscRetentionContract'
import { reviewedHpRetentionEvidence } from './reviewedHpRetentionEvidence'

const attackSlot = { '2': 'atk_flat' }
const healthSlots = { '1': 'hp_flat', '2': 'atk_flat', '3': 'def_flat' }
/** Named combinations only; identities bind the reviewed goal, weights, core and sources. */
export const namedPolicies: Readonly<
  Record<string, readonly [readonly string[], string, Record<string, string>]>
> = {
  // The reviewed attack branches have distinct internal and public catalog identities.
  'agent-soukaku:base-0:fnv1a-788b': [['e4603840', '7d17142d'], 'atk_percent', attackSlot],
  'agent-soukaku:base-1:fnv1a-f9a2': [['e4603840', '7d17142d'], 'atk_percent', attackSlot],
  'agent-soukaku:main-alt-1:anomaly_support': [['55bd5625', '9d414c98'], 'atk_percent', attackSlot],
  'agent-soukaku:main-alt-2:secondary': [['294c5feb', 'e70b83da'], 'atk_percent', attackSlot],
  'agent-seth:base-0:fnv1a-bd3c': [['7fea4163'], 'atk_percent', attackSlot],
  'agent-seth:base-1:fnv1a-5f8a': [['7fea4163'], 'atk_percent', attackSlot],
  'agent-seth:base-2:fnv1a-3f61': [['7fea4163'], 'atk_percent', attackSlot],
  'agent-seth:base-3:fnv1a-cd1e': [['7fea4163'], 'atk_percent', attackSlot],
  'agent-seth:main-alt-0:short_fight': [['b087233c'], 'atk_percent', attackSlot],
  'agent-astra:base-0:fnv1a-210f': [['29936f38', '80cc6333'], 'atk_percent', attackSlot],
  'agent-astra:base-1:fnv1a-77cc': [['29936f38', '80cc6333'], 'atk_percent', attackSlot],
  // The Evelyn/Nicole set swap retains Astra's reviewed attack goal and weights.
  'agent-astra:reviewed-reviewed-34-astra-for-evelyn-nicole-on-field': [
    ['96c8c0c3', '644eb8ff'],
    'atk_percent',
    attackSlot,
  ],
  'agent-zhao:base-0:fnv1a-6f7e': [['242f10da'], 'hp_percent', healthSlots],
  'agent-zhao:base-1:fnv1a-f0e4': [['242f10da'], 'hp_percent', healthSlots],
  'agent-zhao:base-2:fnv1a-bb99': [['242f10da'], 'hp_percent', healthSlots],
  'agent-yuzuha:base-0:fnv1a-c737': [['9e5be292', 'a1e7c403'], 'atk_percent', attackSlot],
  'agent-yuzuha:base-1:fnv1a-6e0c': [['9e5be292', 'a1e7c403'], 'atk_percent', attackSlot],
  'agent-pan-yinhu:base-0:fnv1a-c922': [['b3f0f001'], 'atk_percent', attackSlot],
  'agent-pan-yinhu:base-1:fnv1a-6968': [['b3f0f001'], 'atk_percent', attackSlot],
  'agent-pan-yinhu:base-2:fnv1a-ecea': [['b3f0f001'], 'atk_percent', attackSlot],
  'agent-lucia:base-0:fnv1a-782d': [['340ac385'], 'hp_percent', healthSlots],
  'agent-sunna:base-0:fnv1a-e37e': [['735d8a2c', '5868c485'], 'atk_percent', attackSlot],
}
const secondaryHpProfiles = new Set([
  'agent-zhao:base-0:fnv1a-6f7e',
  'agent-zhao:base-1:fnv1a-f0e4',
  'agent-zhao:base-2:fnv1a-bb99',
  'agent-lucia:base-0:fnv1a-782d',
])
const calibratedRuleSource =
  'genshin-optimizer:3456cd0f6f5bea10e168074502460dac2fcd6df4:libs/zzz/consts/src/disc.ts:discSubstatRollData'

function hasCalibratedSRules(rules: GameRules) {
  // The named investment was reviewed for S rarity. Additional set metadata or
  // research for another rarity does not change any of these inputs.
  return (
    rules.sourceIds.includes(calibratedRuleSource) &&
    stableContentHash({
      standardRarity: rules.standardRarity,
      enhancementInterval: rules.enhancementInterval,
      maxSubStats: rules.maxSubStats,
      mainStatsBySlot: rules.mainStatsBySlot,
      rarity: rules.rarities.S,
    }) === 'fnv1a-2e7f5d20'
  )
}

export function resolveNamedInvestmentCalibration(
  disc: Disc,
  profile: Profile,
  rules: GameRules,
  policy: QualityPolicy,
): {
  id: string
  minimumLines: number
  minimumCoreLines: number
  requiredCoreStat: string | null
  requiredSecondaryStat: string | null
  sourceIds: readonly string[]
} | null {
  const named = namedPolicies[profile.id]
  const secondaryHp =
    secondaryHpProfiles.has(profile.id) &&
    disc.slot >= 4 &&
    disc.slot <= 6 &&
    disc.mainStat === 'hp_percent'
  const investment = policy.investment
  const cutoffs = policy.byProfile[profile.id]?.[String(disc.slot)]
  if (
    !named ||
    !profile.verified ||
    !profile.id.startsWith(`${profile.agentId}:`) ||
    (!secondaryHp && named[2][String(disc.slot)] !== disc.mainStat) ||
    disc.rarity !== 'S' ||
    policy.calibration !== 'approved' ||
    !policy.calibratedRarities?.includes('S') ||
    !hasCalibratedSRules(rules) ||
    investment?.id !== 'source-goal-stage-investment-r1' ||
    investment.calibration !== 'approved' ||
    investment.meaningfulWeightFrom !== 0.5 ||
    investment.minimumCoreLines !== 1 ||
    investment.leftSlotMinimumLines !== 2 ||
    investment.rightSlotMinimumLines !== 1 ||
    investment.growthTarget !== 'keepFrom' ||
    cutoffs?.cleanupBelow !== 48 ||
    cutoffs.keepFrom !== 60 ||
    cutoffs.premiumFrom !== 67 ||
    [0, 0.25, 0.45, 0.65, 0.85, 1].some(
      (fraction, node) => investment.progressFloorBySpentNode[String(node)] !== fraction,
    )
  )
    return null
  const identity = stableContentHash({
    goal: profile.goal,
    weights: Object.fromEntries(
      Object.entries(profile.weights).sort(([a], [b]) => a.localeCompare(b)),
    ),
    coreStats: [...(profile.coreStats ?? [])].sort(),
    sourceIds: [...profile.sourceIds].sort(),
    weightEvidence: profile.weightEvidence && {
      ...profile.weightEvidence,
      sourceIds: [...profile.weightEvidence.sourceIds].sort(),
    },
  })
  if (!named[0].some((fingerprint) => identity === `fnv1a-${fingerprint}`)) return null
  if (secondaryHp) {
    const hp = reviewedHpRetentionEvidence(profile.agentId)
    if (
      !hp ||
      profile.goal !== 'functional' ||
      profile.weights.hp_percent !== 1 ||
      !(profile.weights.hp_flat! > 0 && profile.weights.hp_flat! < 0.5)
    )
      return null
    return {
      id: `named-secondary-hp-investment-r1:${profile.id}:S:${disc.slot}:${disc.mainStat}`,
      // HP% cannot recur as a substat on this main. The positive flat input is
      // reviewed separately; it is never promoted into the global core list.
      minimumLines: 0,
      minimumCoreLines: 0,
      requiredCoreStat: null,
      requiredSecondaryStat: 'hp_flat',
      sourceIds: hp.sourceIds,
    }
  }
  return {
    id: `named-single-core-investment-r1:${profile.id}:S:${disc.slot}:${disc.mainStat}`,
    minimumLines: 1,
    minimumCoreLines: 1,
    requiredCoreStat: named[1],
    requiredSecondaryStat: null,
    sourceIds: profile.sourceIds,
  }
}
