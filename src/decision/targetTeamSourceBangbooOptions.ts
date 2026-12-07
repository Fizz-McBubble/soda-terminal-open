import { currentBangbooDirectory } from '../assault/catalog'
import type { AccountRoster } from '../assault/types'
import { current31TeamEngineD1Pack } from '../teamEngine/current31D1Pack'
import type {
  BangbooSelection,
  BangbooStarsById,
  TeamEngineCandidate,
} from '../teamEngine/contracts'
import { currentReviewedTeamSourceDirections } from '../gameDataPacks/reviewedTeamSourceDirections'
import observedUse from '../gameDataPacks/data/reviewed-box-bangboo-use.3.3.json'
import {
  getCurrentBangbooContractRequirements,
  prepareCurrentBangbooAdditionalActivation,
} from '../calculation/currentBangbooMechanicContracts'
import { getCurrentAgentNumericContract } from '../calculation/currentAgentNumericContracts'
import { createBangbooUtilityProjector } from '../calculation/currentBangbooUtilityProjection'
import { projectCurrentBangbooComposition } from './exhaustiveBangbooScoring'

import { bangbooReferenceStars } from '../gameDataPacks/bangbooPlanningBaseline'
import { compareBangbooTeamOptions } from './bangbooTeamFit'
import { selectTargetTeamBangbooShortlist } from './targetTeamBangbooShortlist'
import { rankBangbooByReviewedTeamOutcome } from './reviewedBangbooTeamOutcomes'

export { bangbooReferenceStars as defaultEquipmentRankForRarity }

export const maxTargetTeamBangbooRecommendations = 3

export type SourceSupportedTargetBangbooInput = {
  memberIds: readonly string[]
  primaryBangbooId: string
  engineCandidate?: TeamEngineCandidate
  roster: AccountRoster
  /** Explicit scheme stars for this calculation, never account ownership. */
  bangbooStarsById?: BangbooStarsById
}

/** Existing exact-trio author options; never a default or an account ownership claim. */
let reviewedBangbooIdsByTrio: Map<string, readonly string[]> | undefined
const optionCache = new Map<string, ReturnType<typeof computeTargetBangbooOptions>>()
const sampleLeadersByTrio: Readonly<Record<string, readonly string[]>> = observedUse.preferred
const sampleOptionsByTrio: Readonly<Record<string, readonly string[]>> = observedUse.observed

export function sampleLeaders(memberIds: readonly string[]) {
  return sampleLeadersByTrio[[...memberIds].sort().join('|')] ?? []
}

export function reviewedSourceBangbooOptions(
  input: Pick<SourceSupportedTargetBangbooInput, 'memberIds' | 'bangbooStarsById'>,
) {
  if (input.memberIds.length !== 3 || new Set(input.memberIds).size !== 3) return []
  const key = [...input.memberIds].sort().join('|')
  reviewedBangbooIdsByTrio ??= new Map(
    currentReviewedTeamSourceDirections().map((direction) => [
      [...direction.memberIds].sort().join('|'),
      [...new Set(direction.sourceBangbooOptionIds ?? [])],
    ]),
  )
  const ids = reviewedBangbooIdsByTrio.get(key) ?? []
  return evaluateTargetBangbooOptions(input, ids).map((option) => ({
    ...option,
    recommendationReason: `资料推荐；${option.recommendationReason}`,
  }))
}

/** Reuse the full current mechanic catalog; the older Team Engine rule pack is
 * a partial model, not the released Bangboo universe. Source options validate
 * a pairing but their absence must not prevent mechanic-based alternatives. */
const PURE_SUSTAIN_BANGBOO_IDS = new Set([
  'bangboo-exploreboo',
  'bangboo-avocaboo',
  'bangboo-paperboo',
])

const PURPOSE_RANK_BY_ARCHETYPE = {
  anomaly: {
    anomaly: 0,
    damage_bonus: 1,
    attack_buff: 2,
    energy: 3,
    bangboo_damage: 4,
    daze: 5,
    utility_general: 6,
    sustain: 7,
  },
  rupture_or_armorer: {
    damage_bonus: 0,
    bangboo_damage: 1,
    daze: 2,
    attack_buff: 3,
    anomaly: 4,
    energy: 5,
    utility_general: 6,
    sustain: 7,
  },
  attack: {
    damage_bonus: 0,
    attack_buff: 1,
    bangboo_damage: 2,
    daze: 3,
    energy: 4,
    anomaly: 5,
    utility_general: 6,
    sustain: 7,
  },
} as const

function buildTeamArchetypeContext(memberIds: readonly string[]) {
  const identities = memberIds
    .map((id) => getCurrentAgentNumericContract(id)?.identity)
    .filter((idn): idn is NonNullable<typeof idn> => Boolean(idn))
  const specialties = new Set(identities.map((idn) => idn.specialty))
  const hasRuptureOrArmorerCarry = specialties.has('rupture') || specialties.has('armorer')
  const hasAnomalyCarry = specialties.has('anomaly')
  const hasAttackCarry = specialties.has('attack')
  const anomalyAttributes = new Set(
    identities
      .filter((idn) => idn.specialty === 'anomaly')
      .map((idn) => `attribute:${idn.attribute}`),
  )
  const archetype: keyof typeof PURPOSE_RANK_BY_ARCHETYPE =
    hasAnomalyCarry && !hasRuptureOrArmorerCarry
      ? 'anomaly'
      : hasRuptureOrArmorerCarry && !hasAttackCarry && !hasAnomalyCarry
        ? 'rupture_or_armorer'
        : 'attack'
  const mainCarryUsesOrdinaryEnergy = hasAttackCarry || hasAnomalyCarry || !hasRuptureOrArmorerCarry
  return { archetype, hasAnomalyCarry, anomalyAttributes, mainCarryUsesOrdinaryEnergy }
}

function bangbooArchetypeOrderTuple(
  team: ReturnType<typeof buildTeamArchetypeContext>,
  option: ReturnType<typeof computeTargetBangbooOptions>[number],
) {
  const entry = currentBangbooDirectory.find((item) => item.id === option.bangbooId)
  const isSRank = entry?.rarity === 'S'
  const keys = getCurrentBangbooContractRequirements(option.bangbooId)?.compositionKeys ?? []
  const hasAgent = keys.some((key) => key.startsWith('agent:'))
  const hasFaction = keys.some((key) => key.startsWith('faction:'))
  const attrKeys = keys.filter((key) => key.startsWith('attribute:'))
  const matchesAnomalyAttr =
    team.hasAnomalyCarry &&
    (!attrKeys.length || attrKeys.some((key) => team.anomalyAttributes.has(key)))
  const isRuptureSpecific = keys.includes('specialty:rupture')
  const isPureSustain =
    PURE_SUSTAIN_BANGBOO_IDS.has(option.bangbooId) || option.primaryPurpose === 'sustain'
  const energyOnNonEnergyCarry =
    !team.mainCarryUsesOrdinaryEnergy && option.primaryPurpose === 'energy'
  const anomalyOnNonAnomalyTeam = !team.hasAnomalyCarry && option.primaryPurpose === 'anomaly'

  // Synergy specificity tier (0 = highest): agent exclusive > S faction > S matched attr / rupture-specific > A offensive/utility > mismatched anomaly > pure sustain
  let synergyTier = 3
  if (isPureSustain) synergyTier = 5
  else if (hasAgent) synergyTier = 0
  else if (hasFaction && isSRank) synergyTier = 1
  else if (anomalyOnNonAnomalyTeam) synergyTier = 4
  else if (isSRank && (matchesAnomalyAttr || option.primaryPurpose !== 'anomaly')) synergyTier = 2
  else if (isRuptureSpecific) synergyTier = 2

  const purposeRank = PURPOSE_RANK_BY_ARCHETYPE[team.archetype][option.primaryPurpose] ?? 6
  return {
    sustainGuard: Number(isPureSustain),
    energyGuard: Number(energyOnNonEnergyCarry),
    synergyTier,
    purposeRank,
    rarityRank: isSRank ? 0 : 1,
    sliceValue: option.comparableSlice?.value ?? 0,
    sliceUnit: option.comparableSlice?.key.unit ?? '',
  }
}

function compareArchetypeOrder(
  team: ReturnType<typeof buildTeamArchetypeContext>,
  observedOrder: ReadonlyMap<string, number>,
  observedCount: number,
  left: ReturnType<typeof computeTargetBangbooOptions>[number],
  right: ReturnType<typeof computeTargetBangbooOptions>[number],
) {
  const l = bangbooArchetypeOrderTuple(team, left)
  const r = bangbooArchetypeOrderTuple(team, right)
  return (
    l.sustainGuard - r.sustainGuard ||
    l.energyGuard - r.energyGuard ||
    l.synergyTier - r.synergyTier ||
    l.purposeRank - r.purposeRank ||
    l.rarityRank - r.rarityRank ||
    (observedOrder.get(left.bangbooId) ?? observedCount) -
      (observedOrder.get(right.bangbooId) ?? observedCount) ||
    (l.sliceUnit && l.sliceUnit === r.sliceUnit ? r.sliceValue - l.sliceValue : 0) ||
    left.bangbooId.localeCompare(right.bangbooId)
  )
}

export function targetTeamBangbooOptions(
  input: Pick<SourceSupportedTargetBangbooInput, 'memberIds' | 'bangbooStarsById'>,
) {
  const reviewed = reviewedSourceBangbooOptions(input)
  const observedIds = sampleLeaders(input.memberIds)
  const reviewedIds = new Set(reviewed.map((option) => option.bangbooId))
  const teamArchetype = buildTeamArchetypeContext(input.memberIds)
  const alternatives = evaluateTargetBangbooOptions(
    input,
    currentBangbooDirectory
      .filter((entry) => entry.releaseState === 'released')
      .map((entry) => entry.id),
  )
  const observed = observedIds.flatMap((id) => {
    const choice = alternatives.find((option) => option.bangbooId === id)
    if (!choice || choice.activationStatus !== 'active') return []
    return [
      {
        ...choice,
        recommendationReason:
          (reviewedIds.has(id) ? '资料推荐、同队实战；' : '同队实战；') +
          choice.recommendationReason,
      },
    ]
  })
  const observedSet = new Set(observed.map((option) => option.bangbooId))
  const observedOptions = sampleOptionsByTrio[[...input.memberIds].sort().join('|')] ?? []
  const observedOrder = new Map(observedOptions.map((id, index) => [id, index]))
  // Corroborated guides come first. All evidence still passes the same star,
  // recipient, comparable-capacity and useful-purpose checks as other options.
  const activeReviewed = [
    ...observed.filter((option) => reviewedIds.has(option.bangbooId)),
    ...reviewed.filter(
      (option) => option.activationStatus === 'active' && !observedSet.has(option.bangbooId),
    ),
    ...observed.filter((option) => !reviewedIds.has(option.bangbooId)),
  ]
  const activeAlternatives = alternatives
    .filter(
      (option) =>
        option.activationStatus === 'active' &&
        !reviewedIds.has(option.bangbooId) &&
        !observedSet.has(option.bangbooId),
    )
    .sort((left, right) =>
      compareArchetypeOrder(teamArchetype, observedOrder, observedOptions.length, left, right),
    )
    .map((option) => ({
      ...option,
      recommendationReason:
        (observedOptions.includes(option.bangbooId) ? '同队记录；' : '条件适配；') +
        option.recommendationReason,
    }))

  const hasOrdinaryEnergyRecipient = input.memberIds.some((id) => {
    const identity = getCurrentAgentNumericContract(id)?.identity
    return identity !== undefined && !['rupture', 'armorer'].includes(identity.specialty)
  })
  const shortlist = selectTargetTeamBangbooShortlist({
    reviewed: activeReviewed,
    alternatives: activeAlternatives,
    hasOrdinaryEnergyRecipient,
    limit: maxTargetTeamBangbooRecommendations,
  })
  return rankBangbooByReviewedTeamOutcome(input.memberIds, shortlist)
}

function evaluateTargetBangbooOptions(
  input: Pick<SourceSupportedTargetBangbooInput, 'memberIds' | 'bangbooStarsById'>,
  ids: readonly string[],
) {
  if (input.memberIds.length !== 3 || new Set(input.memberIds).size !== 3) return []
  const key = JSON.stringify([
    [...input.memberIds].sort(),
    ids,
    Object.entries(input.bangbooStarsById ?? {}).sort(([left], [right]) =>
      left.localeCompare(right),
    ),
  ])
  const cached = optionCache.get(key)
  if (cached) return [...cached]
  const options = computeTargetBangbooOptions(input, ids)
  if (optionCache.size >= 4096) optionCache.delete(optionCache.keys().next().value!)
  optionCache.set(key, options)
  return [...options]
}

/** Resolve one retained/player-selected option without expanding the visible
 * recommendation shortlist. Extra-ability activation is not equipability:
 * a player's retained choice can still supply its base skills. */
export function resolveTargetTeamBangbooOption(
  input: Pick<SourceSupportedTargetBangbooInput, 'memberIds' | 'bangbooStarsById'>,
  bangbooId: string,
) {
  const reviewed = reviewedSourceBangbooOptions(input).find(
    (option) => option.bangbooId === bangbooId,
  )
  if (reviewed) return reviewed
  const mechanic = evaluateTargetBangbooOptions(input, [bangbooId])[0]
  return mechanic ?? null
}

function computeTargetBangbooOptions(
  input: Pick<SourceSupportedTargetBangbooInput, 'memberIds' | 'bangbooStarsById'>,
  ids: readonly string[],
) {
  const composition = projectCurrentBangbooComposition(input.memberIds)
  if (!composition) return []
  const resolveActivation = prepareCurrentBangbooAdditionalActivation(composition)
  const projectUtility = createBangbooUtilityProjector(input.memberIds)
  return [...new Set(ids)]
    .flatMap((bangbooId) => {
      const entry = currentBangbooDirectory.find(
        (item) => item.id === bangbooId && item.releaseState === 'released',
      )
      if (!entry) return []
      const defaultStars = bangbooReferenceStars(entry.rarity)
      const explicitStars = input.bangbooStarsById?.[bangbooId]
      if (
        explicitStars !== undefined &&
        (!Number.isInteger(explicitStars) || explicitStars < 1 || explicitStars > 5)
      )
        return []
      const stars = explicitStars
        ? [explicitStars]
        : ([1, 2, 3, 4, 5] as const).filter((star) => star >= defaultStars)
      const results = []
      for (const star of stars) {
        const activation = composition
          ? resolveActivation({
              stableId: bangbooId,
              additionalAbilityLevel: star,
            })
          : { status: 'unsupported' as const }
        results.push({ star, activation })
        // Only the first active rank is selected; later ranks cannot change this choice.
        if (activation.status === 'supported' && activation.active) break
      }
      const active = results.find(
        (result) => result.activation.status === 'supported' && result.activation.active,
      )
      const inactive =
        !active && results.every((result) => result.activation.status === 'supported')
      const defaultStar = active?.star ?? explicitStars ?? defaultStars
      // Only source-backed composition categories may establish activation.
      const knownCompositionFields = getCurrentBangbooContractRequirements(
        bangbooId,
      )?.compositionKeys.every((key) =>
        /^(agent|attribute|specialty|faction|attack_type):/.test(key),
      )
      const activationStatus = !knownCompositionFields
        ? 'unknown'
        : active
          ? 'active'
          : inactive
            ? 'inactive'
            : 'unknown'
      const projection = projectUtility({
        bangbooId,
        stars: defaultStar,
        activationStatus,
      })
      return [
        {
          bangbooId,
          name: entry.name,
          defaultStars: defaultStar,
          activationStatus: activationStatus as 'active' | 'inactive' | 'unknown',
          requiresRaisedStars: defaultStar > defaultStars,
          primaryPurpose: projection.primaryPurpose,
          secondaryPurposes: projection.secondaryPurposes,
          comparableSlice: projection.comparableSlice,
          additionalUtilityCapacities: projection.additionalUtilityCapacities,
          recipientFit: projection.recipientFit,
          recommendationReason: projection.recommendationReason,
        },
      ]
    })
    .sort(compareBangbooTeamOptions)
}

/** Reuse reviewed defaults; fill source gaps from conditional mechanic fits.
 * This is a usable starting point, not a claim of unique combat optimality.
 * Unknown activation never becomes an automatic choice. */
export function recommendedTargetBangbooDefault(
  input: Pick<SourceSupportedTargetBangbooInput, 'memberIds' | 'bangbooStarsById'>,
) {
  const reviewed = reviewedSourceBangbooOptions(input)
  const selected = targetTeamBangbooOptions(input)[0] ?? null
  return selected
    ? {
        ...selected,
        recommendationBasis:
          reviewed.some((option) => option.bangbooId === selected.bangbooId) ||
          sampleLeaders(input.memberIds).includes(selected.bangbooId)
            ? ('reviewed' as const)
            : ('mechanic' as const),
      }
    : null
}

/** Add validated author alternatives without assigning or changing the selected primary. */
export function withReviewedSourceBangbooAlternatives(
  input: Pick<SourceSupportedTargetBangbooInput, 'memberIds' | 'bangbooStarsById'>,
  selection: BangbooSelection,
): BangbooSelection {
  const ids = targetTeamBangbooOptions(input).map((option) => option.bangbooId)
  if (selection.status === 'selected')
    return {
      ...selection,
      alternativeBangbooIds: [...new Set([...(selection.alternativeBangbooIds ?? []), ...ids])]
        .filter((id) => id !== selection.bangbooId)
        .slice(0, maxTargetTeamBangbooRecommendations - 1),
    }
  if (selection.status === 'compatible_fallback')
    return {
      ...selection,
      bangbooIds: [...new Set([selection.bangbooId, ...selection.bangbooIds, ...ids])].slice(
        0,
        maxTargetTeamBangbooRecommendations,
      ),
    }
  return selection
}

export function sourceBangbooId(candidate: TeamEngineCandidate) {
  if (candidate.bangbooId) return candidate.bangbooId
  const selection = candidate.bangbooSelection
  if (selection.status === 'selected' || selection.status === 'compatible_fallback')
    return selection.bangbooId
  return null
}

/**
 * A source candidate may carry a minimum star discovered by the Team Engine.
 * Only a raised requirement overrides generic scheme defaults; ordinary S1
 * remains the Engine's baseline and must not be interpreted as ownership.
 */
export function sourceBangbooStar(candidate: TeamEngineCandidate | undefined, bangbooId: string) {
  const selection = candidate?.bangbooSelection
  if (
    !selection ||
    (selection.status !== 'selected' && selection.status !== 'compatible_fallback') ||
    selection.bangbooId !== bangbooId
  )
    return undefined
  return selection.bangbooStar && selection.bangbooStar > 1 ? selection.bangbooStar : undefined
}

export function sourceBangbooStarsById(input: SourceSupportedTargetBangbooInput) {
  const sourceStar = sourceBangbooStar(input.engineCandidate, input.primaryBangbooId)
  return {
    ...(sourceStar ? { [input.primaryBangbooId]: sourceStar } : {}),
    ...input.bangbooStarsById,
  } as BangbooStarsById
}

/** Source-declared alternatives remain in the exact revalidation pool for their primary. */
export function sourceBangbooCandidateIds(input: SourceSupportedTargetBangbooInput) {
  const selection = input.engineCandidate?.bangbooSelection
  if (selection?.status === 'selected' && selection.bangbooId === input.primaryBangbooId)
    return new Set([selection.bangbooId, ...(selection.alternativeBangbooIds ?? [])])
  if (
    selection &&
    (selection.status === 'compatible_fallback' ||
      (selection.status === 'selected' &&
        selection.alternativeBangbooIds?.includes(input.primaryBangbooId)))
  )
    return new Set([input.primaryBangbooId])
  return new Set(
    current31TeamEngineD1Pack.bangbooRules
      .filter((bangboo) => bangboo.releaseState === 'released')
      .map((bangboo) => bangboo.bangbooId),
  )
}
