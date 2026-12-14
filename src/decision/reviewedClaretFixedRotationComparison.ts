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
  movedRolls?: number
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

// Each row represents an independently replayed physical disc. No interpolation.
// The other 17 discs and the complete non-disc inputs must match the fixed axis.
const { candidateReplacement, durationSeconds } = reviewed
const slot = candidateReplacement.disc.slot
const trialIndex = (agentId: string, discSlot: number) =>
  agentId === candidateReplacement.agentId && discSlot === slot

const discKey = (disc: ReturnType<typeof discOperands>) => JSON.stringify(disc)
const reference = reviewed.baseline.find((row) => row.agentId === reviewed.agentId)!
const rollOptions = [
  {
    defenseRolls: 0,
    disc: reference.discs.find((disc) => disc.slot === slot)!,
    memberDamage: reviewed.scenes.map((scene) => scene.currentDamage),
    teamDamage: reviewed.scenes.map((scene) => scene.teamDamageByVortexTiming.floor.baseline),
  },
  {
    defenseRolls: 2,
    disc: candidateReplacement.disc,
    memberDamage: reviewed.scenes.map((scene) => scene.candidateDamage),
    teamDamage: reviewed.scenes.map((scene) => scene.teamDamageByVortexTiming.floor.candidate),
  },
  ...reviewed.rollTrials.discs,
].map(({ disc, defenseRolls, memberDamage, teamDamage }) => ({
  defenseRolls,
  signature: discKey(discOperands(disc as DriveDisc)),
  memberDamage,
  teamDamage,
}))
const optionByDisc = new Map(rollOptions.map((option) => [option.signature, option]))

function matchCurrentTrial(loadouts: NonNullable<ReturnType<typeof loadoutOperands>>) {
  const current = loadouts.find((row) => row.agentId === reviewed.agentId)
  const disc = current?.discs.find((item) => item.slot === slot)
  if (!disc) return undefined
  const option = optionByDisc.get(discKey(disc))
  if (!option || loadouts.length !== expectedBaseline.length) return undefined
  for (const [index, { agentId, discs }] of loadouts.entries()) {
    const expected = expectedBaseline[index]
    if (!expected || agentId !== expected.agentId) return undefined
    if (
      discs.some(
        (item, i) =>
          item.slot !== expected.discs[i]?.slot ||
          (!trialIndex(agentId, item.slot) && discKey(item) !== discKey(expected.discs[i]!)),
      )
    )
      return undefined
  }
  return option
}

function compareRolls(
  current: (typeof rollOptions)[number],
  candidate: (typeof rollOptions)[number],
) {
  const scenes: ReviewedFixedRotationComparison['scenes'] = []
  for (const [i, scene] of reviewed.scenes.entries()) {
    const from = current.memberDamage[i]
    const to = candidate.memberDamage[i]
    const teamFrom = current.teamDamage[i]
    const teamTo = candidate.teamDamage[i]
    if (
      from === undefined ||
      to === undefined ||
      teamFrom === undefined ||
      teamTo === undefined ||
      !Number.isFinite(from) ||
      !Number.isFinite(to) ||
      from <= 0 ||
      to <= from ||
      !Number.isFinite(teamFrom) ||
      !Number.isFinite(teamTo) ||
      teamTo <= teamFrom
    )
      return undefined
    // Only Claret's damage can change. Roxy's disputed hit and Robin's
    // contribution were invariant in every trial, including the original pair.
    const { floor } = scene.teamDamageByVortexTiming
    if (
      !claretTeamEstimate(scene) ||
      Math.abs(teamFrom - from - (floor.baseline - scene.currentDamage)) > 0.00001 ||
      Math.abs(teamTo - to - (floor.baseline - scene.currentDamage)) > 0.00001
    )
      return undefined
    const teamEstimate = {
      currentDps: teamFrom / durationSeconds,
      candidateDps: teamTo / durationSeconds,
      percent: (teamTo / teamFrom - 1) * 100,
    }
    scenes.push({
      defense: scene.defense,
      currentDps: from / durationSeconds,
      candidateDps: to / durationSeconds,
      percent: (to / from - 1) * 100,
      teamDpsDelta: (teamTo - teamFrom) / durationSeconds,
      teamEstimate,
    })
  }
  return {
    durationSeconds,
    resistance: reviewed.resistance,
    changedSlot: slot,
    movedRolls: candidate.defenseRolls - current.defenseRolls,
    scenes,
  }
}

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
  const current = baseline && matchCurrentTrial(baseline)
  if (!current) return undefined

  // Only compare loose inventory. Never count a disc borrowed from another agent.
  const equippedIds = new Set(
    warehouse.roster.agents.flatMap((agent) => agent.equippedDiscIds ?? []),
  )
  let best = current
  for (const disc of warehouse.discs) {
    if (
      disc.slot !== slot ||
      disc.setId !== candidateReplacement.disc.setId ||
      equippedIds.has(disc.id)
    )
      continue
    const option = optionByDisc.get(discKey(discOperands(disc)))
    if (option && option.teamDamage.every((value, i) => value > best.teamDamage[i]!)) best = option
  }
  return best === current ? undefined : compareRolls(current, best)
}
