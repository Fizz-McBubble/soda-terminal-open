import type { DevelopmentCandidateRankingEntry } from '../../decision/developmentCandidateRanking'
import {
  developmentCandidateRankingContract as candidateRankingContract,
  developmentCandidateRankingVersion as candidateRankingVersion,
} from '../../decision/developmentCandidateRankingIdentity'
import { stableContentHash } from '../../gameDataPacks/types'
import type { GoldenTop10Data } from './types'

type CandidateRow = GoldenTop10Data['candidates'][number]

function candidateDiscIdentity(data: GoldenTop10Data, row: CandidateRow) {
  if (!data.panelScopeKey || !row.discIds || row.discIds.length !== 6) return null
  let agentId: unknown
  try {
    const scope = JSON.parse(data.panelScopeKey)
    agentId = Array.isArray(scope) ? scope[1] : undefined
  } catch {
    return null
  }
  if (typeof agentId !== 'string' || !agentId) return null
  const discsById = new Map(data.discs.map((disc) => [disc.id, disc]))
  const discs = row.discIds.flatMap((id) => {
    const disc = discsById.get(id)
    return disc ? [[disc.slot, disc.id] as const] : []
  })
  if (
    discs.length !== 6 ||
    new Set(row.discIds).size !== 6 ||
    new Set(discs.map(([slot]) => slot)).size !== 6 ||
    discs.some(([slot]) => slot < 1 || slot > 6)
  )
    return null
  return stableContentHash({
    agentId,
    discs: discs.toSorted((left, right) => left[0] - right[0]),
  })
}

function trustedCandidateRanking(data: GoldenTop10Data) {
  const ranking = data.candidateSearch?.candidateRanking
  if (
    !ranking ||
    data.snapshot?.stale ||
    ranking.contract !== candidateRankingContract ||
    ranking.version !== candidateRankingVersion ||
    ranking.candidateRarityScope !== 'S' ||
    !ranking.identity ||
    ranking.identity !==
      stableContentHash({
        contract: ranking.contract,
        version: ranking.version,
        source: ranking.source,
        comparisonParametersIdentity: ranking.comparisonParametersIdentity,
        entries: ranking.entries,
      })
  )
    return null

  const rowsByRank = new Map(data.candidates.map((row) => [row.rank, row]))
  if (rowsByRank.size !== data.candidates.length) return null
  const entriesByRank = new Map<number, DevelopmentCandidateRankingEntry>()
  const identities = new Set<string>()
  for (const entry of ranking.entries) {
    const groupId = entry.groupId
    if (
      !Number.isInteger(entry.candidateRank) ||
      entry.candidateRank < 1 ||
      !rowsByRank.has(entry.candidateRank) ||
      entriesByRank.has(entry.candidateRank) ||
      !entry.candidateIdentity ||
      identities.has(entry.candidateIdentity) ||
      !groupId ||
      !Number.isInteger(entry.groupSize) ||
      entry.groupSize < 1 ||
      (entry.basis.kind === 'unranked' &&
        entry.basis.reason === 'parameter_bound_projection_mismatch') ||
      entry.comparisonParametersIdentity !== ranking.comparisonParametersIdentity
    )
      return null
    entriesByRank.set(entry.candidateRank, entry)
    identities.add(entry.candidateIdentity)
  }
  if (entriesByRank.size !== rowsByRank.size) return null

  for (const row of data.candidates) {
    const entry = entriesByRank.get(row.rank)
    const identity = candidateDiscIdentity(data, row)
    if (!entry || !identity || identity !== entry.candidateIdentity) return null
  }

  for (const [rankKey, search] of Object.entries(data.candidateSearchByRank ?? {})) {
    const rank = Number(rankKey)
    if (!Number.isInteger(rank) || rank < 1) continue
    const boundRanking = search.candidateRanking
    if (
      !boundRanking ||
      boundRanking.identity !== ranking.identity ||
      boundRanking.comparisonParametersIdentity !== ranking.comparisonParametersIdentity
    )
      return null
  }

  const groups = new Map<string, DevelopmentCandidateRankingEntry[]>()
  for (const entry of ranking.entries) {
    const groupId = entry.groupId
    if (!groupId) return null
    const group = groups.get(groupId) ?? []
    group.push(entry)
    groups.set(groupId, group)
  }
  for (const group of groups.values()) {
    const basis = group[0]?.basis
    const comparable = group[0]?.comparable
    if (
      !basis ||
      typeof comparable !== 'boolean' ||
      group.some(
        (entry) =>
          entry.groupSize !== group.length ||
          entry.comparable !== comparable ||
          entry.basis.kind !== basis.kind ||
          entry.basis.direction !== basis.direction,
      )
    )
      return null
    const ranked = group.flatMap((entry) =>
      entry.groupRank === null ? [] : [{ entry, rank: entry.groupRank }],
    )
    if (comparable) {
      if (
        ranked.length !== group.length ||
        new Set(ranked.map(({ rank }) => rank)).size !== group.length ||
        ranked.some(({ rank }) => !Number.isInteger(rank) || rank < 1 || rank > group.length)
      )
        return null
    } else if (ranked.length) {
      return null
    }
  }
  return entriesByRank
}

export type CandidateNavigationGroup = {
  // A null entry marks the choices without a comparable peer group.
  ranking: DevelopmentCandidateRankingEntry | null
  rows: CandidateRow[]
}

export function orderTop10Candidates(data: GoldenTop10Data): CandidateNavigationGroup[] {
  const ranking = trustedCandidateRanking(data)
  const groups = new Map<string, CandidateNavigationGroup>()
  const unranked: CandidateRow[] = []
  for (const row of data.candidates) {
    const entry = ranking?.get(row.rank)
    if (!entry?.comparable || entry.groupRank === null) {
      unranked.push(row)
      continue
    }
    const group: CandidateNavigationGroup = groups.get(entry.groupId) ?? {
      ranking: entry,
      rows: [],
    }
    // Every validated group has exactly one entry at each position.
    group.rows[entry.groupRank - 1] = row
    groups.set(entry.groupId, group)
  }
  const ordered = [...groups.values()]
  if (unranked.length) ordered.push({ ranking: null, rows: unranked })
  return ordered
}
