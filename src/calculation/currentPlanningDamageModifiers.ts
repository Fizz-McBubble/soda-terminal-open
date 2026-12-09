import { sourceStunAppliesOutsideStun32 } from './sourceBoundStunApplication32'

/** Sourced modifier domains, recipient binding and event scope matching; no damage calculation. */
export type SourceBackedPlanningEffectBucket = {
  bucketId: string
  effectKey: string
  effectId?: string
  applicationScope?: 'generic' | 'event_only'
  /** A reviewed occurrence adapter can bind a bucket to one real source event
   * without inventing an upstream eventModifierRefs entry. */
  boundEventId?: string
  formulaFamily?: 'sharp_damage'
  /** Equipped Bloodwing party effect. A timed consumer must first prove activation. */
  requiresBloodwingWindow?: true
  providerAgentId: string
  recipientAgentIds: string[]
  receiverPath: string | null
  damageType: string | null
  action: string | null
  attribute: string | null
  value: number
  application:
    | 'attack_percent'
    | 'attack_flat'
    | 'flat_damage'
    | 'anomaly_proficiency_flat'
    | 'anomaly_mastery_flat'
    | 'defense_percent'
    | 'defense_flat'
    | 'hp_percent'
    | 'hp_flat'
    | 'impact_percent'
    | 'impact_flat'
    | 'energy_regen_percent'
    | 'energy_regen_flat'
    | 'shield_percent'
    | 'daze_increase'
    | 'daze_reduction'
    | 'laceration_damage'
    | 'sharp_damage_bonus'
    | 'sheer_force'
    | 'sheer_damage_bonus'
    | 'direct_damage_bonus'
    | 'buff_bonus'
    | 'vulnerability'
    | 'stun_damage_bonus'
    | 'motion_value_multiplier'
    | 'crit_rate'
    | 'crit_damage'
    | 'damage_bonus'
    | 'defense_reduction'
    | 'defense_ignore'
    | 'resistance_reduction'
    | 'resistance_ignore'
    | 'penetration_ratio'
    | 'outside_direct_event_formula'
  sourceRefs: string[]
  /** Current observed holder of a transferable passive; never a team-wide grant. */
  sourceReceiverObservation?: {
    engineId: string
    memberIds: string[]
    recipientAgentId?: string
    activeProviderAgentId?: string
  }
  /** Locked four-piece node evaluated against the provider's event-final panel. */
  sourceDiscFormula?: {
    setId: string
    equippedPieces: number
    formulaSha256: string
    runtime: {
      flags?: Readonly<Record<string, boolean>>
      numbers?: Readonly<Record<string, number>>
      accumulators?: Readonly<Record<string, number>>
    }
  }
  /** Source expression retained for event-final-stat dependency evaluation, including zero previews. */
  sourceFormula?: {
    engineId: string
    refinement: number
    effectIndex: number
    finalStatReferences: string[]
    runtime?: {
      flags?: Readonly<Record<string, boolean>>
      numbers?: Readonly<Record<string, number>>
      accumulators?: Readonly<Record<string, number>>
    }
  }
}

export type SourceBackedEquipmentModifierBucket = Omit<
  SourceBackedPlanningEffectBucket,
  'effectKey' | 'receiverPath' | 'damageType'
> & {
  effectKey: string
  /** Preserve the source stage for combat-only conversions; null means unclassified. */
  receiverPath: string | null
  damageType: null
}

type DirectDamageModifiers = {
  flatDamage: number
  anomalyProficiencyFlat: number
  anomalyMasteryFlat: number
  attackPercent: number
  attackFlat: number
  defensePercent: number
  defenseFlat: number
  hpPercent: number
  hpFlat: number
  impactPercent: number
  impactFlat: number
  lacerationDamage: number
  sharpDamageBonus: number
  sheerForce: number
  sheerDamageBonus: number
  directDamageBonus: number
  buffBonus: number
  vulnerability: number
  stunDamageBonus: number
  nonStunnedStunDamageBonus: number
  motionValueMultiplier: number
  critRate: number
  critDamage: number
  damageBonus: number
  defenseReduction: number
  defenseIgnore: number
  resistanceReduction: number
  resistanceIgnore: number
  penetrationRatio: number
}

/** Catalog adapter accepts only reviewed family/scaling pairs, never specialty guesses. */
export function getPlanningDamageEventSemantics(event: {
  formulaFamily?: string
  scalingAttribute?: string
  formulaProjection?: string
}) {
  if (event.formulaProjection === 'raw_only') return null
  if (event.formulaFamily === undefined && event.scalingAttribute === undefined)
    return {
      family: 'direct' as const,
      scalingAttribute: 'attack' as const,
      authority: 'legacy_attack_only_catalog' as const,
    }
  if (event.formulaFamily === 'standard_direct_damage' && event.scalingAttribute === 'atk')
    return {
      family: 'direct' as const,
      scalingAttribute: 'attack' as const,
      authority: 'typed_catalog' as const,
    }
  if (event.formulaFamily === 'standard_direct_damage' && event.scalingAttribute === 'def')
    return {
      family: 'direct' as const,
      scalingAttribute: 'defense' as const,
      authority: 'typed_catalog' as const,
    }
  if (event.formulaFamily === 'sharp_damage' && event.scalingAttribute === 'def')
    return {
      family: 'sharp' as const,
      scalingAttribute: 'defense' as const,
      authority: 'typed_catalog' as const,
    }
  if (event.formulaFamily === 'sheer_damage' && event.scalingAttribute === 'sheerForce')
    return {
      family: 'sheer' as const,
      scalingAttribute: 'sheerForce' as const,
      authority: 'typed_catalog' as const,
    }
  return null
}

export const panMeridianFlowIncomingReference32 = 'panMeridianFlowIncomingAgentId32'
export const panMeridianFlowEffectKey32 = 'agent-pan-yinhu:core_sheerForce'

/** A single observed transfer is never inferred from a notOwnBuff receiver. */
export function bindPanMeridianFlowRecipient32(input: {
  value: unknown
  memberIds: readonly string[]
  references?: Readonly<Record<string, unknown>>
}) {
  if (input.value === 0) return { status: 'supported' as const, recipientAgentIds: [] as string[] }
  const target = input.references?.[panMeridianFlowIncomingReference32]
  if (
    typeof input.value !== 'number' ||
    !Number.isFinite(input.value) ||
    typeof target !== 'string' ||
    target === 'agent-pan-yinhu' ||
    !input.memberIds.includes(target) ||
    !input.memberIds.includes('agent-pan-yinhu') ||
    new Set(input.memberIds).size !== input.memberIds.length
  )
    return {
      status: 'unsupported' as const,
      blockers: ['潘引壶经络舒畅非零转交须明确唯一的下一位合格入场成员，不能广播到队伍。'],
    }
  return { status: 'supported' as const, recipientAgentIds: [target] }
}

export function recipientIds(input: {
  targetKinds: readonly string[]
  providerAgentId: string
  memberIds: readonly string[]
  receiverPath?: string | null
  effectKey?: string
  declaredRecipientAgentIds?: readonly string[]
}) {
  if (
    ['agent-soukaku:core_atk', 'agent-seth:core_anomProf'].includes(input.effectKey ?? '') &&
    input.declaredRecipientAgentIds !== undefined
  ) {
    const ids = input.declaredRecipientAgentIds
    return ids.length === 1 && input.memberIds.includes(ids[0]!) ? [...ids] : []
  }
  if (input.effectKey === panMeridianFlowEffectKey32) {
    const ids = input.declaredRecipientAgentIds
    return ids?.length === 1 && ids[0] !== input.providerAgentId && input.memberIds.includes(ids[0])
      ? [...ids]
      : []
  }
  if (input.effectKey === 'agent-astra:core_atk') {
    const ids = input.declaredRecipientAgentIds
    return ids &&
      ids.length <= 2 &&
      ids.includes(input.providerAgentId) &&
      new Set(ids).size === ids.length &&
      ids.every((id) => input.memberIds.includes(id))
      ? [...ids]
      : []
  }
  if (input.receiverPath?.startsWith('notOwnBuff.'))
    return input.memberIds.filter((id) => id !== input.providerAgentId)
  if (input.targetKinds.includes('self')) return [input.providerAgentId]
  if (input.targetKinds.includes('active_agent')) return [input.memberIds[0]]
  // Enemy debuffs and team buffs are both applied against each member's own
  // fixed event damage. This records the shared source once per recipient,
  // rather than inventing an owner-damage bucket.
  return [...input.memberIds]
}

export function applicationForReceiver(receiverPath: string | null) {
  if (!receiverPath) return 'outside_direct_event_formula' as const
  if (receiverPath === 'enemyDebuff.common.stun_') return 'stun_damage_bonus' as const
  if (receiverPath === 'ownBuff.combat.stun_') return 'stun_damage_bonus' as const
  if (receiverPath.includes('.initial.')) return 'outside_direct_event_formula' as const
  if (/(ownBuff|notOwnBuff|teamBuff)\..*\.anomProf$/.test(receiverPath))
    return 'anomaly_proficiency_flat' as const
  if (/(ownBuff|notOwnBuff|teamBuff)\..*\.anomMas$/.test(receiverPath))
    return 'anomaly_mastery_flat' as const
  if (/(ownBuff|notOwnBuff|teamBuff)\..*\.flat_dmg$/.test(receiverPath))
    return 'flat_damage' as const
  if (/(ownBuff|notOwnBuff|teamBuff)\..*\.pen_$/.test(receiverPath))
    return 'penetration_ratio' as const
  if (/(ownBuff|notOwnBuff|teamBuff)\..*\.laceration_dmg_?$/.test(receiverPath))
    return 'laceration_damage' as const
  if (/(ownBuff|notOwnBuff|teamBuff)\..*\.sharp_dmg_?$/.test(receiverPath))
    return 'sharp_damage_bonus' as const
  if (/(ownBuff|notOwnBuff|teamBuff)\..*\.sheer_dmg_?$/.test(receiverPath))
    return 'sheer_damage_bonus' as const
  if (/(ownBuff|notOwnBuff|teamBuff)\..*\.sheerForce$/.test(receiverPath))
    return 'sheer_force' as const
  if (/(ownBuff|notOwnBuff|teamBuff)\..*\.direct_dmg_?$/.test(receiverPath))
    return 'direct_damage_bonus' as const
  if (/(ownBuff|notOwnBuff|teamBuff)\..*\.buff_?$/.test(receiverPath)) return 'buff_bonus' as const
  if (
    /enemyDebuff\..*\.dmgInc_?(?:\.(?:physical|fire|ice|electric|ether|wind))?$/.test(receiverPath)
  )
    return 'vulnerability' as const
  if (/(ownBuff|notOwnBuff|teamBuff)\..*\.mv_mult_?$/.test(receiverPath))
    return 'motion_value_multiplier' as const
  if (/(ownBuff|notOwnBuff|teamBuff)\..*\.def_?$/.test(receiverPath))
    return receiverPath.endsWith('_') ? ('defense_percent' as const) : ('defense_flat' as const)
  if (/enemyDebuff\..*\.defRed_?$/.test(receiverPath)) return 'defense_reduction' as const
  if (
    /(ownBuff|notOwnBuff|teamBuff)\..*\.defIgn_?(?:\.(?:physical|fire|ice|electric|ether|wind))?$/.test(
      receiverPath,
    )
  )
    return 'defense_ignore' as const
  if (/enemyDebuff\..*\.resRed_?/.test(receiverPath)) return 'resistance_reduction' as const
  if (/(ownBuff|notOwnBuff|teamBuff)\..*\.resIgn_?/.test(receiverPath))
    return 'resistance_ignore' as const
  if (/(ownBuff|notOwnBuff|teamBuff)\..*\.crit_dmg_?$/.test(receiverPath))
    return 'crit_damage' as const
  if (/(ownBuff|notOwnBuff|teamBuff)\..*\.crit_?(\.|$)/.test(receiverPath))
    return 'crit_rate' as const
  if (/(ownBuff|notOwnBuff|teamBuff)\..*\.atk_$/.test(receiverPath))
    return 'attack_percent' as const
  if (/(ownBuff|notOwnBuff|teamBuff)\..*\.atk(\.|$)/.test(receiverPath))
    return 'attack_flat' as const
  if (/(ownBuff|notOwnBuff|teamBuff)\..*\.hp_$/.test(receiverPath)) return 'hp_percent' as const
  if (/(ownBuff|notOwnBuff|teamBuff)\..*\.hp$/.test(receiverPath)) return 'hp_flat' as const
  if (/(ownBuff|notOwnBuff|teamBuff)\..*\.impact_$/.test(receiverPath))
    return 'impact_percent' as const
  if (/(ownBuff|notOwnBuff|teamBuff)\..*\.impact$/.test(receiverPath)) return 'impact_flat' as const
  if (/(ownBuff|notOwnBuff|teamBuff)\..*\.enerRegen_$/.test(receiverPath))
    return 'energy_regen_percent' as const
  if (/(ownBuff|notOwnBuff|teamBuff)\..*\.enerRegen$/.test(receiverPath))
    return 'energy_regen_flat' as const
  if (/(ownBuff|notOwnBuff|teamBuff)\..*\.dazeInc_$/.test(receiverPath))
    return 'daze_increase' as const
  if (/(ownBuff|notOwnBuff|teamBuff)\..*\.dazeRed_$/.test(receiverPath))
    return 'daze_reduction' as const
  if (/(ownBuff|teamBuff|enemyDebuff)\..*(common_dmg_|dmgInc_|\.dmg_|\.buff_$)/.test(receiverPath))
    return 'damage_bonus' as const
  return 'outside_direct_event_formula' as const
}

export function emptyModifiers(): DirectDamageModifiers {
  return {
    flatDamage: 0,
    anomalyProficiencyFlat: 0,
    anomalyMasteryFlat: 0,
    attackPercent: 0,
    attackFlat: 0,
    defensePercent: 0,
    defenseFlat: 0,
    hpPercent: 0,
    hpFlat: 0,
    impactPercent: 0,
    impactFlat: 0,
    lacerationDamage: 0,
    sharpDamageBonus: 0,
    sheerForce: 0,
    sheerDamageBonus: 0,
    directDamageBonus: 0,
    buffBonus: 0,
    vulnerability: 0,
    stunDamageBonus: 0,
    nonStunnedStunDamageBonus: 0,
    motionValueMultiplier: 0,
    critRate: 0,
    critDamage: 0,
    damageBonus: 0,
    defenseReduction: 0,
    defenseIgnore: 0,
    resistanceReduction: 0,
    resistanceIgnore: 0,
    penetrationRatio: 0,
  }
}

export function addModifier(
  target: DirectDamageModifiers,
  bucket: SourceBackedPlanningEffectBucket,
) {
  if (
    bucket.application === 'outside_direct_event_formula' ||
    bucket.application === 'shield_percent' ||
    bucket.application === 'daze_increase' ||
    bucket.application === 'daze_reduction' ||
    bucket.application === 'energy_regen_percent' ||
    bucket.application === 'energy_regen_flat'
  )
    return
  if (bucket.application === 'attack_percent') target.attackPercent += bucket.value
  if (bucket.application === 'flat_damage') target.flatDamage += bucket.value
  if (bucket.application === 'anomaly_proficiency_flat')
    target.anomalyProficiencyFlat += bucket.value
  if (bucket.application === 'anomaly_mastery_flat') target.anomalyMasteryFlat += bucket.value
  if (bucket.application === 'attack_flat') target.attackFlat += bucket.value
  if (bucket.application === 'defense_percent') target.defensePercent += bucket.value
  if (bucket.application === 'defense_flat') target.defenseFlat += bucket.value
  if (bucket.application === 'hp_percent') target.hpPercent += bucket.value
  if (bucket.application === 'hp_flat') target.hpFlat += bucket.value
  if (bucket.application === 'impact_percent') target.impactPercent += bucket.value
  if (bucket.application === 'impact_flat') target.impactFlat += bucket.value
  if (bucket.application === 'laceration_damage') target.lacerationDamage += bucket.value
  if (bucket.application === 'sharp_damage_bonus') target.sharpDamageBonus += bucket.value
  if (bucket.application === 'sheer_force') target.sheerForce += bucket.value
  if (bucket.application === 'sheer_damage_bonus') target.sheerDamageBonus += bucket.value
  if (bucket.application === 'direct_damage_bonus') target.directDamageBonus += bucket.value
  if (bucket.application === 'buff_bonus') target.buffBonus += bucket.value
  if (bucket.application === 'vulnerability') target.vulnerability += bucket.value
  if (bucket.application === 'stun_damage_bonus') {
    target.stunDamageBonus += bucket.value
    const outsideStun = sourceStunAppliesOutsideStun32(bucket)
    if (outsideStun === null) target.nonStunnedStunDamageBonus = Number.NaN
    else if (outsideStun) target.nonStunnedStunDamageBonus += bucket.value
  }
  if (bucket.application === 'motion_value_multiplier') target.motionValueMultiplier += bucket.value
  if (bucket.application === 'crit_rate') target.critRate += bucket.value
  if (bucket.application === 'crit_damage') target.critDamage += bucket.value
  if (bucket.application === 'damage_bonus') target.damageBonus += bucket.value
  if (bucket.application === 'defense_reduction') target.defenseReduction += bucket.value
  if (bucket.application === 'defense_ignore') target.defenseIgnore += bucket.value
  if (bucket.application === 'resistance_reduction') target.resistanceReduction += bucket.value
  if (bucket.application === 'resistance_ignore') target.resistanceIgnore += bucket.value
  if (bucket.application === 'penetration_ratio') target.penetrationRatio += bucket.value
}

export function matchesEventScope(
  bucket: Pick<
    SourceBackedPlanningEffectBucket,
    | 'applicationScope'
    | 'effectId'
    | 'attribute'
    | 'damageType'
    | 'action'
    | 'boundEventId'
    | 'formulaFamily'
    | 'requiresBloodwingWindow'
  >,
  event: {
    eventId?: string
    actionId: string
    skill: string
    damageType?: string
    damageTypes?: readonly string[]
    eventModifierRefs?: readonly string[]
    formulaFamily?: string
  },
  memberAttribute: string,
) {
  if (bucket.requiresBloodwingWindow) return false
  if (bucket.formulaFamily && bucket.formulaFamily !== event.formulaFamily) return false
  if (bucket.boundEventId !== undefined && bucket.boundEventId !== event.eventId) return false
  if (
    bucket.applicationScope === 'event_only' &&
    (!bucket.effectId || !event.eventModifierRefs?.includes(bucket.effectId))
  )
    return false
  if (bucket.attribute && bucket.attribute !== memberAttribute) return false
  if (
    bucket.damageType &&
    bucket.damageType !== event.damageType &&
    !event.damageTypes?.includes(bucket.damageType)
  )
    return false
  if (!bucket.action) return true
  if (bucket.action === 'basic_attack')
    return event.skill === 'basic' && !event.actionId.startsWith('DashAttack')
  if (bucket.action === 'basic')
    return event.skill === 'basic' && !event.actionId.startsWith('DashAttack')
  if (bucket.action === 'dash') return event.actionId.startsWith('DashAttack')
  if (bucket.action === 'dodge_counter') return event.actionId.startsWith('DodgeCounter')
  if (bucket.action === 'ex_special') return event.actionId.startsWith('EXSpecialAttack')
  if (bucket.action === 'chain') return event.actionId.startsWith('ChainAttack')
  if (bucket.action === 'ultimate') return event.actionId.startsWith('Ultimate')
  if (bucket.action === 'aftershock')
    return event.damageType === 'aftershock' || event.damageTypes?.includes('aftershock') === true
  return false
}
