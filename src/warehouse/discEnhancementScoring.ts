import type { DriveDisc, StatKey } from '../domain/schemas'
import { driveDiscData } from '../data/gameData'

export function normalizedScore(value: number) {
  return Math.round(value * 100_000) / 100_000
}

export function weightFor(weights: Partial<Record<StatKey, number>>, stat: StatKey) {
  return weights[stat] ?? 0
}

// The step table belongs to the bundled catalog. Most comparisons are S vs S.
const standardSteps = new Map(
  driveDiscData?.rules.subStatStepsByRarity.S.map(({ stat, baseValue }) => [stat, baseValue]),
)

function baseStep(disc: DriveDisc, stat: StatKey) {
  const rarity = disc.rarity ?? 'S'
  return rarity === 'S'
    ? standardSteps.get(stat)
    : driveDiscData?.rules.subStatStepsByRarity[rarity]?.find((item) => item.stat === stat)
        ?.baseValue
}

export function rollScale(disc: DriveDisc, stat: StatKey) {
  const base = baseStep(disc, stat)
  const standard = standardSteps.get(stat)
  return base && standard ? base / standard : 0
}

export function realizedScore(
  disc: DriveDisc,
  weights: Partial<Record<StatKey, number>>,
  side: 'target' | 'alternative' = 'target',
) {
  return normalizedScore(
    disc.subStats.reduce((sum, subStat) => {
      const standard = standardSteps.get(subStat.stat)
      if (!standard) return sum
      const recorded = rollScale(disc, subStat.stat) * (subStat.upgrades + 1)
      const observed = subStat.value / standard
      // Conflicting numbers must never strengthen a cleanup claim: upper-bound
      // the retained target and lower-bound the proposed physical replacement.
      const rolls = side === 'target' ? Math.max(recorded, observed) : Math.min(recorded, observed)
      return sum + weightFor(weights, subStat.stat) * rolls
    }, 0),
  )
}

export function hasConsistentDevelopmentStats(disc: DriveDisc) {
  return disc.subStats.every((stat) => {
    const step = baseStep(disc, stat.stat)
    return (
      step !== undefined &&
      Number.isInteger(stat.upgrades) &&
      stat.upgrades >= 0 &&
      Number.isFinite(stat.value) &&
      stat.value >= 0 &&
      normalizedScore(stat.value) === normalizedScore(step * (stat.upgrades + 1))
    )
  })
}
