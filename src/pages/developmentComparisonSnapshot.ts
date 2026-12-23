import type { DevelopmentCandidateAlternativesQueryResult } from '../application/calculationQueryContract'
import type { PersonalDevelopmentCandidatesResult } from '../application/publicPersonalDevelopment'

export type DevelopmentComparisonSnapshot =
  | DevelopmentCandidateAlternativesQueryResult
  | PersonalDevelopmentCandidatesResult
export type DevelopmentComparisonData = Omit<DevelopmentCandidateAlternativesQueryResult, 'runId'>

/** UI operation identity; a personal session is never registered as an account decision run. */
export function developmentComparisonIdentity(snapshot: DevelopmentComparisonSnapshot) {
  return 'sessionId' in snapshot ? `personal:${snapshot.sessionId}` : snapshot.runId
}

// Compare full physical loadouts, never scores, labels, display order or ranks.
export function rematchOutcome(
  previous: DevelopmentComparisonSnapshot,
  fresh: DevelopmentComparisonSnapshot,
) {
  const key = (items: readonly { id: string; slot: number }[]) =>
    items.length === 6 &&
    new Set(items.map((d) => d.id)).size === 6 &&
    new Set(items.map((d) => d.slot)).size === 6 &&
    items.every((d) => d.id && Number.isInteger(d.slot) && d.slot >= 1 && d.slot <= 6)
      ? JSON.stringify(items.toSorted((a, b) => a.slot - b.slot).map((d) => d.id))
      : undefined
  const first = (s: DevelopmentComparisonSnapshot) =>
    key(s.candidates[0]?.loadouts[0]?.discs.map((d) => d.disc) ?? [])
  const next = first(fresh)
  if (!next || previous.agentId !== fresh.agentId || previous.accountId !== fresh.accountId) return
  const basis = fresh.valueBenchmarks?.[0]?.comparisonBasis.baselineSource?.kind
  if ((!basis || basis === 'actual') && next === key(fresh.baseline)) return 'equipped' as const
  if (next === first(previous)) return 'same' as const
}
