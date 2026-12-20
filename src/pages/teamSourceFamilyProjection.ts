import { reviewedTeamSourceSlots } from './teamSourceSlots'
import {
  current31TeamCoreAggregation,
  resolveCurrent31TeamFamily,
} from '../decision/current31TeamCoreAggregation'
import { agentCatalog } from '../assault/catalogData'
import { getCurrentAgentDecisionMechanicContract } from '../calculation/currentAgentDecisionMechanicContracts'
import {
  listPreparedBoxDefaultFormations,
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
  for (const proposal of proposals.values()) {
    if (options.primaryForTrio) {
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

type ReviewedCore = { familyId: string; coreAgentIds: readonly string[] }
type CoreScope = { core: ReviewedCore; primary: string; system: string }
const reviewedSlotOverrides = [
  {
    familyId: 'core-ye-dialyn',
    coreAgentIds: ['agent-ye-shunguang', 'agent-dialyn'],
    // 同一套叶瞬光和琉音配置下逐队复算过的同槽替换，见 M7 24-02-04。
    replacements: ['agent-zhao', 'agent-sunna', 'agent-astra'],
  },
  {
    familyId: 'core-severian-dialyn',
    coreAgentIds: ['agent-severian', 'agent-dialyn'],
    // 已发表的同核心打法，分别保留对应出招和配装。
    replacements: [
      'agent-sunna',
      'agent-yuzuha',
      'agent-astra',
      'agent-zhao',
      'agent-roxy',
      'agent-nicole',
    ],
  },
  {
    familyId: 'core-phoenix-velina',
    coreAgentIds: ['agent-phoenix', 'agent-velina'],
    replacements: ['agent-remielle', 'agent-yuzuha', 'agent-nangong'],
  },
  {
    familyId: 'core-promeia-yuzuha',
    coreAgentIds: ['agent-promeia', 'agent-yuzuha'],
    // Community guides compare the same ice driver and Yuzuha with these partners.
    // https://www.icy-veins.com/zenless-zone-zero/promeia-teams
    replacements: ['agent-nangong', 'agent-vivian', 'agent-velina'],
  },
  {
    familyId: 'core-sunbringer-robin',
    coreAgentIds: ['agent-sunbringer', 'agent-robin'],
    // 国服 3.4 同核心替位（含 2026-12-07 扩面 5 队与 2026-12-14 卢西娅 A+ 88 队）。各搭配保留独立评级、手法与邦布。
    replacements: [
      'agent-lucia',
      'agent-norma',
      'agent-ju-fufu',
      'agent-trigger',
      'agent-yuzuha',
      'agent-roxy',
      'agent-rina',
      'agent-astra',
      'agent-dialyn',
      'agent-sunna',
      'agent-koleda',
      'agent-lycaon',
    ],
  },
]
const overrideByTrio = new Map(
  reviewedSlotOverrides.flatMap(({ familyId, coreAgentIds, replacements }) =>
    replacements.map(
      (replacement) =>
        [
          keyOf([...coreAgentIds, replacement]),
          { familyId, coreAgentIds, status: 'aggregated' as const },
        ] as const,
    ),
  ),
)

// Luminize plus Vortex is the shared core here. The third Anomaly agent can
// drive the team without transferring their rotation, build, or rating.
// Phoenix and Miyabi keep their own mechanics-led routes.
// https://www.icy-veins.com/zenless-zone-zero/velina-teams
const remielleVelinaCore = ['agent-remielle', 'agent-velina'] as const
const remielleVelinaTrios = new Set(
  [
    'agent-alice',
    'agent-aria',
    'agent-burnice',
    'agent-grace',
    'agent-jane',
    'agent-nangong',
    'agent-piper',
    'agent-promeia',
    'agent-vivian',
    'agent-yanagi',
  ].map((driver) => keyOf([...remielleVelinaCore, driver])),
)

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
function pinnedFamily(memberIds: Trio): ReviewedCore & {
  status: 'aggregated' | 'exact_only'
  label?: string
} {
  const key = keyOf(memberIds)
  const primary = preparedBoxDefaultPrimary(memberIds)
  const override = overrideByTrio.get(key)
  if (override && (!primary || override.coreAgentIds.includes(primary))) return override
  if (remielleVelinaTrios.has(key) && preparedBoxDefaultSystem(memberIds) === 'attribute_anomaly') {
    return {
      status: 'aggregated',
      familyId: 'core-remielle-velina-triple-anomaly',
      coreAgentIds: remielleVelinaCore,
    }
  }
  const known = resolveCurrent31TeamFamily(memberIds)
  if (known.status === 'aggregated' && (!primary || known.coreAgentIds.includes(primary)))
    return known
  const reviewed = agreeWithReviewedCore(memberIds)
  if (reviewed) return { ...reviewed, status: 'aggregated' }
  return { status: 'exact_only', familyId: 'exact:' + key, coreAgentIds: memberIds }
}

type RatedSlot = {
  core: string[]
  members: Set<string>
  anchors: Set<string>
  familyId: string
}

function indexSourceFamilies() {
  const slots = reviewedTeamSourceSlots
  const sourceFamilies = buildSourceFamilyProjection(slots, {
    establishedFamilies,
    primaryForTrio: preparedBoxDefaultPrimary,
    // A guide's reusable support pair can serve different damage teams. Keep
    // those teams distinct instead of naming both after their shared supports.
    acceptsCore: (core) => core.some((id) => outputAgentIds.has(id)),
  })
  const ratedSlots = new Map<string, RatedSlot>()
  const pinnedKeys = new Set<string>()
  for (const slot of slots) {
    const core = slot[0]!.filter((id) => slot.every((trio) => trio.includes(id))).sort()
    if (core.length !== 2) continue
    const coreKey = keyOf(core)
    for (const trio of slot) {
      const primary = preparedBoxDefaultPrimary(trio)
      const system = preparedBoxDefaultSystem(trio)
      if (!primary || !system || !core.includes(primary)) continue
      const trioKey = keyOf(trio)
      const pinned = pinnedFamily(trio)
      if (pinned.status === 'aggregated') pinnedKeys.add(trioKey)
      const current = pinned.status === 'aggregated' ? pinned : sourceFamilies.get(trioKey)
      if (current && keyOf(current.coreAgentIds) !== coreKey) continue
      const slotKey = `${coreKey}:${primary}:${system}`
      const group = ratedSlots.get(slotKey) ?? {
        core,
        members: new Set<string>(),
        anchors: new Set<string>(),
        familyId: `source-core:${slotKey}`,
      }
      group.members.add(trioKey)
      if (current) {
        group.anchors.add(current.familyId)
      }
      ratedSlots.set(slotKey, group)
    }
  }

  // An exact trio may be offered in two independent slots. Prefer the slot with
  // an existing card, then the slot with more rated replacements. A tie does
  // not establish which pair should own the card.
  const candidates = new Map<string, RatedSlot[]>()
  for (const group of ratedSlots.values()) {
    if (group.members.size < 2 || group.anchors.size > 1) continue
    group.familyId = [...group.anchors][0] ?? group.familyId
    for (const key of group.members) {
      candidates.set(key, [...(candidates.get(key) ?? []), group])
    }
  }
  const compare = (left: RatedSlot, right: RatedSlot) =>
    right.anchors.size - left.anchors.size || right.members.size - left.members.size
  const additions = new Map<string, typeof sourceFamilies>()
  for (const [key, choices] of candidates) {
    if (sourceFamilies.has(key) || pinnedKeys.has(key)) continue
    choices.sort(compare)
    const [first, second] = choices
    if (!first || (second && compare(first, second) === 0)) continue
    const group = additions.get(first.familyId) ?? new Map()
    group.set(key, { familyId: first.familyId, coreAgentIds: first.core })
    additions.set(first.familyId, group)
  }
  const anchoredFamilies = new Set([...ratedSlots.values()].flatMap((slot) => [...slot.anchors]))
  for (const [familyId, group] of additions) {
    if (group.size < 2 && !anchoredFamilies.has(familyId)) continue
    for (const [key, family] of group) sourceFamilies.set(key, family)
  }
  return sourceFamilies
}

let sourceFamilies: ReturnType<typeof indexSourceFamilies> | undefined
let carryAnchoredFamilies: Map<string, { familyId: string; coreAgentIds: string[] }> | undefined

/**
 * Primary-carry-anchored presentation aggregation for admitted trios not already
 * claimed by a reviewed/source 2-agent core. Presentation grouping only — never
 * inherits ratings, bands, or Bangboo choices.
 */
function indexCarryAnchoredFamilies(
  existingSourceFamilies: Map<string, { familyId: string; coreAgentIds: string[] }>,
) {
  const result = new Map<string, { familyId: string; coreAgentIds: string[] }>()
  type Entry = {
    key: string
    memberIds: readonly [string, string, string]
    primary: string
    system: string
    score: number
    orderGroup: number
  }
  const existingCoreByScope = new Map<string, { familyId: string; coreAgentIds: string[] }>()
  for (const formation of listPreparedBoxDefaultFormations()) {
    const key = keyOf(formation.memberIds)
    const source = existingSourceFamilies.get(key)
    if (
      source &&
      source.coreAgentIds.length === 2 &&
      source.coreAgentIds.includes(formation.primary)
    ) {
      const scopeKey = `${keyOf(source.coreAgentIds)}:${formation.primary}:${formation.system}`
      existingCoreByScope.set(scopeKey, source)
    }
  }
  const buckets = new Map<string, Entry[]>()
  for (const formation of listPreparedBoxDefaultFormations()) {
    const key = keyOf(formation.memberIds)
    if (pinnedFamily(formation.memberIds).status === 'aggregated') continue
    if (existingSourceFamilies.has(key)) continue
    const bucketKey = `${formation.primary}:${formation.system}`
    const list = buckets.get(bucketKey) ?? []
    list.push({ ...formation, key })
    buckets.set(bucketKey, list)
  }

  for (const entries of buckets.values()) {
    if (entries.length < 2) {
      const only = entries[0]
      if (only) {
        for (const memberId of only.memberIds) {
          if (memberId === only.primary) continue
          const existing = existingCoreByScope.get(
            `${keyOf([only.primary, memberId])}:${only.primary}:${only.system}`,
          )
          if (existing) {
            result.set(only.key, existing)
            break
          }
        }
      }
      continue
    }
    entries.sort(
      (left, right) =>
        left.orderGroup - right.orderGroup ||
        right.score - left.score ||
        left.key.localeCompare(right.key),
    )
    const remaining = new Map(entries.map((entry) => [entry.key, entry]))

    // First attach any ungrouped trio whose (primary, partner, system) already has a Layer-2 core.
    for (const entry of [...remaining.values()]) {
      const matches = entry.memberIds
        .filter((memberId) => memberId !== entry.primary)
        .map((partner) =>
          existingCoreByScope.get(
            `${keyOf([entry.primary, partner])}:${entry.primary}:${entry.system}`,
          ),
        )
        .filter((match): match is { familyId: string; coreAgentIds: string[] } => Boolean(match))
      if (matches.length === 1) {
        result.set(entry.key, matches[0]!)
        remaining.delete(entry.key)
      }
    }

    // Greedy primary-carry + core-partner 2-agent cores so cards stay
    // compact 1-slot substitutions anchored on the primary carry's strongest duo.
    while (remaining.size >= 2) {
      const partnerStats = new Map<
        string,
        { partner: string; keys: string[]; bestOrderGroup: number; bestScore: number }
      >()
      for (const entry of remaining.values()) {
        for (const memberId of entry.memberIds) {
          if (memberId === entry.primary) continue
          const stat = partnerStats.get(memberId) ?? {
            partner: memberId,
            keys: [],
            bestOrderGroup: Number.MAX_SAFE_INTEGER,
            bestScore: -1,
          }
          stat.keys.push(entry.key)
          if (entry.orderGroup < stat.bestOrderGroup) stat.bestOrderGroup = entry.orderGroup
          if (entry.score > stat.bestScore) stat.bestScore = entry.score
          partnerStats.set(memberId, stat)
        }
      }
      const viable = [...partnerStats.values()].filter((stat) => stat.keys.length >= 2)
      if (!viable.length) break
      viable.sort(
        (left, right) =>
          left.bestOrderGroup - right.bestOrderGroup ||
          right.keys.length - left.keys.length ||
          right.bestScore - left.bestScore ||
          left.partner.localeCompare(right.partner),
      )
      const chosen = viable[0]!
      const primary = remaining.get(chosen.keys[0]!)!.primary
      const system = remaining.get(chosen.keys[0]!)!.system
      const existing = existingCoreByScope.get(
        `${keyOf([primary, chosen.partner])}:${primary}:${system}`,
      )
      const coreAgentIds = existing?.coreAgentIds ?? [primary, chosen.partner]
      const familyId = existing?.familyId ?? `carry-pair:${primary}|${chosen.partner}:${system}`
      for (const key of chosen.keys) {
        result.set(key, { familyId, coreAgentIds })
        remaining.delete(key)
      }
    }
  }
  return result
}

export function resolveTeamPresentationFamily(
  memberIds: Trio,
): ReviewedCore & { status: 'aggregated' | 'exact_only'; label?: string } {
  const known = pinnedFamily(memberIds)
  if (known.status === 'aggregated') return known
  sourceFamilies ??= indexSourceFamilies()
  const key = keyOf(memberIds)
  const source = sourceFamilies.get(key)
  if (source) return { ...source, status: 'aggregated' as const }
  carryAnchoredFamilies ??= indexCarryAnchoredFamilies(sourceFamilies)
  const carryAnchored = carryAnchoredFamilies.get(key)
  return carryAnchored ? { ...carryAnchored, status: 'aggregated' as const } : known
}
