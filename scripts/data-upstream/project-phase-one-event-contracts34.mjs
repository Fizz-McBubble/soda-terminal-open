import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { format, resolveConfig } from 'prettier'
import { projectNanokaNumeric } from './nanoka-agent-projection.mjs'

const dataDir = fileURLToPath(new URL('../../src/gameDataPacks/data/', import.meta.url))
const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex')
const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'))
const assert = (value, message) => {
  if (!value) throw new Error(message)
}

// The IDs below are numeric *parameter* IDs. skill_list uses a separate numbering
// scheme. Some actions (including Robin's coordinated attack) have no skill_list entry.
// Source action names bind each row to its description before any coefficients are used.
const sunbringer = [
  [
    '普通攻击：执旌',
    'BasicAttackBanner',
    'basic',
    [1601001, 1601002, 1601003, 1601004],
    'erda_active',
  ],
  [
    '普通攻击：斩棘',
    'BasicAttackThorns',
    'basic',
    [1601101, 1601102, 1601103, 1601104],
    'lindwynn_active',
  ],
  ['普通攻击：掷光', 'BasicAttackShieldThrow', 'basic', [1601209], 'third_form_active'],
  [
    '普通攻击：执旌·聚锋',
    'BasicAttackFocus',
    'basic',
    [1601015],
    'wishfire_at_least_120_and_no_chain_teeth_banner_or_wish_core',
  ],
  ['特殊技：焚夜', 'SpecialAttackNight', 'special', [1601105]],
  ['特殊技：燃灯', 'SpecialAttackLamp', 'special', [1601005]],
  [
    '强化特殊技：焚夜·曦生',
    'EXSpecialAttackDawn',
    'exSpecial',
    [1601106],
    'sharp_energy_at_least_30',
  ],
  [
    '强化特殊技：焚夜·曦生（改）',
    'EXSpecialAttackDawnModified',
    'exSpecial',
    [1601115],
    'sharp_energy_at_least_30_after_qualified_erda_action',
  ],
  [
    '强化特殊技：焚夜·长暗终焉',
    'EXSpecialAttackEndOfNight',
    'exSpecial',
    [1601107],
    'consume_chain_teeth',
  ],
  [
    '强化特殊技：燃灯·晦尽',
    'EXSpecialAttackDaybreak',
    'exSpecial',
    [1601006],
    'sharp_energy_at_least_30',
  ],
  [
    '强化特殊技：燃灯·晦尽（改）',
    'EXSpecialAttackDaybreakModified',
    'exSpecial',
    [1601016],
    'sharp_energy_at_least_30_after_qualified_lindwynn_action',
  ],
  [
    '强化特殊技：燃灯·永昼之炬',
    'EXSpecialAttackEternalTorch',
    'exSpecial',
    [1601007],
    'consume_banner',
  ],
  ['冲刺攻击：虚空斩进', 'DashAttackVoid', 'dash', [1601108], 'lindwynn_dodge'],
  ['冲刺攻击：虚实逆转', 'DashAttackReversal', 'dash', [1601008], 'erda_dodge'],
  ['冲刺攻击：巡征·影域穿袭', 'DashAttackShadow', 'dash', [1601014], 'night_patrol_state'],
  ['闪避反击：潜火渐炽', 'DodgeCounterFlame', 'dodgeCounter', [1601109], 'lindwynn_perfect_dodge'],
  ['闪避反击：冷焰凝锋', 'DodgeCounterEdge', 'dodgeCounter', [1601009], 'erda_perfect_dodge'],
  ['连携技：「筑万众之梦」', 'ChainAttackDream', 'chain', [1601110], 'chain_trigger_available'],
  ['连携技：「以挽昼之名」', 'ChainAttackNamesake', 'chain', [1601010], 'chain_trigger_available'],
  [
    '终结技：「此行，共赴前路」',
    'UltimateJourney',
    'ult',
    [1601111],
    'ultimate_decibels_ready_and_no_wish_core',
  ],
  ['终结技：「此愿，重塑万象」', 'UltimateWish', 'ult', [1601011], 'consume_wish_core'],
  [
    '快速支援：无畏驰援',
    'QuickAssistFearless',
    'quickAssist',
    [1601112],
    'quick_assist_trigger_available',
  ],
  [
    '快速支援：锋芒所向',
    'QuickAssistVanguard',
    'quickAssist',
    [1601012],
    'quick_assist_trigger_available',
  ],
  [
    '支援突击：不灭热忱',
    'AssistFollowUpPassion',
    'assistFollowUp',
    [1601113],
    'after_third_form_defensive_assist_or_lighthouse_followup',
  ],
  [
    '支援突击：虔志如初',
    'AssistFollowUpResolve',
    'assistFollowUp',
    [1601013],
    'after_third_form_defensive_assist_or_lighthouse_followup',
  ],
  ['招架支援：坚守之誓', 'DefensiveAssistOath', 'defensiveAssist', [1601201, 1601202, 1601203]],
  [
    '反制支援：希望堡垒',
    'CounterAssistFortress',
    'counterAssist',
    [1601204],
    'successful_counter_against_enemy_control',
  ],
  [
    '支援突击：灯塔，立于苍穹',
    'AssistFollowUpLighthouse',
    'assistFollowUp',
    [1601205],
    'after_counter_assist',
  ],
]
const robin = [
  ['普通攻击：轻奏连音', 'BasicAttackLegato', 'basic', [1661001, 1661002, 1661003]],
  ['冲刺攻击：飘羽踏音', 'DashAttackFeather', 'dash', [1661007], 'after_dodge'],
  [
    '闪避反击：闪烁节拍',
    'DodgeCounterBeat',
    'dodgeCounter',
    [1661008],
    'perfect_dodge_counter_available',
  ],
  ['特殊技：万籁与我同歌', 'SpecialAttackChorus', 'special', [1661004]],
  [
    '特殊技：弦歌相和',
    'SpecialAttackHarmony',
    'special',
    [1661005],
    'concert_other_active_member_hit_and_ten_second_cooldown_ready_and_energy_below_40',
  ],
  [
    '强化特殊技：震律齐鸣',
    'EXSpecialAttackResonance',
    'exSpecial',
    [1661006],
    'concert_other_active_member_hit_and_ten_second_cooldown_ready_and_energy_at_least_40',
  ],
  ['连携技：强音重拍', 'ChainAttackAccent', 'chain', [1661009], 'chain_trigger_available'],
  ['终结技：星辰协奏曲', 'UltimateConcerto', 'ult', [1661010], 'ultimate_decibels_ready'],
  [
    '登场技：星耀时刻',
    'EntrySkillStarglow',
    'quickAssist',
    [1661011],
    'starglow_at_least_120_and_hold_or_combat_switch_in',
  ],
  [
    '快速支援：临时登场',
    'QuickAssistDebut',
    'quickAssist',
    [1661012],
    'quick_assist_trigger_available',
  ],
  ['招架支援：音浪回荡', 'DefensiveAssistEcho', 'defensiveAssist', [1661013, 1661014, 1661015]],
  [
    '反制支援：不息和鸣',
    'CounterAssistHarmony',
    'counterAssist',
    [1661017],
    'successful_counter_against_enemy_control',
  ],
  [
    '支援突击：闪耀应援',
    'AssistFollowUpCheer',
    'assistFollowUp',
    [1661016],
    'after_defensive_assist',
  ],
  [
    '支援突击：完美节拍',
    'AssistFollowUpPerfectBeat',
    'assistFollowUp',
    [1661019],
    'other_member_successfully_countered_enemy_control',
  ],
]

function buildOverlay({ key, root, providerSha, manifest }) {
  const numeric = readJson(join(dataDir, `reviewed-${key}-numeric.3.4.json`))
  const id = numeric.externalId
  const path = `nanoka/3.4/zh/character/${id}.json`
  const bytes = readFileSync(join(root, path))
  const rawSha = sha256(bytes)
  const entries = manifest.items.filter(
    (item) => item.domain === 'character' && item.id === id && item.url === numeric.source.url,
  )
  assert(
    providerSha === numeric.source.providerManifestSha256 &&
      entries.length === 1 &&
      entries[0].sourceVersion === '3.4' &&
      entries[0].sha256 === rawSha &&
      entries[0].bytes === bytes.length &&
      rawSha === numeric.source.rawSha256,
    `Unbound source for ${key}`,
  )
  const raw = JSON.parse(bytes)
  assert(String(raw.id) === id, 'Source agent mismatch')
  const isSharp = key === 'sunbringer'
  if (isSharp)
    assert(
      raw.passive.level['1601501'].desc[0].includes('使用防御力作为招式伤害倍率') &&
        raw.special_element_type.id === 201,
      'Unbound Sunbringer damage type',
    )
  const projected = projectNanokaNumeric(raw).eventContract
  const byId = new Map(projected.events.map((event) => [Number(event.sourceSkillId), event]))
  function bind(sourceName, actionId, damageType, ids, state, hitIndex) {
    const paramId = ids[hitIndex]
    const event = byId.get(paramId)
    assert(event, `Missing parameter: ${paramId}`)
    const sections = raw.skill[event.skill].description.filter(
      (section) => section.name === sourceName,
    )
    assert(
      sections.some((section) => section.desc) &&
        sections.some((section) => section.param?.some((row) => paramId in (row.param ?? {}))),
      `Action/parameter mismatch: ${paramId}`,
    )
    const parry = damageType === 'defensiveAssist'
    const requiredState = parry
      ? ['incoming_light_parry', 'incoming_heavy_parry', 'incoming_chain_parry'][hitIndex]
      : (state ?? null)
    return {
      eventId: event.eventId,
      skill: event.skill,
      actionId,
      hitIndex,
      sourceSkillId: event.sourceSkillId,
      eventGranularity: event.eventGranularity,
      operators: event.operators,
      sourceLocator: event.sourceLocator,
      scalingAttribute: isSharp ? 'def' : 'atk',
      formulaFamily: isSharp ? 'sharp_damage' : 'standard_direct_damage',
      damageType,
      formulaProjection: 'reviewed_source_aggregate',
      formulaBinding: {
        status: 'limited',
        reason:
          paramId === 1661006
            ? 'Base action coefficient only; the extra maximum-HP heavy-hit term requires separate settlement.'
            : 'Source action coefficient; hit timing, condition fulfillment and rotation are separate inputs.',
        requiredState,
        automaticPlanningEligible: !requiredState,
        formalEligible: false,
      },
      // The source explicitly settles Blazeforge against Fire damage bonuses and resistance.
      attribute: isSharp ? 'fire' : 'ether',
      eventModifierRefs: [],
    }
  }
  const bindings = isSharp ? sunbringer : robin
  const events = bindings.flatMap(([name, action, type, ids, state]) =>
    ids.map((_, i) => bind(name, action, type, ids, state, i)),
  )
  if (isSharp) {
    // Both basic descriptions reference the same per-stack Maim coefficient. It is a
    // single conditional settlement, never a fifth stage of either basic attack.
    const maim = bind('普通攻击：斩棘', 'Maim', 'maim', [1601114], 'residual_mark_consumed', 0)
    bind('普通攻击：执旌', 'Maim', 'maim', [1601114], 'residual_mark_consumed', 0)
    events.push(maim)
  }
  assert(
    events.length === byId.size && new Set(events.map((e) => e.eventId)).size === byId.size,
    'Review missing or duplicate parameter rows',
  )
  const activationTerms = isSharp ? ['stun', 'defense', 'armorer'] : ['armorer', 'stun']
  return {
    schema: 'soda-current-agent-event-overlay/v1',
    gameVersion: '3.4',
    agentId: numeric.stableId,
    stableId: numeric.stableId,
    externalId: id,
    upstreamKey: raw.code_name,
    // The action catalog uses the gameplay element for teammate and Bangboo
    // predicates, as does the reviewed numeric runtime contract.
    identity: { ...numeric.identity, attribute: isSharp ? 'fire' : 'ether' },
    baseStats: numeric.baseStats,
    promotionStats: numeric.promotionStats,
    coreStats: numeric.coreStats,
    eventContract: {
      schema: projected.schema,
      operatorKinds: projected.operatorKinds,
      eventDimensions: projected.eventDimensions,
      interpretation: 'reviewed_source_action_parameter_aggregates',
      events,
    },
    teamActivationContract: {
      status: 'compiled',
      predicate: {
        kind: 'category_sum_minimum',
        terms: activationTerms.map((value) => ({ kind: 'specialty', value })),
        minimum: isSharp ? 2 : 1,
        dynamicTerms: [],
        evaluationBoundary: 'base_mindscape_static_team_identity',
        locator: `${id}.json#passive.level.${id}501.desc[1]`,
        normalizedFrom: 'active_at_minimum',
      },
    },
    source: {
      repository: 'https://static.nanoka.cc',
      commit: `sha256:${rawSha}`,
      license: 'redistribution_not_confirmed',
      statsPath: path,
      statsSha256: rawSha.toUpperCase(),
      formulaPath: `${path}#skill.*.param`,
      formulaSha256: sha256(JSON.stringify(events)).toUpperCase(),
      formulaOrigin: 'soda_reviewed_source_aggregate_projection',
      formulaSha256Definition: 'sha256(JSON.stringify(events)); not an upstream formula sheet',
      provider: 'nanoka',
      providerManifestSha256: providerSha.toUpperCase(),
      rawSha256: rawSha.toUpperCase(),
      url: numeric.source.url,
      licenseStatus: 'redistribution_not_confirmed',
    },
  }
}

const root = process.argv[2]
if (!root)
  throw new Error('Usage: project-phase-one-event-contracts34.mjs <frozen-root> [output-directory]')
const provider = readFileSync(join(root, 'nanoka-manifest.json'))
const providerSha = sha256(provider)
const manifest = readJson(join(root, 'nanoka-3.4-detail-manifest.json'))
assert(
  JSON.parse(provider).zzz.live === '3.4' &&
    manifest.version === '3.4' &&
    manifest.providerManifestSha256 === providerSha,
  'Expected frozen 3.4 live source',
)
for (const key of ['sunbringer', 'robin']) {
  const overlay = buildOverlay({ key, root, providerSha, manifest })
  const file = join(process.argv[3] ?? dataDir, `${key}-event-contract.3.4.json`)
  writeFileSync(
    file,
    await format(JSON.stringify(overlay), { ...(await resolveConfig(dataDir)), parser: 'json' }),
  )
  console.log(key, overlay.eventContract.events.length, overlay.source.formulaSha256)
}
