import { getCurrentAgentEventContract } from '../calculation/currentAgentMechanicContracts'
import { getCurrentAgentNumericContract } from '../calculation/currentAgentNumericContracts'
import { driveDiscData } from '../data/gameData'
import type { CandidateWarehouseConstraint } from '../gameDataPacks/candidateWarehouseConstraints'
import { currentWEngineStaticCatalog } from '../gameDataPacks/currentWEngineStaticCatalog'
import type { Profile } from './absoluteDiscRetentionContract'
import type { RetentionUseFacts } from './absoluteDiscRetentionUseFacts'
import { noFunctionalSubstatGoalMethod } from './absoluteDiscRetentionContract'

export { noFunctionalSubstatGoalMethod } from './absoluteDiscRetentionContract'

export const retentionWeightPolicyId = 'retention-goal-roll-quality-r4-reference-attack'
const promotedBaseWeightPolicyId = 'retention-goal-roll-quality-r3-promoted-base'
/** Calibrated roll-quality proxies. These are not damage ratios or exact marginal DPS. */
export const retentionWeightParameters = Object.freeze({
  scaling: 0.75,
  secondaryPen: 0.3,
  attackReference: 'level-60-s-median-by-specialty',
})

const referenceAttackBySpecialty = buildReferenceAttackBySpecialty()
const previousAttackReference = {
  contentHash: 'fnv1a-6c6a5ec3',
  medianBySpecialty: new Map([['damage', 713], ['rupture', 713], ['defense', 713],
    ['anomaly', 713], ['stun', 713], ['support', 713], ['armorer', 0]]),
}
function attackReferenceSourceId(specialty: string) {
  const median = referenceAttackBySpecialty.get(specialty)
  const catalogHash =
    median !== undefined && median === previousAttackReference.medianBySpecialty.get(specialty)
      ? previousAttackReference.contentHash
      : currentWEngineStaticCatalog.contentHash
  return `current-wengine-static-catalog:${catalogHash}:level60-s-median-by-specialty`
}

function buildReferenceAttackBySpecialty() {
  const attacksBySpecialty = new Map<string, number[]>()
  for (const { rarity, specialty, staticStats } of currentWEngineStaticCatalog.items) {
    if (rarity !== 'S') continue
    const { key, value } = staticStats.level60BaseStat
    const attacks = attacksBySpecialty.get(specialty) ?? []
    attacks.push(key === 'atk' ? value : 0)
    attacksBySpecialty.set(specialty, attacks)
  }
  return new Map(
    [...attacksBySpecialty].map(([specialty, attacks]) => {
      attacks.sort((left, right) => left - right)
      const lower = attacks[Math.floor((attacks.length - 1) / 2)]!
      const upper = attacks[Math.floor(attacks.length / 2)]!
      return [specialty, (lower + upper) / 2] as const
    }),
  )
}

export function resolveRetentionQualityWeights(
  constraint: CandidateWarehouseConstraint,
  agentId: string,
  facts: RetentionUseFacts,
) {
  // Guide parsing supplies directions only. Its array order / prose ranking never supplies numbers here.
  const directions = new Set(
    Object.entries(constraint.subStatWeights)
      .filter(([, value]) => (value ?? 0) > 0)
      .map(([stat]) => stat),
  )
  const mechanic = getCurrentAgentEventContract(agentId)
  // Promoted stats can be verified before a complete combat event contract exists.
  const numeric = mechanic ? undefined : getCurrentAgentNumericContract(agentId)
  const agentStats = mechanic ?? numeric
  const numericSource = numeric?.source.provider === 'nanoka' ? numeric.source : undefined
  const specialty = agentStats?.identity.specialty
  const engineSpecialty = specialty === 'attack' ? 'damage' : specialty
  const standard = driveDiscData?.rules.subStatStepsByRarity.S ?? []
  const step = (stat: string) => standard.find((entry) => entry.stat === stat)?.baseValue ?? 0
  const weights: Record<string, number> = {}
  let missingScalingBase = false
  let usedAttackReference = false
  const qualityInputEvidence: Record<string, NonNullable<Profile['qualityInputEvidence']>[string]> =
    {}
  // Core lines are the objective's quality inputs, not the stat granted by core-skill promotion.
  const coreStats = new Set<string>()
  const isCrit = facts.goal === 'crit_damage'
  const isAnomaly = facts.goal === 'anomaly_damage'
  const isFunction = facts.goal === 'functional'
  const functionalInput = (effect: string, stats: string[]) => {
    if (!isFunction) return true
    const evidence = facts.effects[effect]
    if (!evidence || evidence.state === 'incidental' || evidence.state === 'incompatible')
      return false
    if (evidence.state !== 'valid') for (const stat of stats) qualityInputEvidence[stat] = evidence
    return true
  }
  const fourthSlot = constraint.mainStats['4'] ?? []
  if (isCrit)
    for (const stat of ['crit_rate', 'crit_dmg'])
      if (
        directions.has(stat) ||
        fourthSlot.some((main) => main === 'crit_rate' || main === 'crit_dmg')
      ) {
        weights[stat] = 1
        coreStats.add(stat)
      }
  if (
    isAnomaly &&
    (directions.has('anomaly_proficiency') || fourthSlot.includes('anomaly_proficiency'))
  ) {
    weights.anomaly_proficiency = 1
    coreStats.add('anomaly_proficiency')
  }
  for (const kind of ['atk', 'hp', 'def'] as const) {
    const percent = `${kind}_percent`
    const flat = `${kind}_flat`
    if (!facts.scalingStats.includes(percent)) continue
    if (!functionalInput(`${kind}_`, [percent, flat])) continue
    const scaleWeight = isFunction ? 1 : retentionWeightParameters.scaling
    weights[percent] = scaleWeight
    const promotion = agentStats?.promotionStats[5]?.[kind]
    const engineBase =
      kind === 'atk' && engineSpecialty ? referenceAttackBySpecialty.get(engineSpecialty) : 0
    const base =
      !agentStats || promotion === undefined || engineBase === undefined
        ? null
        : agentStats.baseStats[`${kind}_base`] +
          agentStats.baseStats[`${kind}_growth`] * 59 +
          promotion +
          engineBase
    // Only the standard attack reference adds a W-Engine's white stat. Other
    // scaling bases continue to use the level-60 character's promoted stats.
    const percentRoll = base === null ? null : (base * step(percent)) / 100
    if (percentRoll !== null && Number.isFinite(percentRoll) && percentRoll > 0) {
      if (kind === 'atk') usedAttackReference = true
      weights[flat] = Math.min(
        1,
        Math.round(((scaleWeight * step(flat)) / percentRoll) * 1e6) / 1e6,
      )
    } else {
      // Keep an optimistic input until its conversion is known; never let a
      // missing base silently turn this legal stat into a zero-benefit line.
      weights[flat] = 1
      missingScalingBase = true
      qualityInputEvidence[flat] = {
        state: 'missing_fact',
        predicateId: `${agentId}:quality:${flat}:promoted-base`,
        evidenceIds: mechanic ? [mechanic.source.statsSha256] : numericSource ? [numericSource.rawSha256] : facts.sourceIds,
        detail:
          engineBase === undefined
            ? '缺少该职业的参考音擎白值，固定攻击词条收益待核对。'
            : '缺少60级突破后的基础属性，固定词条收益尚未完成换算。',
      }
    }
    if (isFunction || isAnomaly) {
      coreStats.add(percent)
      coreStats.add(flat)
    }
  }
  if (
    directions.has('pen') &&
    facts.effects.pen_?.state !== 'incompatible' &&
    facts.goal !== 'functional'
  )
    weights.pen = retentionWeightParameters.secondaryPen
  if (isCrit && directions.has('anomaly_proficiency')) weights.anomaly_proficiency = 0.5 // A sourced secondary direction, never a union of two primary goals.
  if (
    isFunction &&
    directions.has('anomaly_proficiency') &&
    functionalInput('anomProf', ['anomaly_proficiency'])
  ) {
    weights.anomaly_proficiency = 1
    coreStats.add('anomaly_proficiency')
  }
  if (isFunction)
    for (const [stat, effect] of [
      ['crit_rate', 'crit_'],
      ['crit_dmg', 'crit_dmg_'],
    ] as const)
      if (directions.has(stat) && functionalInput(effect, [stat])) {
        weights[stat] = 1
        coreStats.add(stat)
      }
  const noSubstatGoal =
    isFunction &&
    Object.keys(weights).length === 0 &&
    ['atk_', 'hp_', 'def_', 'anomProf', 'crit_', 'crit_dmg_'].every((effect) =>
      ['valid', 'incidental', 'incompatible'].includes(facts.effects[effect]?.state ?? ''),
    )
  const known =
    !missingScalingBase &&
    facts.goal !== 'unknown' &&
    (noSubstatGoal || (Object.values(weights).some((value) => value > 0) && coreStats.size > 0))
  const sourceIds = [
    ...facts.sourceIds,
    ...(usedAttackReference && engineSpecialty ? [attackReferenceSourceId(engineSpecialty)] : []),
    ...(mechanic
      ? [`${mechanic.source.repository}:${mechanic.source.commit}:${mechanic.source.statsSha256}`]
      : numericSource ? [`${numericSource.url}#${numericSource.rawSha256}`] : []),
  ]
  return {
    weights:
      known || missingScalingBase
        ? weights
        : Object.fromEntries([...directions].map((stat) => [stat, 1])),
    coreStats: [...coreStats].filter((stat) => (weights[stat] ?? 0) >= 0.5),
    qualityInputEvidence,
    weightEvidence: {
      id: usedAttackReference ? retentionWeightPolicyId : promotedBaseWeightPolicyId,
      method: noSubstatGoal
        ? noFunctionalSubstatGoalMethod
        : known
          ? 'goal_bound_standard_roll_quality_proxy'
          : 'uncalibrated_direction_only',
      sourceIds,
    } satisfies NonNullable<Profile['weightEvidence']>,
  }
}
