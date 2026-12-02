import { getCurrentWEngineStaticData } from '../gameDataPacks/currentWEngineStaticCatalog'

const sourcePins = {
  'wengine-14160': '9b4c98a5928912aace1a56d845d6054655546430b06d11a168ddde8b1d2446e5',
  'wengine-14166': 'e7db06fa03d11b65bf3c5e32eeb27089ddc17b89b1824023bdc655371b9b1d5d',
} as const
export const isSharpTeamWEngine = (id: string): id is keyof typeof sourcePins =>
  Object.hasOwn(sourcePins, id)

/** Complete, ordered observations from this combat start through the fixed event.
 * Multiple hits of one Aftershock are one activation. A shield grant to three
 * agents in one application is also one trigger. */
export type WeaponTriggerHistory = {
  atSeconds: number
  events: readonly {
    atSeconds: number
    agentId: string
    kind: 'enter_combat' | 'ex_special' | 'apply_shield' | 'aftershock'
  }[]
}

export function isValidWeaponTriggerHistory(history: WeaponTriggerHistory) {
  return (
    !!history &&
    Number.isFinite(history.atSeconds) &&
    history.atSeconds >= 0 &&
    Array.isArray(history.events) &&
    history.events.every(
      (event, index) =>
        !!event &&
        typeof event.agentId === 'string' &&
        event.agentId.length > 0 &&
        ['enter_combat', 'ex_special', 'apply_shield', 'aftershock'].includes(event.kind) &&
        Number.isFinite(event.atSeconds) &&
        event.atSeconds >= 0 &&
        event.atSeconds <= history.atSeconds &&
        (index === 0 || history.events[index - 1]!.atSeconds <= event.atSeconds),
    )
  )
}

type Modifier = { kind: 'modifier'; target: 'own' | 'team'; stat: string; value: number }
type Exclusion = { effectIndex: number; reasons: string[]; effectPath: string }
const paths = {
  'wengine-14160': ['own.combat.crit_', 'own.combat.dmg_.fire', 'own.combat.sharp_dmg_.fire'],
  'wengine-14166': ['own.combat.shield_', 'team.combat.laceration_dmg_', 'team.combat.common_dmg_'],
} as const

export function resolveSharpTeamWEnginePassive(input: {
  engineId: keyof typeof sourcePins
  agentId: string
  refinement: number
  specialtyMatches: boolean
  history?: WeaponTriggerHistory
  multipleStarsongWearers?: boolean
}) {
  const { engineId, refinement, history } = input
  const item = getCurrentWEngineStaticData(engineId)
  const row = item?.passiveParameterTable.find((r) => r.refinement === refinement)
  if (
    !item ||
    item.source.provider !== 'nanoka' ||
    item.source.rawSha256 !== sourcePins[engineId] ||
    !Number.isInteger(refinement) ||
    !row ||
    row.params.length !== 3
  )
    return {
      status: 'unsupported' as const,
      blockers: [`3.4 音擎缺少已核对的被动来源或改装参数：${engineId}。`],
    }
  const effects: Modifier[] = []
  const exclusions: Exclusion[] = []
  const grant = (index: number, stacks = 1) => {
    const path = paths[engineId][index]!
    const target = path.startsWith('team.') ? 'team' : 'own'
    effects.push({
      kind: 'modifier',
      target,
      stat: path.slice(target.length + 1),
      value: row.params[index]! * stacks,
    })
  }
  const exclude = (index: number, reason: string) =>
    exclusions.push({ effectIndex: index, reasons: [reason], effectPath: paths[engineId][index]! })
  if (input.specialtyMatches) {
    grant(0)
    if (history !== undefined && !isValidWeaponTriggerHistory(history))
      return {
        status: 'unsupported' as const,
        blockers: ['音擎触发记录的事件、顺序或结算时间无效。'],
      }
    if (engineId === 'wengine-14166' && input.multipleStarsongWearers) {
      // The source defines two squad-unique effects but no cross-wearer priority.
      // The equipper's outgoing shield bonus is independent of either team effect.
      exclude(1, 'multiple_starsong_wearers_active_source_unverified')
      exclude(2, 'multiple_starsong_wearers_active_source_unverified')
    } else if (!history) {
      exclude(1, 'weapon_trigger_history_unobserved')
      exclude(2, 'weapon_trigger_history_unobserved')
    } else {
      const own = history.events.filter((event) => event.agentId === input.agentId)
      if (engineId === 'wengine-14160') {
        if (
          own.some(
            (event) =>
              (event.kind === 'enter_combat' || event.kind === 'ex_special') &&
              history.atSeconds - event.atSeconds < 25,
          )
        ) {
          grant(1)
          grant(2)
        }
      } else {
        let shieldBuffEnds = 0
        let damageBuffEnds = 0
        let stacks = 0
        for (const { kind, atSeconds } of own) {
          if (kind === 'apply_shield')
            shieldBuffEnds = Math.min(atSeconds + 30, Math.max(shieldBuffEnds, atSeconds) + 20)
          if (kind === 'aftershock') {
            stacks = atSeconds < damageBuffEnds ? Math.min(2, stacks + 1) : 1
            damageBuffEnds = atSeconds + 20
          }
        }
        if (history.atSeconds < shieldBuffEnds) grant(1)
        if (history.atSeconds < damageBuffEnds) grant(2, stacks)
      }
    }
  }
  return {
    status: 'supported' as const,
    active: input.specialtyMatches,
    effects,
    exclusions,
    source: item.source,
  }
}
