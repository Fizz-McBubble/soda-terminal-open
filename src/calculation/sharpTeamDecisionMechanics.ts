import kafka from '../gameDataPacks/data/reviewed-kafka-numeric.3.4.json'
import { canonicalJson, sha256 } from '../application/contentHash'
import { reviewedReleasedTeamDirections } from '../gameDataPacks/active/releasedTeamGuidance'
import type { UpstreamExpressionIR } from './currentUpstreamExpressionIR'

type Expression = UpstreamExpressionIR
const literal = (value: number | string | boolean): Expression => ({ kind: 'literal', value })
const ref = (path: string): Expression => ({ kind: 'reference', path })
const call = (operator: string, ...args: Expression[]): Expression => ({
  kind: 'call',
  operator,
  arguments: args,
})
const zero = literal(0)
const coreLevel = (values: number[]) =>
  call('subscript', ref('char.core'), {
    kind: 'array',
    items: values.map(literal),
  })
const specialty = (name: string, value: Expression) =>
  call('cmpEq', ref('target.char.specialty'), literal(name), value, zero)

// The caller supplies elapsed *game* time from the named observation. An absent
// trigger is kept unknown by planningEffectObservation32. Expiry is exclusive.
function inWindow(age: string, duration: Expression, value: Expression) {
  return call('cmpGE', ref(age), zero, call('cmpLT', ref(age), duration, value, zero), zero)
}

function effect(
  effectId: string,
  receiver: string,
  recipient: 'self' | 'team',
  value: Expression,
  locator: string,
  dependencyKinds: string[],
) {
  const expressionIr: Expression = {
    kind: 'call',
    operator: 'add',
    receiver: ref(receiver),
    arguments: [value],
  }
  const operators = new Set<string>()
  function collect(node: Expression) {
    if (node.kind === 'call') {
      operators.add(node.operator)
      node.arguments.forEach(collect)
    }
  }
  collect(expressionIr)
  return {
    effectId,
    formationWindowPolicy: dependencyKinds.includes('conditional_state')
      ? ('event_snapshot_only' as const)
      : recipient === 'team'
        ? ('static_by_recipient' as const)
        : undefined,
    applicationScope: 'generic',
    recipients: [recipient],
    locator,
    numericExpression: {
      classification: 'upstream_expression_available',
      operators: [...operators].sort(),
      dependencyKinds,
      genericConditionalIdentifiers: [] as string[],
      todoFlagged: false,
      todoBoundary: null,
      expressionSha256: sha256(canonicalJson(expressionIr)),
      expressionIr,
      expressionIrReady: true,
    },
  }
}

const sunCore = 'passive.level.1601501..1601507.desc[0]'
const sunAbility = 'passive.level.1601501..1601507.desc[1]'
const robinCore = 'passive.level.1661501..1661507.desc[0]'
const robinAbility = 'passive.level.1661501..1661507.desc[1]'
const robinSpecial = 'skill.special.description[0].desc'
const sunEffects = [
  effect(
    'core_initial_crit_',
    'ownBuff.initial.crit_',
    'self',
    call('prod', ref('own.initial.crit_dmg_'), literal(0.35)),
    sunCore,
    ['mapped_stat', 'literal'],
  ),
  // Time spent controlling another agent or Drechina is excluded from this clock.
  effect(
    'polar_day_crit_',
    'ownBuff.combat.crit_',
    'self',
    inWindow(
      'polarDayUnpausedSeconds',
      literal(20),
      coreLevel([0.22, 0.25, 0.28, 0.31, 0.34, 0.37, 0.4]),
    ),
    sunCore,
    ['conditional_state', 'character_state', 'literal'],
  ),
  effect(
    'polar_day_defIgn_',
    'ownBuff.combat.defIgn_',
    'self',
    inWindow(
      'polarDayUnpausedSeconds',
      literal(20),
      coreLevel([0.11, 0.125, 0.14, 0.155, 0.17, 0.185, 0.2]),
    ),
    sunCore,
    ['conditional_state', 'character_state', 'literal'],
  ),
  effect(
    'united_wishes_laceration_dmg_',
    'teamBuff.combat.laceration_dmg_',
    'team',
    call(
      'abilityCheck',
      specialty('armorer', inWindow('secondsSinceUnitedWishesGrant', literal(45), literal(0.25))),
      zero,
    ),
    sunAbility,
    ['team_composition', 'conditional_state', 'literal'],
  ),
]

// The defense grant retains the strength of the most recent Backstage entry,
// including its consumed beat. A qualifying early switch shortens the 80 s
// concert but preserves its 15 s defense tail.
const backstageDuration = call('min', literal(80), ref('backstageDurationBeforeExitSeconds'))
const hpSteps = call(
  'min',
  literal(10),
  call(
    'max',
    zero,
    call('binary:/', call('binary:-', ref('own.initial.hp'), literal(16000)), literal(1000)),
  ),
)
const defense = call(
  'prod',
  hpSteps,
  call('sum', literal(44), call('prod', literal(3), ref('char.special'))),
  call('cmpEq', ref('backstageConsumedAccentBeat'), literal(true), literal(1.25), literal(1)),
)
const robinEffects = [
  effect(
    'harmony_shield_dmg_',
    'teamBuff.combat.common_dmg_',
    'team',
    inWindow(
      'secondsSinceTeamHarmonyShieldGrant',
      literal(20),
      coreLevel([0.1, 0.117, 0.133, 0.15, 0.167, 0.183, 0.2]),
    ),
    robinCore,
    ['conditional_state', 'character_state', 'literal'],
  ),
  effect(
    'backstage_def',
    'teamBuff.combat.def',
    'team',
    call(
      'cmpGE',
      backstageDuration,
      zero,
      inWindow('secondsSinceBackstageEntry', call('sum', backstageDuration, literal(15)), defense),
      zero,
    ),
    `${robinSpecial}; ${robinCore}`,
    ['conditional_state', 'mapped_stat', 'character_state', 'literal'],
  ),
  effect(
    'additional_stun_atk',
    'teamBuff.combat.atk',
    'team',
    call(
      'abilityCheck',
      specialty(
        'stun',
        call(
          'min',
          literal(800),
          call('sum', literal(80), call('prod', literal(12), ref('char.lvl'))),
        ),
      ),
      zero,
    ),
    robinAbility,
    ['team_composition', 'character_state', 'literal'],
  ),
]

function resource(
  resource: string,
  producerParameterKeys: string[],
  consumerParameterKeys: string[],
  stateParameterKeys: string[],
) {
  return { resource, producerParameterKeys, consumerParameterKeys, stateParameterKeys }
}

// These are costs and capacities read from skills, not an unconditional runtime
// payment schedule. Legality also depends on form, switching, mode and previous casts.
const sunResourceFacts = {
  parameters: {
    sharpness_entry_gain: 60,
    sharpness_investigation_entry_cooldown_seconds: 180,
    wishfire_per_residual_mark_consumed: 40,
    wishfire_cap: 160,
    wishfire_gather_cost: 120,
    wishfire_assist_cooldown_seconds: 3,
    residual_marks_cap: 3,
  },
  resources: [
    resource(
      'sharpness',
      ['sharpness_entry_gain'],
      [],
      ['sharpness_investigation_entry_cooldown_seconds'],
    ),
    resource(
      'wishfire',
      ['wishfire_per_residual_mark_consumed'],
      ['wishfire_gather_cost'],
      ['wishfire_cap', 'wishfire_assist_cooldown_seconds'],
    ),
    resource('residual_marks', [], [], ['residual_marks_cap']),
  ],
  evidenceLocator: sunCore,
}
const robinResourceFacts = {
  parameters: {
    starglow_per_follow_up: 20,
    starglow_cap: 160,
    starglow_entry_cost: 120,
    follow_up_cooldown_seconds: 10,
    upgraded_follow_up_energy_cost: 40,
    energy_per_team_maim: 15,
    accent_beat_grant: 1,
    accent_beat_cap: 1,
    backstage_accent_cost: 1,
    activated_entry_decibels: 3000,
    investigation_entry_cooldown_seconds: 600,
    armorer_sharpness_per_ultimate: 20,
  },
  resources: [
    resource(
      'starglow',
      ['starglow_per_follow_up'],
      ['starglow_entry_cost'],
      ['starglow_cap', 'follow_up_cooldown_seconds'],
    ),
    resource('accent_beat', ['accent_beat_grant'], ['backstage_accent_cost'], ['accent_beat_cap']),
    resource('energy', ['energy_per_team_maim'], ['upgraded_follow_up_energy_cost'], []),
    resource(
      'decibels',
      ['activated_entry_decibels'],
      [],
      ['investigation_entry_cooldown_seconds'],
    ),
    resource('team_armorer_sharpness', ['armorer_sharpness_per_ultimate'], [], []),
  ],
  evidenceLocator: `${robinCore};${robinAbility};skill.special.description;skill.chain.description`,
}

const kafkaCore = 'passive.level.1651501..1651507.desc[0]'
const kafkaEffects = [
  effect(
    'core_anomProf',
    'ownBuff.combat.anomProf',
    'self',
    coreLevel(kafka.initialPassive.valuesByCoreLevel),
    kafkaCore,
    ['character_state', 'literal'],
  ),
]
// Entering the stance alone is not evidence of a paid EX. Keep the exit cost distinct.
const kafkaResourceFacts = {
  parameters: {
    improvisation_per_ex: 15,
    improvisation_cap: 120,
    echo_cost: 90,
    ex_energy_cost: 20,
    exit_without_ex_energy_cost: 20,
    hunt_round_cap: 3,
  },
  resources: [
    resource('improvisation', ['improvisation_per_ex'], ['echo_cost'], ['improvisation_cap']),
    resource('energy', [], ['ex_energy_cost', 'exit_without_ex_energy_cost'], ['hunt_round_cap']),
  ],
  evidenceLocator: kafkaCore + ';skill.basic.description;skill.special.description',
}

function decision(
  agentId: string,
  externalId: string,
  upstreamKey: string,
  rawSha256: string,
  effects: typeof sunEffects,
  resourceFacts: typeof sunResourceFacts | typeof robinResourceFacts | typeof kafkaResourceFacts,
) {
  const path = `nanoka/3.4/zh/character/${externalId}.json`
  const parameters: Readonly<Record<string, number | undefined>> = resourceFacts.parameters
  const url = `https://static.nanoka.cc/zzz/3.4/zh/character/${externalId}.json`
  const source = {
    repository: 'https://static.nanoka.cc',
    commit: `sha256:${rawSha256}`,
    formulaPath: `${path}#passive.level,skill`,
    rawSha256,
    formulaSha256: sha256(canonicalJson(effects)),
    formulaSha256Definition: 'sha256(canonicalJson(reviewed local effect projections))',
    formulaOrigin: 'soda_reviewed_source_text_decision_projection',
    licenseStatus: 'redistribution_not_confirmed',
    url,
  }
  const functionalInputs = effects.map(({ effectId, locator, numericExpression }) => ({
    inputId: effectId,
    kind: 'source_text_modifier',
    locator,
    numericExpression,
  }))
  return {
    agentId,
    fieldTimeContract: null,
    specialInteractionContract: null,
    resourceContract: {
      agentId,
      gameFactsVersion: '3.4',
      formulaFamily: externalId === '1601' ? 'sharp_damage' : 'standard_direct_damage',
      objectiveTopology:
        externalId === '1601' ? 'sharp' : externalId === '1651' ? 'anomaly' : 'support',
      resourceFlow: {
        ...resourceFacts,
        parameters,
        status: 'partial',
        parameterClassification: 'named_resource_or_state',
        transitionTemplates: [],
        coverageBoundary:
          'Source-backed quantities. Requires legal pre-cast state and party timeline.',
      },
      source: {
        packageId: 'game-base-3.4.0-current',
        profileId: `${path}#${resourceFacts.evidenceLocator}`,
        profileHash: sha256(canonicalJson(resourceFacts)),
      },
    },
    effectContract: {
      externalId,
      upstreamKey,
      effects,
      functionalInputs,
      source,
      runtimeDefaults: {
        references: {},
        source: {
          allStatPath: path,
          allStatSha256: rawSha256,
          mappedStatsPath: path,
          mappedStatsSha256: rawSha256,
        },
      },
    },
    synergyContract: {
      agentId,
      seeds: reviewedReleasedTeamDirections('3.4')
        .filter((team) => team.memberIds.includes(agentId))
        .map((team) => ({
          seedId: team.sourceRefs[0]!.id,
          partnerIds: team.memberIds.filter((id) => id !== agentId),
          system: 'source_reviewed_team',
          primaryOutputSource: 'reviewed_team_membership',
          sourceMapIds: team.sourceRefs.map((source) => `${source.url}#${source.contentHash}`),
          sourceConfidence: team.sourceRefs[0]!.verificationStatus ?? 'reviewed_team_membership',
          applicability: 'current_source_guide',
        })),
    },
    readiness: {
      effectSource: 'specific_expression' as const,
      effectRecipient: 'compiled',
      resourceFlow: 'mechanic_contract_pending',
      fieldTime: 'contract_pending',
      teamSynergy: 'compiled_seed',
      specialInteraction: 'not_applicable',
    },
  }
}

export const sharpTeamDecisionContracts34 = [
  decision(
    'agent-sunbringer',
    '1601',
    'Sunbringer',
    '59cb879dab01a3d143d08f8106186d845000c158cf34aa7e242ac9a4b978f0d1',
    sunEffects,
    sunResourceFacts,
  ),
  decision(
    'agent-robin',
    '1661',
    'Robin',
    '55c8abc0f77b2d65ea02d250db4d3b274379179cdec629f8bd675db6e9f44065',
    robinEffects,
    robinResourceFacts,
  ),
  decision(
    kafka.stableId,
    kafka.externalId,
    'Kafka',
    kafka.source.rawSha256,
    kafkaEffects,
    kafkaResourceFacts,
  ),
]
