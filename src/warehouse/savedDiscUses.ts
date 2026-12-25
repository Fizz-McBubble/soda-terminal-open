import { savedDiscTarget } from '../accounts/savedDiscTargets'
import type { AccountPlanningDraft } from '../accounts/types'
import { discGoal, preferenceKey, preferenceOf, type DiscGoal } from '../accounts/discPreference'
import { discSetTarget } from '../accounts/discSetTarget'
import { resolvePlanningDiscReferences } from '../accounts/planningDiscReferences'
import type { DriveDisc } from '../domain/schemas'
import {
  getCandidateWarehouseConstraint,
  getCandidateWarehouseConstraintForTeam,
} from '../gameDataPacks/candidateWarehouseConstraints'
import { targetTeamBuildDirectionConditions } from '../application/targetTeamEffectivePotentialConditions'
import { savedDiscAgentIds } from './discWarehousePlanAssignments'
import type { SavedDiscUse, WarehouseAnalysisInput } from './discWarehouseEvidence'
import {
  assessWarehouseContextQuality,
  hasReliableWarehouseDiscRecord,
} from './warehouseDiscQuality'
import type { WarehouseDemandContext } from './warehouseDemandContexts'

type Candidate = { disc: DriveDisc; reason: SavedDiscUse['reason']; score: number }

// Keep this separate from the publication's quality thresholds. A custom target can
// add a use but cannot be used as negative evidence against any other disc.
export function savedDiscUses(
  input: WarehouseAnalysisInput,
  eligible: DriveDisc[],
  busy: ReadonlySet<string>,
) {
  const uses = new Map<string, SavedDiscUse[]>()
  const owned = new Set(input.roster.agents.filter((a) => a.owned).map((a) => a.agentId))
  const requests: { agentId: string; draft?: AccountPlanningDraft; goal: DiscGoal }[] =
    input.drafts.flatMap((draft) => {
      if (draft.state !== 'saved' || !draft.selection?.agentIds?.length) return []
      const members = draft.selection.agentIds
      if (!members.every((id) => owned.has(id))) return []
      return members.flatMap((agentId) => {
        const goal = savedDiscTarget(
          draft,
          agentId,
          input.accountId,
          input.activePlanIds?.[agentId],
        )
        return goal ? [{ draft, agentId, goal }] : []
      })
    })
  for (const { agentId, discSetGoal } of input.roster.agents) {
    if (!owned.has(agentId) || !discSetGoal || !discGoal(preferenceOf(discSetGoal))) continue
    if (
      !requests.some(
        (r) =>
          r.agentId === agentId &&
          r.draft?.kind === 'agent' &&
          preferenceKey(preferenceOf(r.goal)) === preferenceKey(preferenceOf(discSetGoal)),
      )
    )
      requests.push({ agentId, goal: discSetGoal })
  }
  if (!requests.length) return uses
  const byId = new Map<string, DriveDisc | null>()
  for (const disc of input.discs) byId.set(disc.id, byId.has(disc.id) ? null : disc)
  const bySet = new Map<string, DriveDisc[]>()
  for (const disc of eligible) {
    if (
      busy.has(disc.id) ||
      disc.favorite ||
      !byId.get(disc.id) ||
      !hasReliableWarehouseDiscRecord(disc)
    )
      continue
    const rows = bySet.get(disc.setId) ?? []
    rows.push(disc)
    bySet.set(disc.setId, rows)
  }
  for (const { draft, agentId, goal } of requests) {
    const { sets: chosen, secondarySetIds, mainStats } = preferenceOf(goal)
    const team = draft?.kind === 'team'
    const refs = draft && resolvePlanningDiscReferences(draft)
    if (refs && !refs.consistent) continue
    const ids =
      refs?.referenceIds ??
      input.roster.agents.find((a) => a.agentId === agentId)?.equippedDiscIds ??
      []
    const baseline = ids.flatMap((id) => {
      const d = byId.get(id)
      return d &&
        (draft
          ? savedDiscAgentIds(draft, id).includes(agentId)
          : !chosen || chosen.includes(d.setId) || secondarySetIds?.includes(d.setId))
        ? [d]
        : []
    })
    if (new Set(baseline.map((d) => d.slot)).size !== baseline.length) continue
    const memberIds = draft?.selection.agentIds ?? [agentId]
    const base = team
      ? getCandidateWarehouseConstraintForTeam(agentId, {
          memberIds,
          ...targetTeamBuildDirectionConditions({ memberIds, roster: input.roster }),
        })
      : getCandidateWarehouseConstraint(agentId)
    if (base?.status !== 'candidate') continue
    // A main-stat-only preference can narrow the recommended sets, never claim
    // the whole warehouse. A multi-pair choice is one demand, not N saved plans.
    const plan = chosen ? discSetTarget(chosen, secondarySetIds) : base.setPlans?.[0]
    if (!plan) continue
    const allowed = chosen ? [...chosen, ...(secondarySetIds ?? [])] : base.setIds
    const context: WarehouseDemandContext = {
      id: (draft?.id ?? 'goal') + ':' + agentId,
      groupId: draft?.id ?? agentId,
      investmentBranchKey: 'saved-choice',
      agentId,
      demand: 'active',
      eligibility: 'eligible',
      setPlan: plan,
      constraint: {
        ...base,
        mainStats: { ...base.mainStats, ...mainStats },
        setPlans: [plan],
        setIds: [...allowed],
      },
    }
    const sets: string[] = [...(chosen ?? allowed)]
    if (secondarySetIds) {
      const pairs = secondarySetIds
        .map((id) => {
          const worn = baseline.filter((d) => d.setId === id)
          const slots = new Map<number, number>()
          for (const disc of bySet.get(id) ?? []) {
            if (baseline.some((d) => d.slot === disc.slot)) continue
            const q = assessWarehouseContextQuality(disc, context)
            if (!q || q.stopReason || !(q.viableNow || q.worthInvestment)) continue
            slots.set(disc.slot, Math.max(slots.get(disc.slot) ?? 0, q.weightedRolls))
          }
          const best = [...slots.values()]
            .sort((a, b) => b - a)
            .slice(0, Math.max(0, 2 - worn.length))
          return {
            id,
            worn: worn.length,
            count: worn.length + best.length,
            score: best.reduce((a, b) => a + b, 0),
          }
        })
        .sort(
          (a, b) =>
            b.count - a.count || b.worn - a.worn || b.score - a.score || a.id.localeCompare(b.id),
        )
      if (pairs[0]) sets.push(pairs[0].id)
    }
    const complete =
      baseline.length === 6 &&
      (!chosen ||
        sets.every(
          (id, i) =>
            baseline.filter((d) => d.setId === id).length === (sets.length < 3 && i === 0 ? 4 : 2),
        ))
    const selected = new Set<number>()
    const ranked: Candidate[] = []
    for (const id of sets) {
      const count = sets.length < 3 && id === sets[0] ? 4 : 2
      const filled = baseline.filter((d) => d.setId === id)
      for (const disc of bySet.get(id) ?? []) {
        if (!chosen && !mainStats?.[String(disc.slot) as '4' | '5' | '6']) continue
        const before = baseline.find((d) => d.slot === disc.slot)
        if (before && before.setId !== id) continue
        if (chosen && !before && filled.length >= count) continue
        const quality = assessWarehouseContextQuality(disc, context)
        if (!quality || quality.stopReason) continue
        const prior =
          before && hasReliableWarehouseDiscRecord(before)
            ? assessWarehouseContextQuality(before, context)
            : null
        // Distinct mains and unconfirmed baselines cannot establish a positive replacement.
        // Require more useful rolls without losing any weighted stat at the same main and level or higher.
        const better =
          before &&
          prior &&
          quality.viableNow &&
          disc.mainStat === before.mainStat &&
          disc.level >= before.level &&
          quality.weightedRolls > prior.weightedRolls &&
          before.subStats.every(
            (line) =>
              !(base.subStatWeights[line.stat]! > 0) ||
              (disc.subStats.find((v) => v.stat === line.stat)?.value ?? 0) >= line.value,
          )
        const gap = !before || (!!before && !prior && hasReliableWarehouseDiscRecord(before))
        const reason =
          better && (complete || !draft)
            ? 'replacement'
            : gap && quality.viableNow
              ? 'gap'
              : quality.worthInvestment &&
                  (!prior || quality.usefulLines >= prior.usefulLines || quality.premium)
                ? 'potential'
                : undefined
        if (reason) ranked.push({ disc, reason, score: quality.score })
      }
    }
    // A physical slot can fill only one gap. Do not reserve every matching copy.
    const priority = { replacement: 0, gap: 1, potential: 2 }
    const remaining = new Map(
      sets.map((id, i) => [
        id,
        (sets.length < 3 && i === 0 ? 4 : 2) - baseline.filter((d) => d.setId === id).length,
      ]),
    )
    for (const { disc, reason } of ranked.sort(
      (a, b) =>
        priority[a.reason] - priority[b.reason] ||
        b.score - a.score ||
        a.disc.id.localeCompare(b.disc.id),
    )) {
      if (selected.has(disc.slot)) continue
      if (chosen && !baseline.some((d) => d.slot === disc.slot)) {
        const free = remaining.get(disc.setId) ?? 0
        if (free <= 0) continue
        remaining.set(disc.setId, free - 1)
      }
      selected.add(disc.slot)
      const rows = uses.get(disc.id) ?? []
      const scope = team ? 'team' : 'agent'
      if (
        !rows.some((row) => row.agentId === agentId && row.scope === scope && row.reason === reason)
      )
        rows.push({ agentId, scope, reason })
      uses.set(disc.id, rows)
    }
  }
  return uses
}
