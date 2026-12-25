import type { Disc, GameRules } from './absoluteDiscRetentionContract'

function validateRules(rules: GameRules): void {
  if (
    !rules.sourceIds.length ||
    !Number.isInteger(rules.enhancementInterval) ||
    rules.enhancementInterval <= 0 ||
    !Number.isInteger(rules.maxSubStats) ||
    rules.maxSubStats < 1 ||
    rules.maxSubStats > 4
  )
    throw new Error('invalid_game_rules')
  const standard = rules.rarities[rules.standardRarity]
  if (!standard || !Object.keys(standard.steps).length) throw new Error('missing_standard_rarity')
  for (const native of Object.values(rules.rarities)) {
    if (
      !Number.isInteger(native.maxLevel) ||
      native.maxLevel <= 0 ||
      !native.initialLineCounts.length ||
      native.initialLineCounts.some(
        (n) => !Number.isInteger(n) || n < 1 || n > rules.maxSubStats,
      ) ||
      !Object.keys(native.steps).length ||
      Object.entries(native.steps).some(
        ([s, n]) => !Number.isFinite(n) || n <= 0 || !standard.steps[s],
      )
    )
      throw new Error('invalid_rarity_rules')
  }
}
export function history(disc: Disc, rules: GameRules) {
  validateRules(rules)
  const native = rules.rarities[disc.rarity]
  if (
    !disc.id ||
    !disc.setId ||
    !native ||
    !Number.isInteger(disc.slot) ||
    !Number.isInteger(disc.level) ||
    disc.level < 0 ||
    disc.level > native.maxLevel ||
    !rules.mainStatsBySlot[String(disc.slot)]?.includes(disc.mainStat)
  )
    throw new Error('invalid_disc_identity_or_main')
  const lines = disc.subStats
  if (
    !lines.length ||
    lines.length > rules.maxSubStats ||
    new Set(lines.map((s) => s.stat)).size !== lines.length
  )
    throw new Error('invalid_substat_lines')
  for (const line of lines) {
    const step = native.steps[line.stat]
    if (
      !step ||
      line.stat === disc.mainStat ||
      !Number.isInteger(line.upgrades) ||
      line.upgrades < 0 ||
      !Number.isFinite(line.value) ||
      Math.abs(line.value / step - line.upgrades - 1) > 0.05
    )
      throw new Error('inconsistent_substat_record')
  }
  const spent = Math.floor(disc.level / rules.enhancementInterval)
  const upgrades = lines.reduce((sum, line) => sum + line.upgrades, 0)
  const initial = lines.length + upgrades - spent
  if (
    !native.initialLineCounts.includes(initial) ||
    lines.length !== Math.min(rules.maxSubStats, initial + spent)
  )
    throw new Error('inconsistent_enhancement_history')
  const remainingNodes = Math.floor(native.maxLevel / rules.enhancementInterval) - spent
  const unlocks = Math.min(rules.maxSubStats - lines.length, remainingNodes)
  return { native, remainingNodes, unlocks, upgradesRemaining: remainingNodes - unlocks }
}
