import { rinaCleanupStages32 } from './reviewedRinaCleanupDispatch32'
import agentMechanicCatalog from '../gameDataPacks/generated/current-agent-mechanic-catalog.v1.json' with { type: 'json' }
import phoenixEventOverlay from '../gameDataPacks/data/phoenix-event-contract.3.3.json' with { type: 'json' }
import severianEventOverlay from '../gameDataPacks/data/severian-event-contract.3.3.json' with { type: 'json' }
import sunbringerEventOverlay from '../gameDataPacks/data/sunbringer-event-contract.3.4.json' with { type: 'json' }
import robinEventOverlay from '../gameDataPacks/data/robin-event-contract.3.4.json' with { type: 'json' }
import kafkaEventOverlay from '../gameDataPacks/data/kafka-event-contract.3.4.json' with { type: 'json' }
import { agentCatalog } from '../assault/catalogData'
import { resolvePotentialImage } from '../assault/agentCapabilities'
import { canonicalFactionId } from '../decision/bangbooCompositionIdentity'
import { currentReleasedIdentityMap } from '../gameDataPacks/currentReleasedIdentityMap'
import { currentGameDataSelection } from '../gameDataPacks/currentGameDataSelection'
import { stableContentHash } from '../gameDataPacks/types'
import { agentMechanicCalculationIdentity } from './agentMechanicCalculationIdentity'
import { resolveSourceBoundAdditionalAbility } from '../gameDataPacks/reviewedSourceBoundAdditionalAbility'
import {
  reviewedTeammateActivationMinimum,
  reviewedTeammateActivationTerms,
} from '../gameDataPacks/reviewedTeammateActivationMinimum'
import {
  currentAgentResourceGamePointConversion32,
  currentAgentResourceEventIdentity32,
  getCurrentAgentResourceEvent32,
} from './currentAgentResourceEvents32'

export type AgentEventOperator =
  | {
      kind: 'linear_skill_level'
      base: number
      growthPerLevel: number
      minimumLevel: number
      maximumLevel: number
    }
  | { kind: 'constant'; value: number }

type CatalogAgentContract = (typeof agentMechanicCatalog.items)[number]
type CatalogEvent = CatalogAgentContract['eventContract']['events'][number]
export type CurrentAgentEventContract = Omit<CatalogAgentContract, 'eventContract'> & {
  stableId: string
  source: CatalogAgentContract['source'] & { provider?: string }
  eventContract: Omit<CatalogAgentContract['eventContract'], 'events'> & {
    events: (Omit<CatalogEvent, 'eventModifierRefs'> & {
      eventModifierRefs: string[]
      sourceSkillId?: string
      eventGranularity?: string
      formulaBinding?: {
        status: string
        reason: string
        requiredState: string | null
        automaticPlanningEligible: boolean
        formalEligible: boolean
      }
    })[]
  }
}

export type AgentTeamActivationTerm = {
  kind: 'attribute' | 'specialty' | 'faction'
  value: string
}

export type AgentTeamActivationDynamicTerm =
  | {
      kind: 'self_state_minimum'
      field: 'mindscape'
      minimum: number
      contribution: number
    }
  | {
      kind: 'other_member_capability'
      capability: 'defensive_assist'
      contribution: number
    }

export type AgentTeamActivationPredicate = {
  kind: 'category_sum_minimum'
  terms: AgentTeamActivationTerm[]
  minimum: number
  dynamicTerms: AgentTeamActivationDynamicTerm[]
  evaluationBoundary: 'base_mindscape_static_team_identity' | 'team_identity_and_account_state'
  locator: string
  normalizedFrom: 'active_at_minimum' | 'inactive_when_below_minimum'
}

const stableIdByExternalId = new Map<string, string>([
  ...agentCatalog.map(([stableId, , , externalId]) => [externalId, stableId] as const),
  ...currentReleasedIdentityMap.entries
    .filter((entry) => entry.stableId.startsWith('agent-'))
    .map((entry) => [entry.gameEvidenceId, entry.stableId] as const),
])

export const baseCurrentAgentEventContracts: readonly CurrentAgentEventContract[] = Object.freeze(
  agentMechanicCatalog.items.map((item) => {
    const stableId = stableIdByExternalId.get(item.externalId)
    if (!stableId) throw new Error(`角色机制目录无法解析 current stable id：${item.externalId}`)
    return { ...item, stableId }
  }),
)
const phoenixCurrentAgentEventContract: CurrentAgentEventContract | null =
  currentGameDataSelection.gameVersion === '3.3' || currentGameDataSelection.gameVersion === '3.4'
    ? phoenixEventOverlay
    : null
const severianCurrentAgentEventContract: CurrentAgentEventContract | null =
  currentGameDataSelection.gameVersion === '3.3' || currentGameDataSelection.gameVersion === '3.4'
    ? severianEventOverlay
    : null
const current34EventOverlays =
  currentGameDataSelection.gameVersion === '3.4'
    ? [sunbringerEventOverlay, robinEventOverlay, kafkaEventOverlay]
    : []
export const currentAgentEventContracts: readonly CurrentAgentEventContract[] = Object.freeze([
  ...baseCurrentAgentEventContracts.map((contract) => {
    if (
      contract.stableId !== 'agent-rina' ||
      (currentGameDataSelection.gameVersion !== '3.3' &&
        currentGameDataSelection.gameVersion !== '3.4')
    )
      return contract
    return {
      ...contract,
      eventContract: {
        ...contract.eventContract,
        events: contract.eventContract.events.map((event) => {
          const row = rinaCleanupStages32.find((stage) => stage.eventId === event.eventId)
          return row
            ? { ...event, attribute: row.attribute, sourceSkillId: String(row.skillId) }
            : event
        }),
      },
    }
  }),
  ...(phoenixCurrentAgentEventContract ? [phoenixCurrentAgentEventContract] : []),
  ...(severianCurrentAgentEventContract ? [severianCurrentAgentEventContract] : []),
  ...current34EventOverlays,
])
export const baseCurrentAgentMechanicIdentity = Object.freeze({
  gameVersion: agentMechanicCatalog.gameVersion,
  contentHash: agentMechanicCatalog.contentHash,
  upstreamCommit: agentMechanicCatalog.generatedFrom.commit,
  license: agentMechanicCatalog.generatedFrom.license,
  agentCount: agentMechanicCatalog.coverage.entities,
  eventCount: agentMechanicCatalog.coverage.numericSkillEvents,
})
export const currentAgentMechanicIdentity = Object.freeze({
  gameVersion: phoenixCurrentAgentEventContract
    ? currentGameDataSelection.gameVersion
    : agentMechanicCatalog.gameVersion,
  contentHash: phoenixCurrentAgentEventContract
    ? stableContentHash(currentAgentEventContracts.map(agentMechanicCalculationIdentity))
    : agentMechanicCatalog.contentHash,
  upstreamCommit: agentMechanicCatalog.generatedFrom.commit,
  license: phoenixCurrentAgentEventContract
    ? 'mixed-MIT-and-Nanoka-redistribution-not-confirmed'
    : agentMechanicCatalog.generatedFrom.license,
  agentCount: currentAgentEventContracts.length,
  eventCount: currentAgentEventContracts.reduce(
    (sum, contract) => sum + contract.eventContract.events.length,
    0,
  ),
  additionalSources:
    phoenixCurrentAgentEventContract === null
      ? []
      : [
          {
            agentId: 'agent-phoenix',
            provider: 'Nanoka',
            gameVersion: '3.3',
            sourceSha256: phoenixEventOverlay.source.rawSha256,
            formulaSha256: phoenixEventOverlay.source.formulaSha256,
            licenseStatus: phoenixEventOverlay.source.licenseStatus,
            binding: 'limited_source_parameter_projection',
          },
          ...(severianCurrentAgentEventContract
            ? [
                {
                  agentId: 'agent-severian',
                  provider: 'Nanoka',
                  gameVersion: '3.3',
                  sourceSha256: severianEventOverlay.source.rawSha256,
                  formulaSha256: severianEventOverlay.source.formulaSha256,
                  licenseStatus: severianEventOverlay.source.licenseStatus,
                  binding: 'limited_source_parameter_projection',
                },
              ]
            : []),
          ...current34EventOverlays.map((overlay) => ({
            agentId: overlay.stableId,
            provider: 'Nanoka',
            gameVersion: overlay.gameVersion,
            sourceSha256: overlay.source.rawSha256,
            formulaSha256: overlay.source.formulaSha256,
            licenseStatus: overlay.source.licenseStatus,
            binding: 'limited_source_parameter_projection',
          })),
        ],
})

const contractByStableId = new Map(
  currentAgentEventContracts.map((contract) => [contract.stableId, contract]),
)

if (contractByStableId.size !== currentAgentEventContracts.length)
  throw new Error('角色机制目录存在重复 current stable id')

export function getCurrentAgentEventContract(stableId: string) {
  return contractByStableId.get(stableId) ?? null
}

function matchesActivationTerm(
  identity: (typeof currentAgentEventContracts)[number]['identity'],
  term: AgentTeamActivationPredicate['terms'][number],
) {
  return term.kind === 'faction'
    ? canonicalFactionId(identity.faction) === canonicalFactionId(term.value)
    : identity[term.kind] === term.value
}

/**
 * Upstream count predicates include the owner in their threshold. Product
 * activation is phrased as "another teammate", so remove the owner's static
 * contribution before evaluating the remaining, unordered team members.
 */
export function resolveOtherMemberActivationMinimum(
  stableId: string,
  predicate: AgentTeamActivationPredicate,
) {
  const contract = getCurrentAgentEventContract(stableId)
  if (!contract) throw new Error(`角色机制合同不存在：${stableId}`)
  // The reviewed correction is a floor. New source terms (e.g. Piper's
  // now-native anomaly term) can increase both self count and source minimum.
  const reviewedMinimum = Math.max(
    predicate.minimum,
    reviewedTeammateActivationMinimum(stableId, predicate.minimum),
  )
  const selfContribution = predicate.terms.filter((term) =>
    matchesActivationTerm(contract.identity, term),
  ).length
  const minimum = reviewedMinimum - selfContribution
  if (minimum < 1)
    throw new Error(
      `追加能力不能由角色自身激活：${stableId} (${reviewedMinimum}-${selfContribution})`,
    )
  return minimum
}

export function evaluateAgentEventOperator(operator: AgentEventOperator, skillLevel: number) {
  if (!Number.isInteger(skillLevel))
    return { status: 'unsupported' as const, blockers: ['技能等级必须是整数。'] }
  if (operator.kind === 'constant') return { status: 'supported' as const, value: operator.value }
  if (skillLevel < operator.minimumLevel || skillLevel > operator.maximumLevel)
    return {
      status: 'unsupported' as const,
      blockers: [
        `技能等级 ${skillLevel} 超出来源合同 ${operator.minimumLevel}-${operator.maximumLevel}。`,
      ],
    }
  return {
    status: 'supported' as const,
    value: operator.base + operator.growthPerLevel * (skillLevel - 1),
  }
}

export function resolveCurrentAgentEvent(input: {
  stableId: string
  eventId: string
  skillLevel: number
}) {
  const contract = getCurrentAgentEventContract(input.stableId)
  if (!contract)
    return { status: 'unsupported' as const, blockers: [`角色机制合同不存在：${input.stableId}`] }
  const event = contract.eventContract.events.find(
    (candidate) => candidate.eventId === input.eventId,
  )
  if (!event)
    return {
      status: 'unsupported' as const,
      blockers: [`角色事件不存在：${input.stableId}:${input.eventId}`],
    }
  const damageMultiplier = evaluateAgentEventOperator(
    event.operators.damageMultiplier as AgentEventOperator,
    input.skillLevel,
  )
  const dazeMultiplier = evaluateAgentEventOperator(
    event.operators.dazeMultiplier as AgentEventOperator,
    input.skillLevel,
  )
  const anomalyBuildup = evaluateAgentEventOperator(
    event.operators.anomalyBuildup as AgentEventOperator,
    input.skillLevel,
  )
  if (
    damageMultiplier.status === 'unsupported' ||
    dazeMultiplier.status === 'unsupported' ||
    anomalyBuildup.status === 'unsupported'
  )
    return {
      status: 'unsupported' as const,
      blockers: [
        ...(damageMultiplier.status === 'unsupported' ? damageMultiplier.blockers : []),
        ...(dazeMultiplier.status === 'unsupported' ? dazeMultiplier.blockers : []),
        ...(anomalyBuildup.status === 'unsupported' ? anomalyBuildup.blockers : []),
      ],
    }
  return {
    status: 'supported' as const,
    stableId: input.stableId,
    eventId: input.eventId,
    skillLevel: input.skillLevel,
    damageMultiplier: damageMultiplier.value,
    dazeMultiplier: dazeMultiplier.value,
    anomalyBuildup: anomalyBuildup.value,
    resourceRecovery: resolveCurrentAgentResourceEvent32(input),
    formulaFamily: event.formulaFamily,
    scalingAttribute: event.scalingAttribute,
    damageType: event.damageType,
    eventModifierRefs: event.eventModifierRefs,
    attribute: event.attribute,
    formulaProjection: event.formulaProjection,
    formulaBinding: event.formulaBinding,
    eventGranularity: event.eventGranularity ?? 'source_catalog_row',
    catalogIdentity: currentAgentMechanicIdentity,
    source: contract.source,
  }
}

export function resolveCurrentAgentResourceEvent32(input: {
  stableId: string
  eventId: string
  skillLevel: number
}) {
  const agent = getCurrentAgentEventContract(input.stableId)
  const row = agent && getCurrentAgentResourceEvent32(agent.upstreamKey, input.eventId)
  if (
    !agent ||
    !row ||
    row.source.statsSha256 !== agent.source.statsSha256 ||
    row.source.statsPath !== agent.source.statsPath ||
    currentAgentResourceEventIdentity32.sourceCommit !== agent.source.commit
  )
    return { status: 'unsupported' as const, blockers: ['resource_event_source_identity_unbound'] }
  const operator = (value: { base: number; growthPerLevel: number }): AgentEventOperator => ({
    kind: 'linear_skill_level',
    ...value,
    minimumLevel: 1,
    maximumLevel: 16,
  })
  const energy = evaluateAgentEventOperator(operator(row.event.energy), input.skillLevel)
  const decibels = evaluateAgentEventOperator(operator(row.event.decibels), input.skillLevel)
  if (energy.status !== 'supported' || decibels.status !== 'supported')
    return {
      status: 'unsupported' as const,
      blockers: [
        ...(energy.status !== 'supported' ? energy.blockers : []),
        ...(decibels.status !== 'supported' ? decibels.blockers : []),
      ],
    }
  if (![energy.value, decibels.value].every((value) => Number.isFinite(value) && value >= 0))
    return { status: 'unsupported' as const, blockers: ['invalid_source_resource_value'] }
  return {
    status: 'supported' as const,
    stableId: input.stableId,
    eventId: input.eventId,
    skillLevel: input.skillLevel,
    energy: { value: energy.value, unit: 'upstream_SpRecovery' as const },
    decibels: { value: decibels.value, unit: 'upstream_FeverRecovery' as const },
    gamePointConversion: currentAgentResourceGamePointConversion32,
    sourceRefs: [`${row.source.statsPath}#${row.source.statsSha256}#${input.eventId}`],
    sourceIdentity: currentAgentResourceEventIdentity32,
  }
}

export function evaluateCurrentAgentTeamActivation(input: {
  stableId: string
  memberIds: readonly string[]
  agentState?: { mindscape?: number; potentialImage?: number | null }
}) {
  const contract = getCurrentAgentEventContract(input.stableId)
  if (!contract)
    return { status: 'unsupported' as const, blockers: [`角色机制合同不存在：${input.stableId}`] }
  const activation = contract.teamActivationContract
  const sourceBoundPredicate = resolveSourceBoundAdditionalAbility(
    input.stableId,
    contract.identity,
    'attack',
  )
  if (!sourceBoundPredicate && (activation.status !== 'compiled' || !activation.predicate))
    return {
      status: 'unsupported' as const,
      blockers: [
        activation.status === 'dynamic_context_pending'
          ? `队伍触发条件仍依赖未编译动态上下文。`
          : activation.reason,
      ],
      source: contract.source,
    }
  const members = input.memberIds.map((memberId) => getCurrentAgentEventContract(memberId))
  const missingMemberIds = input.memberIds.filter((_, index) => !members[index])
  if (missingMemberIds.length)
    return {
      status: 'unsupported' as const,
      blockers: [`队伍成员机制合同不存在：${missingMemberIds.join(', ')}`],
      source: contract.source,
    }
  const sourcePredicate = activation.predicate as AgentTeamActivationPredicate | null
  const basePredicate = sourceBoundPredicate ?? {
    ...sourcePredicate!,
    terms: sourcePredicate!.terms,
    minimum: resolveOtherMemberActivationMinimum(input.stableId, sourcePredicate!),
  }
  const predicate = {
    ...basePredicate,
    terms: reviewedTeammateActivationTerms(
      input.stableId,
      basePredicate.terms,
      resolvePotentialImage(input.stableId, input.agentState?.potentialImage) ?? 0,
    ),
  }
  const uniqueOtherMembers = [
    ...new Map(
      members
        .filter((member) => member?.stableId !== input.stableId)
        .map((member) => [member!.stableId, member!] as const),
    ).values(),
  ]
  // Source terms are alternatives. A teammate that matches multiple terms is
  // still one qualifying teammate, and source/member order cannot change it.
  const categoryContribution = uniqueOtherMembers.filter((member) =>
    predicate.terms.some((term) => matchesActivationTerm(member.identity, term)),
  ).length
  let dynamicContribution = 0
  for (const term of predicate.dynamicTerms) {
    if (term.kind === 'self_state_minimum') {
      const value = input.agentState?.[term.field]
      if (typeof value !== 'number' || !Number.isInteger(value) || value < 0)
        return {
          status: 'unsupported' as const,
          blockers: [`队伍触发求值缺少有效角色状态：${term.field}`],
          source: contract.source,
        }
      if (value >= term.minimum) dynamicContribution += term.contribution
      continue
    }
    const hasCapability = uniqueOtherMembers.some((member) =>
      member.eventContract.events.some(
        (event) =>
          term.capability === 'defensive_assist' &&
          event.skill === 'assist' &&
          event.actionId.startsWith('DefensiveAssist'),
      ),
    )
    if (hasCapability) dynamicContribution += term.contribution
  }
  const categorySum = categoryContribution + dynamicContribution
  return {
    status: 'supported' as const,
    active: categorySum >= predicate.minimum,
    categorySum,
    categoryContribution,
    dynamicContribution,
    predicate,
    activationProvenance: sourceBoundPredicate
      ? 'reviewed_source_bound_additional_ability_12'
      : 'compiled_raw_formula',
    rawFormulaStatus: activation.status,
    source: contract.source,
  }
}
