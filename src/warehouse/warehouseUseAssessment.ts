import type { DriveDisc } from '../domain/schemas'
import { candidateSetPlanPriority } from '../gameDataPacks/candidateSetPlanPolicy'
import { allowedSetCountPatterns } from '../optimizer/optimizerSetPatterns'
import { twoPieceRecommendationPriority } from '../gameDataPacks/twoPieceSetPolicy'
import { isConstraintCompatible } from './discEnhancementPotential'
import type { WarehouseDemandContext } from './warehouseDemandContexts'
import {
  assessWarehouseContextQuality,
  hasReliableWarehouseDiscRecord,
  warehouseQualityIsAdmitted,
  type WarehouseContextQuality,
} from './warehouseDiscQuality'
import {
  warehouseCompleteBuildImprovements,
  type WarehouseCompleteBuildImprovement,
} from './warehouseCompleteBuildObjective'

export type WarehouseUseAssessment = {
  status: 'keep' | 'develop' | 'cleanup' | 'verify'
  basis:
    | 'active_use'
    | 'quality_reserve'
    | 'poor_seed'
    | 'failed_rolls'
    | 'surplus'
    | 'low_reserve_value'
    | 'no_current_use'
    | 'uncertain_context'
    | 'invalid_record'
  agentId: string | null
  contextId: string | null
  effectiveRolls: number | null
  worthInvestment: boolean
  compatibleAgentIds: string[]
  retainedAgentIds: string[]
  /** Additional positive use only; never absolute quality or a cleanup proof. */
  completeBuildImprovements?: readonly WarehouseCompleteBuildImprovement[]
}
type Entry = { disc: DriveDisc; quality: WarehouseContextQuality }
type Choice = {
  entries: Entry[]
  score: number
  context: WarehouseDemandContext
  secondaryRank: number
}

function setSlotKey(setId: string, slot: number) {
  return `${slot}:${setId}`
}

function indexEntriesBySetSlot(entries: readonly Entry[]) {
  const index = new Map<string, Entry[]>()
  for (const entry of entries) {
    const key = setSlotKey(entry.disc.setId, entry.disc.slot)
    const matching = index.get(key)
    if (matching) matching.push(entry)
    else index.set(key, [entry])
  }
  for (const matching of index.values()) matching.sort(compareEntries)
  return index
}

/** Pick an actual set pattern, not independent winners that cannot form a set.
 * Empty slots are allowed: a missing good disc never admits a bad filler.
 */
function chooseBranch(
  context: WarehouseDemandContext,
  entriesBySetSlot: ReadonlyMap<string, readonly Entry[]>,
  unavailable: ReadonlySet<string>,
): Choice {
  const plan = context.setPlan
  const patterns = allowedSetCountPatterns({
    setPlans: [
      {
        pattern: plan.pattern,
        primarySets: plan.primarySetIds,
        secondarySets: plan.secondarySetIds,
      },
    ],
  })
  let best: Choice = { entries: [], score: 0, context, secondaryRank: Number.POSITIVE_INFINITY }
  for (const pattern of patterns) {
    const secondarySet =
      plan.pattern === '4+2'
        ? Object.keys(pattern).find((setId) => pattern[setId] === 2)
        : undefined
    const primarySet = Object.keys(pattern).find((setId) => pattern[setId] === 4)
    const secondaryRank =
      secondarySet && primarySet
        ? twoPieceRecommendationPriority(secondarySet, context.constraint, primarySet).order
        : 0
    const bySlot = Array.from({ length: 6 }, (_, index) =>
      Object.keys(pattern).flatMap((setId) => {
        const available = entriesBySetSlot
          .get(setSlotKey(setId, index + 1))
          ?.find(({ disc }) => !unavailable.has(disc.id))
        return available ? [available] : []
      }),
    )
    const visit = (
      slot: number,
      picked: Entry[],
      counts: Record<string, number>,
      score: number,
    ) => {
      if (slot === 6) {
        if (
          picked.length > best.entries.length ||
          (picked.length === best.entries.length &&
            (secondaryRank < best.secondaryRank ||
              (secondaryRank === best.secondaryRank && score > best.score)))
        )
          best = { entries: [...picked], score, context, secondaryRank }
        return
      }
      for (const entry of bySlot[slot]!) {
        const set = entry.disc.setId
        if ((counts[set] ?? 0) >= pattern[set]!) continue
        counts[set] = (counts[set] ?? 0) + 1
        picked.push(entry)
        visit(slot + 1, picked, counts, score + entry.quality.score)
        picked.pop()
        counts[set]!--
      }
      visit(slot + 1, picked, counts, score)
    }
    visit(0, [], {}, 0)
  }
  return best
}
function compareEntries(left: Entry, right: Entry) {
  return right.quality.score - left.quality.score || left.disc.id.localeCompare(right.disc.id)
}
function compareChoices(left: Choice, right: Choice) {
  // First use a feasible six-disc branch. Authored priorities apply between
  // feasible branches; missing modern pieces do not invalidate an older build.
  return (
    right.entries.length - left.entries.length ||
    candidateSetPlanPriority(left.context.setPlan) -
      candidateSetPlanPriority(right.context.setPlan) ||
    right.entries.length - left.entries.length ||
    right.score - left.score ||
    left.context.id.localeCompare(right.context.id)
  )
}

function retainNonDominated(
  pool: readonly Entry[],
  weights: WarehouseDemandContext['constraint']['subStatWeights'],
  retain: (entry: Entry) => void,
) {
  const stats = Object.entries(weights)
    .filter(([, weight]) => weight > 0)
    .map(([stat]) => stat)
  const groups = new Map<
    string,
    Array<{
      entry: Entry
      seedLines: string
      values: number[]
    }>
  >()
  const records = pool.map((entry) => {
    const { disc } = entry
    const key = JSON.stringify([
      disc.setId,
      disc.slot,
      disc.mainStat,
      disc.level,
      disc.rarity ?? 'S',
    ])
    const record = {
      entry,
      seedLines: disc.subStats
        .map((line) => line.stat)
        .sort()
        .join('|'),
      values: stats.map((stat) => disc.subStats.find((line) => line.stat === stat)?.value ?? 0),
    }
    const group = groups.get(key)
    if (group) group.push(record)
    else groups.set(key, [record])
    return { key, record }
  })
  for (const { key, record } of records) {
    const { entry, values, seedLines } = record
    const dominated = groups
      .get(key)!
      .some(
        (other) =>
          other.entry.disc.id !== entry.disc.id &&
          (!entry.quality.worthInvestment || other.seedLines === seedLines) &&
          other.values.every((value, index) => value >= values[index]!) &&
          (other.values.some((value, index) => value > values[index]!) ||
            other.entry.disc.id.localeCompare(entry.disc.id) < 0),
      )
    if (!dominated) retain(entry)
  }
}

export function assessWarehouseUses(
  discs: DriveDisc[],
  contexts: WarehouseDemandContext[],
  coverageComplete: boolean,
) {
  const qualities = new Map<string, WarehouseContextQuality[]>()
  const byContext = new Map<string, Entry[]>()
  // Compatibility requires a matching set. Preserve the original context order within it.
  const bySet = new Map<string, WarehouseDemandContext[]>()
  const unweighted = new Set<WarehouseDemandContext>()
  for (const context of contexts) {
    for (const setId of new Set(context.constraint.setIds)) {
      const list = bySet.get(setId)
      if (list) list.push(context)
      else bySet.set(setId, [context])
    }
    if (!Object.values(context.constraint.subStatWeights).some((w) => Number.isFinite(w) && w > 0))
      unweighted.add(context)
  }
  const unknownQualityDiscIds = new Set<string>()
  const capturedCounts = new Map<string, number>()
  for (const disc of discs) capturedCounts.set(disc.id, (capturedCounts.get(disc.id) ?? 0) + 1)
  for (const disc of discs) {
    if (capturedCounts.get(disc.id) !== 1 || !hasReliableWarehouseDiscRecord(disc)) {
      qualities.set(disc.id, [])
      continue
    }
    const matched: WarehouseContextQuality[] = []
    for (const context of bySet.get(disc.setId) ?? []) {
      const quality = assessWarehouseContextQuality(disc, context)
      if (!quality) {
        if (unweighted.has(context) && isConstraintCompatible(disc, context.constraint))
          unknownQualityDiscIds.add(disc.id)
        continue
      }
      matched.push(quality)
      if (!warehouseQualityIsAdmitted(quality)) continue
      const list = byContext.get(context.id)
      if (list) list.push({ disc, quality })
      else byContext.set(context.id, [{ disc, quality }])
    }
    qualities.set(disc.id, matched)
  }
  const retained = new Map<string, WarehouseContextQuality[]>()
  const completeBuildUses = new Map<string, WarehouseCompleteBuildImprovement[]>()
  const completeBuildContexts = new Map<string, WarehouseDemandContext[]>()
  const retain = ({ disc, quality }: Entry) =>
    retained.set(disc.id, [...(retained.get(disc.id) ?? []), quality])
  const groups = new Map<string, WarehouseDemandContext[]>()
  for (const context of contexts.filter(
    (context) => context.demand === 'active' && context.eligibility === 'eligible',
  ))
    groups.set(context.groupId, [...(groups.get(context.groupId) ?? []), context])
  const sources = new Map<string, WarehouseDemandContext[][]>()
  for (const [groupId, branches] of [...groups].sort(([a], [b]) => a.localeCompare(b))) {
    const source = groupId.startsWith('selected:')
      ? 'selected-portfolio'
      : groupId.slice(0, -(branches[0]!.agentId.length + 1))
    sources.set(source, [...(sources.get(source) ?? []), branches])
  }
  const incompleteSearchContexts = new Set<string>()
  const slotIndexes = new Map<string, ReturnType<typeof indexEntriesBySetSlot>>()
  const slotsForContext = (id: string) => {
    let index = slotIndexes.get(id)
    if (!index) {
      index = indexEntriesBySetSlot(byContext.get(id) ?? [])
      slotIndexes.set(id, index)
    }
    return index
  }
  for (const members of sources.values()) {
    let best: Choice[] = []
    let visits = 0
    let exhausted = false
    const rank = (choices: Choice[]) => [
      choices.filter((choice) => choice.entries.length === 6).length,
      choices.reduce((sum, choice) => sum + choice.entries.length, 0),
      -choices.reduce((sum, choice) => sum + candidateSetPlanPriority(choice.context.setPlan), 0),
      choices.reduce((sum, choice) => sum + choice.score, 0),
    ]
    const better = (choices: Choice[]) => {
      const left = rank(choices),
        right = rank(best)
      for (let index = 0; index < left.length; index++) {
        if (left[index] !== right[index]) return left[index]! > right[index]!
      }
      return false
    }
    // A flexible member must not consume the sole branch of a restricted
    // teammate. Explore member order and authored branches together (trios).
    const visit = (
      remaining: WarehouseDemandContext[][],
      selected: Choice[],
      assigned: Set<string>,
    ) => {
      if (++visits > 4096) {
        exhausted = true
        return
      }
      if (!remaining.length) {
        if (better(selected)) best = selected
        return
      }
      remaining.forEach((branches, index) => {
        const choices = branches
          .map((context) => chooseBranch(context, slotsForContext(context.id), assigned))
          .sort(compareChoices)
        const distinct = new Set<string>()
        for (const choice of choices) {
          const key = choice.entries
            .map((entry) => entry.disc.id)
            .sort()
            .join('|')
          if (distinct.has(key)) continue
          distinct.add(key)
          visit(
            remaining.filter((_, other) => other !== index),
            [...selected, choice],
            new Set([...assigned, ...choice.entries.map((entry) => entry.disc.id)]),
          )
        }
      })
    }
    visit(members, [], new Set())
    if (exhausted)
      for (const branches of members)
        for (const context of branches) incompleteSearchContexts.add(context.id)
    for (const choice of best) {
      for (const entry of choice.entries) retain(entry)
      // One admitted development candidate per slot in the chosen branch is
      // enough to support improvement without storing every optimistic seed.
      const seeds = (byContext.get(choice.context.id) ?? [])
        .filter((entry) => entry.quality.worthInvestment)
        .sort(compareEntries)
      const slots = new Set<number>()
      for (const entry of seeds) {
        if (slots.has(entry.disc.slot)) continue
        slots.add(entry.disc.slot)
        retain(entry)
      }
    }
  }
  // A recommendation rank is not proof that another build is disposable.
  // Preserve qualified, non-dominated choices within each actual set/slot/main
  // and growth stage. Never impose a cross-slot quota on an unmarked agent.
  for (const context of contexts.filter((item) => item.eligibility === 'eligible')) {
    const pool = (byContext.get(context.id) ?? []).filter(({ quality }) =>
      context.demand === 'active'
        ? quality.viableNow || quality.worthInvestment
        : quality.premium || quality.functionMain,
    )
    retainNonDominated(pool, context.constraint.subStatWeights, retain)
  }
  const completeBuildCache = new Map<string, readonly WarehouseCompleteBuildImprovement[]>()
  for (const context of coverageComplete ? contexts : []) {
    for (const improvement of warehouseCompleteBuildImprovements(
      discs,
      context,
      completeBuildCache,
    )) {
      const quality = qualities
        .get(improvement.replacementDiscId)
        ?.find((row) => row.context.id === context.id)
      const disc = discs.find((row) => row.id === improvement.replacementDiscId)
      if (
        !disc ||
        capturedCounts.get(disc.id) !== 1 ||
        !hasReliableWarehouseDiscRecord(disc) ||
        !isConstraintCompatible(disc, context.constraint) ||
        (!quality && !context.completeTeamBuild)
      )
        continue
      // A verified whole-team positive use does not supply static roll weights.
      // Retain real quality when available; never manufacture one for this proof.
      if (quality) retain({ disc, quality })
      const previous = completeBuildUses.get(disc.id) ?? []
      if (!previous.some((row) => row.sourceIdentity === improvement.sourceIdentity)) {
        completeBuildUses.set(disc.id, [...previous, improvement])
        completeBuildContexts.set(disc.id, [...(completeBuildContexts.get(disc.id) ?? []), context])
      }
    }
  }
  return new Map(
    discs.map((disc): [string, WarehouseUseAssessment] => {
      const matched = qualities.get(disc.id) ?? []
      const uses = retained.get(disc.id) ?? []
      const eligible = matched.filter((quality) => quality.context.eligibility === 'eligible')
      const provenContexts = completeBuildContexts.get(disc.id) ?? []
      const best = [...(uses.length ? uses : eligible)].sort(
        (a, b) =>
          Number(b.context.demand === 'active') - Number(a.context.demand === 'active') ||
          b.score - a.score,
      )[0]
      const uncertain =
        !coverageComplete ||
        unknownQualityDiscIds.has(disc.id) ||
        matched.some(
          (quality) =>
            warehouseQualityIsAdmitted(quality) && incompleteSearchContexts.has(quality.context.id),
        ) ||
        matched.some(
          (quality) =>
            quality.context.eligibility === 'unknown' &&
            // Unknown applicability cannot prove absence of demand. Apply the
            // same quality bar as a known use, including stricter reserves.
            // Equal stat weights do not establish equivalent set conditions.
            (quality.context.demand === 'active'
              ? quality.viableNow || quality.worthInvestment
              : quality.premium || quality.functionMain) &&
            !eligible.some(
              (known) =>
                known.context.agentId === quality.context.agentId &&
                (quality.context.demand === 'active' ||
                  (known.context.demand === quality.context.demand &&
                    JSON.stringify(known.context.setPlan) ===
                      JSON.stringify(quality.context.setPlan))) &&
                JSON.stringify(Object.entries(known.context.constraint.subStatWeights).sort()) ===
                  JSON.stringify(Object.entries(quality.context.constraint.subStatWeights).sort()),
            ),
        )
      const reliable = capturedCounts.get(disc.id) === 1 && hasReliableWarehouseDiscRecord(disc)
      const worthInvestment = uses.some(
        (quality) => quality.worthInvestment && quality.context.demand === 'active',
      )
      const status = !reliable
        ? 'verify'
        : uses.length
          ? worthInvestment
            ? 'develop'
            : 'keep'
          : provenContexts.length
            ? 'keep'
            : uncertain
              ? 'verify'
              : 'cleanup'
      const basis = !reliable
        ? 'invalid_record'
        : uses.length
          ? uses.some((quality) => quality.context.demand === 'active')
            ? 'active_use'
            : 'quality_reserve'
          : provenContexts.length
            ? 'active_use'
            : uncertain
              ? 'uncertain_context'
              : eligible.length === 0
                ? 'no_current_use'
                : (best?.stopReason ??
                  (!eligible.some((quality) => quality.context.demand === 'active') &&
                  !eligible.some((quality) => quality.premium)
                    ? 'low_reserve_value'
                    : 'surplus'))
      const selectedContext = uses.length ? best?.context : (provenContexts[0] ?? best?.context)
      const selectedQuality = matched.find((row) => row.context.id === selectedContext?.id)
      return [
        disc.id,
        {
          status,
          basis,
          agentId: selectedContext?.agentId ?? null,
          contextId: selectedContext?.id ?? null,
          effectiveRolls: selectedQuality?.effectiveRolls ?? null,
          worthInvestment,
          compatibleAgentIds: [
            ...new Set([
              ...eligible.map((quality) => quality.context.agentId),
              ...provenContexts.map((context) => context.agentId),
            ]),
          ],
          retainedAgentIds: [
            ...new Set([
              ...uses.map((quality) => quality.context.agentId),
              ...provenContexts.map((context) => context.agentId),
            ]),
          ],
          ...(completeBuildUses.has(disc.id)
            ? { completeBuildImprovements: completeBuildUses.get(disc.id)! }
            : {}),
        },
      ]
    }),
  )
}

export { warehouseUseReasons } from '../application/warehouseUseReasons'
