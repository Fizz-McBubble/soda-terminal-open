import {
  FIRST_PLUMAGE_WINDOW_FLAG,
  type CurrentWEngineFormulaRuntime,
} from '../calculation/currentWEnginePersonalPlanningEffects'
import { FIRST_PLUMAGE_STABLE_ID } from '../calculation/reviewedWEngine33'
import {
  currentWEngineSourceRefs,
  getCurrentWEngineStaticData,
} from '../gameDataPacks/currentWEngineStaticCatalog'
import type { ReviewedTemplateEventConditionDeclaration32 } from '../calculation/reviewedTemplateEventConditions32'
import { stableContentHash } from '../gameDataPacks/types'
import type { DriveDisc } from '../domain/schemas'
import type { DevelopmentValueBenchmarkInput } from './developmentValueBenchmarkProjection'

export function equipmentConditionConflict(
  agentId: string,
  discs: readonly DriveDisc[],
  engineKey: string,
) {
  return { agentId, discs, engineKey, reasons: ['音擎声明状态与已核准备轴状态冲突。'] }
}

// Compare a normal hit with no conditional bonus when no state was supplied.
// This coordinate belongs to the calculation, never to the player's observations.
const ordinaryEquipmentWindows = {
  'wengine-14102': {
    field: 'steelCushionHitBehind',
    key: 'SteelCushion:hit_behind',
    hash: '39360E37B6A70E8422CC1EBF6AFB907F139ADC18DD79944EC757ED0F17E94E0D',
  },
  [FIRST_PLUMAGE_STABLE_ID]: {
    field: 'firstPlumageAnomalyCritWindowActive',
    key: FIRST_PLUMAGE_WINDOW_FLAG,
    hash: '006b40349cce50cff242630edec086520ff6f3f196da86e92d935c20794c77ff',
  },
} as const

export function prepareDevelopmentDeclaredEquipmentRuntime(
  declaration: ReviewedTemplateEventConditionDeclaration32 | undefined,
  runtime: CurrentWEngineFormulaRuntime | undefined,
  engineId: string,
  allowOrdinaryDefault = true,
) {
  // Both sides of an engine swap share the player's declaration. Only the
  // active engine receives its flag, so a swap does not change the scene.
  const flags: Record<string, boolean> = {}
  for (const { key, field } of Object.values(ordinaryEquipmentWindows)) {
    const state = declaration?.[field]
    if (typeof state === 'boolean') flags[key] = state
  }
  const identity = Object.keys(flags).length
    ? `:equipment-conditions:${stableContentHash(flags)}`
    : ''
  const unchanged = { conflict: false, runtime, identity, sourceRefs: [] as string[] }
  if (engineId !== 'wengine-14102' && engineId !== FIRST_PLUMAGE_STABLE_ID) return unchanged
  const { field, key, hash } = ordinaryEquipmentWindows[engineId]
  const known = runtime?.flags?.[key]
  const explicit = declaration?.[field]
  if (known !== undefined)
    return { ...unchanged, conflict: typeof explicit === 'boolean' && explicit !== known }
  const playerChoice = declaration?.sourceRefs.includes('player:explicit-fixed-event-comparison')
  if (
    explicit === null ||
    (explicit === undefined && (!allowOrdinaryDefault || (declaration && !playerChoice)))
  )
    return unchanged
  const source = getCurrentWEngineStaticData(engineId)?.source
  if (!source || (source.formulaSha256 ?? source.rawSha256) !== hash) return unchanged
  const value = explicit ?? false
  const sourceRefs = [
    ...currentWEngineSourceRefs(source),
    ...(declaration?.sourceRefs ?? [`ordinary-comparison:no-conditional-bonus:${key}:v1`]),
  ]
  return {
    conflict: false,
    runtime: { ...runtime, flags: { ...runtime?.flags, [key]: value } },
    identity,
    sourceRefs,
  }
}

/** Aria's reviewed preparation permits only its matching enemy stun declaration. */
export function ariaEventDeclarationFailure(
  input: Pick<DevelopmentValueBenchmarkInput, 'eventConditionDeclaration' | 'agentId' | 'discs'>,
  enemyStunned: boolean,
  engineKey: string,
) {
  const declaration = input.eventConditionDeclaration
  const unsupported =
    !!declaration &&
    (declaration.windswept != null ||
      declaration.sunnaDelusionApplied != null ||
      declaration.nangongMisstepApplied != null ||
      declaration.remiellePhaseFlow != null ||
      declaration.whiteWaterBalladCritWindow != null ||
      declaration.whiteWaterBalladAttackWindow != null ||
      declaration.steelCushionHitBehind != null ||
      declaration.firstPlumageAnomalyCritWindowActive != null ||
      (declaration.enemyStunned != null && declaration.enemyStunned !== enemyStunned))
  return unsupported
    ? {
        agentId: input.agentId,
        discs: input.discs,
        engineKey,
        reasons: ['爱芮异常准备轴不接受外来或冲突的额外事件声明。'],
      }
    : null
}
