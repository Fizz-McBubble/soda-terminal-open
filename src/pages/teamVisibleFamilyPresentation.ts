import { matchesAgentSearchQuery } from '../application/agentSearchAliases'
import { publicAssetCatalog } from '../application/publicAssetCatalog'
import { getAgentName } from '../i18n/localizedRosterNames'
import { resolveAgentName } from '../i18n'
import type { TeamLoadoutOverviewFamily, TeamLoadoutOverviewItem } from './teamLoadoutOverviewTypes'
import { orderRankedTeamItems, orderTeamRecommendations } from './teamRecommendationOrdering'

/** Rebuild an already calculated family after a local display filter. */
export function rebuildVisibleFamily(
  family: TeamLoadoutOverviewFamily,
  variants: TeamLoadoutOverviewItem[],
): TeamLoadoutOverviewFamily {
  const primary = variants[0]!
  const isSaved = primary.kind === 'saved'
  const title =
    variants.length > 1 && family.title !== family.variants[0]?.title ? family.title : primary.title
  return {
    ...family,
    kind: primary.kind,
    title,
    coreAgentIds: primary.coreAgentIds,
    mechanism: primary.mechanism,
    stateLabel: isSaved
      ? '已保存'
      : variants.length > 1
        ? `${primary.stateLabel} · ${variants.length} 种搭配`
        : primary.stateLabel,
    reason: isSaved
      ? primary.reason
      : variants.length > 1
        ? `同一核心有 ${variants.length} 种三人搭配，可分别查看评级与邦布建议。`
        : primary.reason,
    planningDps: primary.planningDps,
    planningDpsStatus: primary.planningDpsStatus,
    cultivationPriority: primary.cultivationPriority,
    teamRatingBand: primary.teamRatingBand,
    confidence: primary.confidence,
    outputPotentialBand: primary.outputPotentialBand,
    variants,
  }
}

/** Order by the displayed variant, or the strongest visible variant when none is selected. */
export function orderVisibleFamilies(
  families: readonly TeamLoadoutOverviewFamily[],
  activeVariants: Readonly<Record<string, string>> = {},
) {
  const ranked = families.map((family) => ({
    family,
    strongest:
      family.variants.find((item) => item.id === activeVariants[family.id]) ??
      orderTeamRecommendations(family.variants)[0]!,
  }))
  const familyByStrongest = new Map(ranked.map((entry) => [entry.strongest, entry.family]))
  return orderRankedTeamItems(ranked.map((entry) => entry.strongest)).map(
    (strongest) => familyByStrongest.get(strongest)!,
  )
}

function matchesAgentByLocale(agentId: string, normalizedQuery: string) {
  if (matchesAgentSearchQuery(agentId, getAgentName(agentId), normalizedQuery)) return true
  return resolveAgentName(agentId, '', 'en').toLocaleLowerCase().includes(normalizedQuery)
}

function matchesRecommendedTeam(family: TeamLoadoutOverviewFamily, query: string) {
  const normalizedQuery = query.trim().toLocaleLowerCase()
  if (!normalizedQuery) return true
  if (family.title.toLocaleLowerCase().includes(normalizedQuery)) return true
  const agentIds = new Set([
    ...family.coreAgentIds,
    ...family.variants.flatMap((variant) => variant.agentIds),
  ])
  return [...agentIds].some((agentId) => matchesAgentByLocale(agentId, normalizedQuery))
}

export function matchRecommendedVariants(family: TeamLoadoutOverviewFamily, queryText: string) {
  if (!matchesRecommendedTeam(family, queryText)) return []
  const query = queryText.trim().toLocaleLowerCase()
  if (!query) return [family]
  const matchingVariants = family.variants.filter(
    (variant) =>
      variant.title.toLocaleLowerCase().includes(query) ||
      variant.agentIds.some((agentId) => matchesAgentByLocale(agentId, query)),
  )
  // A family-name search keeps all alternatives; a member search opens the
  // matching trio, rather than an unrelated remembered alternative.
  return matchingVariants.length && matchingVariants.length !== family.variants.length
    ? [rebuildVisibleFamily(family, matchingVariants)]
    : [family]
}

export function memberSearchTerms(query: string) {
  return query
    .toLocaleLowerCase()
    .split(/[+＋,，、]/u)
    .map((term) => term.trim())
    .filter(Boolean)
}

// Resolve once per query, not once per play. An exact name such as Anby must
// not expand a saved trio to every other agent whose name also contains it.
function matchingAgents(term: string) {
  const exact = new Set<string>()
  const partial = new Set<string>()
  for (const { stableId: id, playerName } of publicAssetCatalog.agents) {
    if (
      playerName.toLocaleLowerCase() === term ||
      resolveAgentName(id, '', 'en').toLocaleLowerCase() === term
    )
      exact.add(id)
    else if (matchesAgentByLocale(id, term)) partial.add(id)
  }
  return exact.size ? exact : partial
}

function hasMembers(options: Set<string>[], ids: readonly string[], index = 0): boolean {
  if (index === options.length) return true
  // At most three terms. Overlapping aliases must resolve to distinct members.
  return ids.some(
    (id) =>
      options[index]!.has(id) &&
      hasMembers(
        options,
        ids.filter((other) => other !== id),
        index + 1,
      ),
  )
}

export function teamMemberFilter(query: string) {
  const terms = memberSearchTerms(query)
  if (terms.length < 2) return null
  if (terms.length > 3 || new Set(terms).size !== terms.length) return () => false
  const options = terms.map(matchingAgents)
  return (ids: readonly string[]) => hasMembers(options, ids)
}

export function searchRecommendedFamilies(
  families: readonly TeamLoadoutOverviewFamily[],
  query: string,
  matches = teamMemberFilter(query),
) {
  if (!matches) {
    const term = memberSearchTerms(query)[0] ?? query
    return families.flatMap((family) => matchRecommendedVariants(family, term))
  }
  return families.flatMap((family) => {
    const variants = family.variants.filter(({ agentIds }) => matches(agentIds))
    if (!variants.length) return []
    return variants.length === family.variants.length
      ? [family]
      : [rebuildVisibleFamily(family, variants)]
  })
}
