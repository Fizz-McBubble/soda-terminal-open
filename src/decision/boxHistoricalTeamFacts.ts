import { compilePerformancePartitions } from './teamPerformancePartitionEvidence'
import performance323 from '../gameDataPacks/data/reviewed-team-performance.3.2.3.json'
import performance31 from '../gameDataPacks/data/reviewed-team-performance.3.1.json'
import { currentBangbooNumericCatalog } from '../gameDataPacks/currentBangbooNumericCatalog'

const formationKey = (ids: readonly string[]) => [...ids].sort().join('|')
const bangbooCatalog = currentBangbooNumericCatalog.items.map(({ stableId, playerName }) => ({
  stableId,
  playerName,
}))
const bangbooIndex = new Map(bangbooCatalog.map(({ stableId }, index) => [stableId, index]))

type PerformanceData = typeof performance323 | typeof performance31
type CombatObservation = [
  sourceIndex: number,
  bangbooIndex: number,
  m0: number,
  m1: number,
  appearanceRank: number | null,
  appRatePercent: number,
]

function combatVersion(perf: PerformanceData) {
  const teams: Record<string, CombatObservation[]> = {}
  for (const target of perf.targetTrios) {
    const key = formationKey(target.stableMemberIds)
    if (Object.hasOwn(teams, key)) continue
    const sourceMembers = formationKey(Object.values(target.sourceSlugByStableMemberId))
    teams[key] = perf.sources.flatMap((source, sourceIndex) =>
      source.observations.flatMap((row): CombatObservation[] => {
        if (row.targetTrioId !== target.id || formationKey(row.characterSlugs) !== sourceMembers)
          return []
        return [
          [
            sourceIndex,
            bangbooIndex.get(`bangboo-${row.bangbooSlug}`) ?? -1,
            row.avgRoundM0,
            row.avgRoundM1,
            'rank' in row ? row.rank : null,
            row.appRate,
          ],
        ]
      }),
    )
  }
  return {
    checkedAt: perf.checkedAt,
    sources: perf.sources.map((source) => ({
      context: `${source.phase === 'shiyu_defense' ? '式舆防卫战' : '危局强袭'} ${source.partition}`,
      metric: source.metric,
      sourceUrl: source.url,
    })),
    teams,
  }
}

// Materialized by the production build from the same versioned source rows.
export const boxHistoricalTeamFacts = {
  bangbooCatalog,
  combat: { '3.2.3': combatVersion(performance323), '3.1.3': combatVersion(performance31) },
  partitions: {
    '3.2.3': compilePerformancePartitions([performance323]),
    '3.1.3': compilePerformancePartitions([performance31]),
  },
}
