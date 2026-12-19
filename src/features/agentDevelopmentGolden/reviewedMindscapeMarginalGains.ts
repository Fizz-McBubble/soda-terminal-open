import roxyM1M2 from '../../gameDataPacks/data/reviewed-roxy-m1-m2-fixed-rotation.3.4.json'

export interface MarginalGainScene {
  readonly defense: number
  readonly teamDpsDelta: number
  readonly teamDpsIncreaseRatio: readonly number[]
}

export interface ReviewedMarginalGainReference {
  readonly id: string
  readonly kind: 'mindscape' | 'wengine'
  readonly gameVersion: string
  readonly packageVersion: string
  readonly phase: string
  readonly agentId: string
  readonly fromMindscape: number
  readonly toMindscape?: number
  readonly agents: readonly string[]
  readonly durationSeconds: number
  readonly resistance: number
  readonly firstStun?: readonly [number, number]
  readonly scenes: readonly MarginalGainScene[]
  readonly summaryZh: string
  readonly summaryEn: string
  readonly noteZh: string
  readonly noteEn: string
}

/**
 * Source-backed, fixed-rotation dual-arena (700 / 1000 DEF) marginal gain slices.
 * Every entry is tied to an explicit game/package/phase version so stale simulations
 * never leak across balance patches. New high-interest Mindscape or signature
 * W-Engine comparisons drop in declaratively here.
 */
export const reviewedMarginalGainReferences: readonly ReviewedMarginalGainReference[] =
  Object.freeze([
    {
      id: 'roxy-m1-m2-fixed-rotation-3.4',
      kind: 'mindscape',
      gameVersion: roxyM1M2.gameVersion,
      packageVersion: roxyM1M2.packageVersion,
      phase: roxyM1M2.phase,
      agentId: roxyM1M2.agentId,
      fromMindscape: roxyM1M2.fromMindscape,
      toMindscape: roxyM1M2.toMindscape,
      agents: roxyM1M2.agents,
      durationSeconds: roxyM1M2.durationSeconds,
      resistance: roxyM1M2.resistance,
      firstStun: [roxyM1M2.firstStun[0], roxyM1M2.firstStun[1]],
      scenes: roxyM1M2.scenes,
      summaryZh: `M${roxyM1M2.fromMindscape} 升 M${roxyM1M2.toMindscape} 固定循环参考`,
      summaryEn: `M${roxyM1M2.fromMindscape} to M${roxyM1M2.toMindscape} fixed-rotation comparison`,
      noteZh:
        '同配装同操作。「小心风寒」失衡值提升 5%，命中后使失衡易伤倍率提高 30 个百分点。本轮自旋期间留场。',
      noteEn:
        "Same gear and actions. Don't Catch a Chill adds 5% Daze and raises the Stun multiplier by 30 percentage points. This rotation stays on Roxy while she spins.",
    },
  ])

export function selectReviewedMarginalGains(input: {
  agentId: string
  currentMindscape: number
  gameVersion: string
  packageVersion: string
  phase: string
  references?: readonly ReviewedMarginalGainReference[]
}): readonly ReviewedMarginalGainReference[] {
  const list = input.references ?? reviewedMarginalGainReferences
  return list.filter(
    (entry) =>
      entry.agentId === input.agentId &&
      entry.fromMindscape === input.currentMindscape &&
      entry.gameVersion === input.gameVersion &&
      entry.packageVersion === input.packageVersion &&
      entry.phase === input.phase,
  )
}
