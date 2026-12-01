import { currentReviewedTeamSourceSlotGroups } from '../gameDataPacks/reviewedTeamSourceDirections'
import {
  current31TeamCoreAggregation,
  resolveCurrent31TeamFamily,
} from '../decision/current31TeamCoreAggregation'
import { agentCatalog } from '../assault/catalogData'
import { getCurrentAgentDecisionMechanicContract } from '../calculation/currentAgentDecisionMechanicContracts'
import {
  preparedBoxDefaultPrimary,
  preparedBoxDefaultSystem,
} from '../decision/preparedBoxFormationRanking'

type Trio = readonly [string, string, string]
const keyOf = (members: readonly string[]) => [...members].sort().join('|')
type SourceFamilyOptions = {
  acceptsCore?: (coreAgentIds: readonly string[]) => boolean
  primaryForTrio?: (members: Trio) => string | undefined
  establishedFamilies?: readonly {
    familyId: string
    coreAgentIds: readonly string[]
    variantFormationKeys?: readonly string[]
  }[]
}

/** A source slot is a presentation relationship, never a rating or Bangboo authority. */
export function buildSourceFamilyProjection(
  groups: readonly (readonly Trio[])[],
  options: SourceFamilyOptions = {},
) {
  const establishedByCore = new Map(
    (options.establishedFamilies ?? [])
      .filter((family) => family.coreAgentIds.length === 2)
      .map((family) => [keyOf(family.coreAgentIds), family]),
  )
  const establishedByTrio = new Map(
    (options.establishedFamilies ?? []).flatMap(({ familyId, variantFormationKeys }) =>
      (variantFormationKeys ?? []).map((key) => [key, familyId] as const),
    ),
  )
  const proposals = new Map<
    string,
    { familyId: string; coreAgentIds: string[]; members: Map<string, Trio> }
  >()
  for (const group of groups) {
    const exacts = [...new Map(group.map((members) => [keyOf(members), members])).values()]
    if (exacts.length < 2 || exacts.some((members) => new Set(members).size !== 3)) continue
    const core = exacts[0]!.filter((id) => exacts.every((members) => members.includes(id))).sort()
    if (core.length !== 2) continue
    const coreKey = keyOf(core)
    if (!establishedByCore.has(coreKey) && options.acceptsCore?.(core) === false) continue
    const proposal = proposals.get(coreKey) ?? {
      familyId: establishedByCore.get(coreKey)?.familyId ?? `source-core:${coreKey}`,
      coreAgentIds: core,
      members: new Map<string, Trio>(),
    }
    // Merge only complete, explicitly reviewed replacement slots with the same
    // fixed pair. Union observed trios; never enumerate new combinations.
    for (const members of exacts) proposal.members.set(keyOf(members), members)
    proposals.set(coreKey, proposal)
  }
  const memberships = new Map<string, string[]>()
  for (const [coreKey, proposal] of proposals) {
    if (!establishedByCore.has(coreKey) && options.primaryForTrio) {
      const primaries = new Set<string>()
      for (const [key, members] of proposal.members) {
        const primary = options.primaryForTrio(members)
        if (primary && !proposal.coreAgentIds.includes(primary)) proposal.members.delete(key)
        else if (primary) primaries.add(primary)
      }
      if (primaries.size > 1) proposal.members.clear()
    }
    for (const key of proposal.members.keys()) {
      memberships.set(key, [...(memberships.get(key) ?? []), proposal.familyId])
    }
  }
  const result = new Map<string, { familyId: string; coreAgentIds: string[] }>()
  for (const proposal of proposals.values()) {
    // Different source slots may give a trio different roles. Do not resolve that
    // ambiguity by array order or transitively merge the two teams' cores.
    const keys = [...proposal.members.keys()].filter((key) => {
      const established = establishedByTrio.get(key)
      return established ? established === proposal.familyId : memberships.get(key)?.length === 1
    })
    const establishedKeys =
      establishedByCore.get(keyOf(proposal.coreAgentIds))?.variantFormationKeys ?? []
    if (new Set([...keys, ...establishedKeys]).size < 2) continue
    for (const key of keys)
      result.set(key, { familyId: proposal.familyId, coreAgentIds: proposal.coreAgentIds })
  }
  return result
}

let sourceFamilies: ReturnType<typeof buildSourceFamilyProjection> | undefined

// 同一套叶瞬光和琉音配置下逐队复算过的同槽替换，见 M7 24-02-04。
const yeDialynCore = ['agent-ye-shunguang', 'agent-dialyn'] as const
const yeDialynVariants = new Set(
  ['agent-zhao', 'agent-sunna', 'agent-astra'].map((id) => keyOf([...yeDialynCore, id])),
)

type ReviewedCore = { familyId: string; coreAgentIds: readonly string[] }
type CoreScope = { core: ReviewedCore; primary: string; system: string }

const establishedFamilies = current31TeamCoreAggregation.families.map((family) => ({
  ...family,
  variantFormationKeys:
    family.slotContract.kind === 'one_agent_variant'
      ? family.slotContract.slots[0].allowedAgentIds.map((id) =>
          keyOf([...family.coreAgentIds, id]),
        )
      : [],
}))

function indexReviewedCoreScopes() {
  const scopes: CoreScope[] = []
  for (const core of establishedFamilies) {
    if (core.coreAgentIds.length !== 2) continue
    const members = core.variantFormationKeys
      .map((key) => key.split('|'))
      .filter((ids) => preparedBoxDefaultPrimary(ids))
    if (members.length < 2) continue
    const primaries = new Set(members.map(preparedBoxDefaultPrimary).filter(Boolean))
    const systems = new Set(members.map(preparedBoxDefaultSystem).filter(Boolean))
    const [primary] = primaries
    const [system] = systems
    if (
      primaries.size === 1 &&
      systems.size === 1 &&
      primary &&
      system &&
      core.coreAgentIds.includes(primary)
    )
      scopes.push({
        core: { familyId: core.familyId, coreAgentIds: core.coreAgentIds },
        primary,
        system,
      })
  }
  return scopes
}

let reviewedCoreScopes: CoreScope[] | undefined

function agreeWithReviewedCore(memberIds: Trio) {
  const primary = preparedBoxDefaultPrimary(memberIds)
  if (!primary) return undefined
  const system = preparedBoxDefaultSystem(memberIds)
  reviewedCoreScopes ??= indexReviewedCoreScopes()
  const matches = reviewedCoreScopes.filter(
    (scope) =>
      scope.primary === primary &&
      scope.system === system &&
      scope.core.coreAgentIds.every((id) => memberIds.includes(id)),
  )
  return matches.length === 1 ? matches[0]?.core : undefined
}
const outputAgentIds = new Set<string>(
  agentCatalog
    .filter(
      (agent) =>
        ['damage', 'anomaly', 'rupture', 'armorer'].includes(agent[2]) ||
        (agent[2] === 'defense' &&
          ['primary_field', 'dominant_field'].includes(
            getCurrentAgentDecisionMechanicContract(agent[0])?.fieldTimeContract?.mode ?? '',
          )),
    )
    .map((agent) => agent[0]),
)
export function resolveTeamPresentationFamily(memberIds: Trio) {
  const key = keyOf(memberIds)
  if (yeDialynVariants.has(key))
    return {
      familyId: 'core-ye-dialyn',
      coreAgentIds: yeDialynCore,
      status: 'aggregated' as const,
    }
  const known = resolveCurrent31TeamFamily(memberIds)
  if (known.status === 'aggregated') return known
  const reviewed = agreeWithReviewedCore(memberIds)
  if (reviewed) return { ...reviewed, status: 'aggregated' as const }
  sourceFamilies ??= buildSourceFamilyProjection(currentReviewedTeamSourceSlotGroups(), {
    establishedFamilies,
    primaryForTrio: preparedBoxDefaultPrimary,
    // A guide's reusable support pair can serve different damage teams. Keep
    // those teams distinct instead of naming both after their shared supports.
    acceptsCore: (core) => core.some((id) => outputAgentIds.has(id)),
  })
  const source = sourceFamilies.get(key)
  return source ? { ...source, status: 'aggregated' as const } : known
}
