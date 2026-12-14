import reviewed from '../gameDataPacks/data/reviewed-claret-fixed-rotation-comparison.3.4.json'
import { currentVersionProjection } from '../gameDataPacks/currentVersionProjection'
import type { CoreWarehouse } from '../accounts/coreWarehouse'
import type { DriveDisc } from '../domain/schemas'
import type { TargetTeamWarehouseFitQueryResult } from '../application/calculationQueryContract'
import { defaultAscensionForLevel } from '../gameDataPacks/panel/wEngineGrowth'
import { resolveWEngine } from './wEngineResolver'

type Loadout = { agentId: string; discIds: readonly string[] }
export type ReviewedFixedRotationComparison = {
  durationSeconds: number
  resistance: number
  changedSlot: number
  scenes: Array<{
    defense: number
    currentDps: number
    candidateDps: number
    percent: number
    teamDpsDelta: number
    teamEstimate?: { currentDps: number; candidateDps: number; percent: number }
  }>
}

// 3.4 Shock Vortex consumes whole remaining ticks. See the delayed-hit
// controls in team-action-anomaly.test.mjs. This is the fixed-axis model,
// never an account ranking input or a claim of damage observed in game.
export function claretTeamEstimate(scene: (typeof reviewed.scenes)[number]) {
  const { floor, continuous } = scene.teamDamageByVortexTiming
  // The disputed hit belongs to Roxy, so the Claret disc swap must leave
  // its contribution unchanged. Check both paired replays before displaying.
  for (const { baseline, candidate } of [floor, continuous]) {
    if (
      !Number.isFinite(baseline) ||
      !Number.isFinite(candidate) ||
      !Number.isFinite(scene.teamDeltaDamage) ||
      baseline <= 0 ||
      candidate <= 0 ||
      Math.abs(candidate - baseline - scene.teamDeltaDamage) > 0.00001
    )
      return undefined
  }
  return {
    currentDps: floor.baseline / reviewed.durationSeconds,
    candidateDps: floor.candidate / reviewed.durationSeconds,
    percent: (floor.candidate / floor.baseline - 1) * 100,
  }
}

function discOperands({
  slot,
  setId,
  rarity,
  level,
  mainStat,
  subStats,
}: Pick<DriveDisc, 'slot' | 'setId' | 'rarity' | 'level' | 'mainStat' | 'subStats'>) {
  return {
    slot,
    setId,
    rarity,
    level,
    mainStat,
    subStats: [...subStats]
      .sort((a, b) => a.stat.localeCompare(b.stat))
      .map(({ stat, upgrades, value }) => ({
        stat,
        upgrades,
        value: Number(value.toPrecision(14)),
      })),
  }
}

function loadoutOperands(loadouts: readonly Loadout[], inventory: CoreWarehouse['discs']) {
  const ids = loadouts.flatMap((loadout) => loadout.discIds)
  if (loadouts.length !== 3 || ids.length !== 18 || new Set(ids).size !== 18) return null
  const byId = new Map(inventory.map((disc) => [disc.id, disc]))
  const members = loadouts
    .map(({ agentId, discIds }) => ({
      agentId,
      discs: discIds
        .flatMap((id) => {
          const disc = byId.get(id)
          return disc ? [discOperands(disc)] : []
        })
        .sort((a, b) => a.slot - b.slot),
    }))
    .sort((a, b) => a.agentId.localeCompare(b.agentId))
  return members.every(
    ({ discs }) => discs.length === 6 && new Set(discs.map((disc) => disc.slot)).size === 6,
  )
    ? members
    : null
}

const expectedBaseline = reviewed.baseline.map((row) => ({
  ...row,
  discs: row.discs.map((disc) => discOperands(disc as DriveDisc)),
}))

const replacement = discOperands(reviewed.candidateReplacement.disc as DriveDisc)
const replacementSignature = JSON.stringify(replacement)

export function projectReviewedClaretFixedRotationComparison(
  warehouse: CoreWarehouse,
  fit: TargetTeamWarehouseFitQueryResult,
  playId: string | undefined,
): ReviewedFixedRotationComparison | undefined {
  const equipment = fit.effectiveEquipmentParameters
  if (
    playId !== reviewed.playId ||
    reviewed.gameVersion !== currentVersionProjection.gameVersion ||
    reviewed.packageId !== currentVersionProjection.packageId ||
    reviewed.packageVersion !== currentVersionProjection.packageVersion ||
    reviewed.phase !== currentVersionProjection.phase ||
    !warehouse.accountId ||
    fit.status !== 'ready' ||
    fit.uniqueDiscCount !== 18 ||
    fit.valueBenchmark.comparisonBasis?.baselineSource?.kind !== 'actual' ||
    !equipment ||
    equipment.wEngines.length !== 3 ||
    equipment.resourceTimelineDeclaration32 ||
    equipment.koledaFixedEventConditions32 ||
    equipment.luminizeComparison32 ||
    Object.values(equipment.potentialByAgentId ?? {}).some((potential) => potential !== 0) ||
    fit.scenarioSelection?.id === 'declared-stun-comparison' ||
    Object.keys(fit.eventConditionDeclarationsByAgentId ?? {}).length > 0
  )
    return undefined

  const currentLoadouts: Loadout[] = []
  for (const member of reviewed.members) {
    const agent = warehouse.roster.agents.find((row) => row.agentId === member.agentId && row.owned)
    if (
      !agent ||
      agent.currentEquipment !== 'known' ||
      !agent.equippedDiscIds ||
      agent.level !== member.level ||
      agent.ascension === null ||
      (agent.ascension ?? defaultAscensionForLevel(agent.level)) !== 5 ||
      agent.mindscape !== member.mindscape ||
      (agent.potentialImage ?? 0) !== 0 ||
      agent.skillLevels.core !== member.coreLevel ||
      [
        agent.skillLevels.basic,
        agent.skillLevels.dodge,
        agent.skillLevels.assist,
        agent.skillLevels.special,
        agent.skillLevels.chain,
      ].some((level) => level !== member.baseSkillLevel)
    )
      return undefined
    const currentEngine = resolveWEngine({
      agent,
      legacyWEngines: warehouse.roster.wEngines,
    }).current
    const candidateEngine = equipment.wEngines.find((row) => row.agentId === member.agentId)
    for (const engine of [currentEngine, candidateEngine]) {
      const level = engine?.level ?? 60
      if (
        !engine ||
        engine.engineId !== member.engineId ||
        level !== member.engineLevel ||
        engine.refinement !== member.refinement ||
        (engine.ascension ?? defaultAscensionForLevel(level)) !== 5
      )
        return undefined
    }
    currentLoadouts.push({ agentId: member.agentId, discIds: agent.equippedDiscIds })
  }

  const baseline = loadoutOperands(currentLoadouts, warehouse.discs)
  if (JSON.stringify(baseline) !== JSON.stringify(expectedBaseline)) return undefined

  // The verified one-disc trial is independent of the optimizer's selected six-disc sets.
  const equippedIds = new Set(
    warehouse.roster.agents.flatMap((agent) => agent.equippedDiscIds ?? []),
  )
  if (
    !warehouse.discs.some(
      (disc) =>
        disc.slot === replacement.slot &&
        disc.setId === replacement.setId &&
        !equippedIds.has(disc.id) &&
        JSON.stringify(discOperands(disc)) === replacementSignature,
    )
  )
    return undefined
  return {
    durationSeconds: reviewed.durationSeconds,
    resistance: reviewed.resistance,
    changedSlot: replacement.slot,
    scenes: reviewed.scenes.map((scene) => ({
      defense: scene.defense,
      currentDps: scene.currentDamage / reviewed.durationSeconds,
      candidateDps: scene.candidateDamage / reviewed.durationSeconds,
      percent: (scene.candidateDamage / scene.currentDamage - 1) * 100,
      teamDpsDelta: scene.teamDeltaDamage / reviewed.durationSeconds,
      teamEstimate: claretTeamEstimate(scene),
    })),
  }
}
