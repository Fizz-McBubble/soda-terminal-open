import { discSetPatterns } from '../accounts/discSetTarget'
import type { CoreWarehouse } from '../accounts/coreWarehouse'
import type { AccountPlanningDraft } from '../accounts/types'
import { resolvePlanningDiscReferences } from '../accounts/planningDiscReferences'
import { scoringDiscRecordIssue } from '../domain/discScoringInput'
import type { GoldenWorkbenchData } from '../features/agentDevelopmentGolden/types'
import { assessTrainingDiscs as assessStandardDiscs, buildGoalGaps } from './buildReadiness'
import { publicAssetDiscSetById } from './publicAssetCatalog'
import { publicDriveDiscData } from './publicDataProjection'

export function recommendedDiscPatterns(subject: Pick<Build, 'graduation' | 'warehouseFit'>) {
  const sets = subject.warehouseFit?.sets
  if (sets) return discSetPatterns(sets, subject.warehouseFit?.secondarySetIds)
  return subject.graduation.discs.sets.flatMap((row) => {
    if (
      row.recommendationConditionHint ||
      (row.recommendationPurpose && row.recommendationPurpose !== 'recommended')
    )
      return []
    const pieces = row.pieces ?? [
      { ...row.fourPiece, count: 4 },
      { ...row.twoPiece, count: 2 },
    ]
    if (
      new Set(pieces.map((p) => p.entityId)).size !== pieces.length ||
      pieces.reduce((sum, p) => sum + p.count, 0) !== 6
    )
      return []
    return [pieces.map(({ entityId, count }) => ({ entityId, count }))]
  })
}

// The selection belongs to this inventory preview only, never to the rating inputs.
export function assessTrainingDiscs(subject: Build) {
  const status = assessStandardDiscs(subject)
  const customMain = subject.warehouseFit?.mainStats
  let check = status.check
  if (customMain) {
    const nextCheck = new Set(status.check)
    for (const slot of [4, 5, 6] as const) {
      const allowed = customMain[String(slot) as '4' | '5' | '6']
      if (!allowed?.length) continue
      const found = subject.discs.filter((d) => d.slot === slot)
      if (found.length !== 1) continue
      const key = found[0]?.recordedStatKeys?.[0]
      if (key && (allowed as readonly string[]).includes(key)) nextCheck.delete(slot)
      else nextCheck.add(slot)
    }
    check = [...nextCheck].sort((a, b) => a - b)
  }
  if (
    !subject.warehouseFit?.sets ||
    status.missing.length ||
    subject.discs.length !== 6 ||
    subject.discs.some((d) => !d.visual?.entityId)
  )
    return check === status.check ? status : { ...status, check }
  const matched = recommendedDiscPatterns(subject).some((selected) =>
    selected.every(
      (piece) =>
        subject.discs.filter((d) => d.visual?.entityId === piece.entityId).length === piece.count,
    ),
  )
  return { ...status, check, setStatus: matched ? 'match' : 'review' }
}

// Keep the score inputs independent of how the workbench chooses the next action.
export function prioritizedGoalGaps(...args: Parameters<typeof buildGoalGaps>) {
  const [subject, goals, ready] = args
  const progress = buildGoalGaps(...args)
  if (!progress.first || progress.total - progress.done < 2) return progress
  const priority = (goal: (typeof goals)[number]) => {
    const item = buildGoalGaps(subject, [goal], ready).first
    if (!item) return -1
    const target = ready && goal.readiness ? goal.readiness.value : goal.minimum!
    return Number(!!goal.mechanic) * 2 + item.missing! / target
  }
  const ordered = goals
    .map((goal) => ({ goal, priority: priority(goal) }))
    .sort((a, b) => b.priority - a.priority)
  return { ...progress, first: buildGoalGaps(subject, [ordered[0]!.goal], ready).first }
}

type Build = Pick<GoldenWorkbenchData, 'graduation' | 'discs' | 'warehouseFit'>
type SlotChoice = { slot: number; setId: string; stat?: string }
export type TrainingSupply = SlotChoice & {
  action: 'match' | 'farm'
  calibrator: boolean
  pairedSetId?: string
}

// Area Patrol drops, keyed by stable set IDs. Sources in the readiness review.
const patrolPairs = [
  ['swing-jazz', 'chaotic-metal'],
  ['hormone-punk', 'fanged-metal'],
  ['shockstar-disco', 'thunder-metal'],
  ['woodpecker-electro', 'soul-rock'],
  ['puffer-electro', 'inferno-metal'],
  ['freedom-blues', 'polar-metal'],
  ['chaos-jazz', 'proto-punk'],
  ['branch-blade-song', 'astral-voice'],
  ['phaethons-melody', 'shadow-harmony'],
  ['yunkui-tales', 'king-of-the-summit'],
  ['dawns-bloom', 'moonlight-lullaby'],
  ['white-water-ballad', 'shining-aria'],
  ['bunny-in-wonderland', 'notes-from-the-chained'],
  ['wuthering-salon', 'the-sky-ablaze'],
  ['34100', '34200'],
  ['34300', '34400'],
] as const
export const patrolPartner = new Map(
  patrolPairs.flatMap(
    ([a, b]) =>
      [
        [`set-${a}`, `set-${b}`],
        [`set-${b}`, `set-${a}`],
      ] as [string, string][],
  ),
)

// A cheap presence index only. Do not run a second optimizer or reserve equipment.
export function idleDiscSupply(
  warehouse: Pick<CoreWarehouse, 'discs' | 'reservedWearerDiscIds' | 'roster' | 'accountId'>,
  drafts: readonly AccountPlanningDraft[],
) {
  const busy = new Set(warehouse.reservedWearerDiscIds)
  for (const agent of warehouse.roster.agents)
    for (const id of agent.equippedDiscIds ?? []) busy.add(id)
  for (const draft of drafts)
    if (draft.accountId === warehouse.accountId)
      for (const id of resolvePlanningDiscReferences(draft).referenceIds) busy.add(id)
  const seen = new Set<string>()
  for (const { id } of warehouse.discs) {
    if (seen.has(id)) busy.add(id)
    seen.add(id)
  }
  const idle = new Set<string>()
  for (const disc of warehouse.discs) {
    if (
      busy.has(disc.id) ||
      !publicAssetDiscSetById.has(disc.setId) ||
      scoringDiscRecordIssue(disc, publicDriveDiscData?.rules) !== null
    )
      continue
    idle.add(slotKey(disc.setId, disc.slot, disc.mainStat))
  }
  return idle
}
function slotKey(set: string, slot: number, stat: string) {
  return set + '|' + slot + '|' + (slot <= 3 ? '' : stat)
}

// Count slots, never copies across an entire set. Each slot can satisfy at
// most one piece. At most 15 (4+2) or 90 (2+2+2) assignments per pattern.
export function trainingDiscSupply(
  subject: Build,
  idle: ReadonlySet<string>,
): TrainingSupply | undefined {
  const { discs, graduation } = subject
  const patterns = recommendedDiscPatterns(subject)
  const stats = Array.from({ length: 6 }, (_, i) => {
    if (i < 3) return ['']
    const custom = subject.warehouseFit?.mainStats?.[String(i + 1) as '4' | '5' | '6']
    if (custom?.length) return [...custom]
    return graduation.discs.mainStats.find((item) => item.slotNumber === i + 1)?.statKeys ?? []
  })
  if (stats.some((s) => !s.length) || new Set(discs.map((d) => d.slot)).size !== discs.length)
    return
  const current = stats.map((keys, index) => {
    const disc = discs.find((d) => d.slot === index + 1)
    return index < 3 || keys.includes(disc?.recordedStatKeys?.[0] ?? '')
      ? disc?.visual?.entityId
      : undefined
  })
  let best: { missing: SlotChoice[]; replacements: SlotChoice[] } | undefined
  for (const pattern of patterns) {
    const left = pattern.map((piece) => Number(piece.count))
    const missing: SlotChoice[] = [],
      replacements: SlotChoice[] = []
    function visit(i: number) {
      if (
        best &&
        (missing.length > best.missing.length ||
          (missing.length === best.missing.length &&
            replacements.length >= best.replacements.length))
      )
        return
      if (i === 6) {
        best = { missing: [...missing], replacements: [...replacements] }
        return
      }
      const keys = stats[i]!
      for (const [j, piece] of pattern.entries()) {
        if (!left[j]) continue
        const slot = i + 1,
          setId = piece.entityId
        const available = keys.find((key) => idle.has(slotKey(setId, slot, key)))
        const bucket =
          current[i] === setId ? undefined : available !== undefined ? replacements : missing
        bucket?.push({ slot, setId, stat: available || keys[0] || undefined })
        left[j]!--
        visit(i + 1)
        left[j]!++
        bucket?.pop()
      }
    }
    visit(0)
  }
  if (!best) return
  const choose = (rows: SlotChoice[]) =>
    rows.find((r) => r.slot >= 4 && stats[r.slot - 1]?.length === 1) ??
    rows.find((r) => r.slot >= 4) ??
    rows[0]
  const existing = choose(best.replacements)
  if (existing) return { ...existing, action: 'match', calibrator: false }
  // An automatic pair is an inventory choice, not a specific set to farm.
  const custom = subject.warehouseFit?.sets
  const gap = choose(
    custom?.length === 1 && !subject.warehouseFit?.secondarySetIds?.length
      ? best.missing.filter((row) => row.setId === custom[0])
      : best.missing,
  )
  if (!gap) return
  const alts = graduation.discs.mainStatAlternatives ?? []
  return {
    ...gap,
    action: 'farm',
    pairedSetId: patrolPartner.get(gap.setId),
    calibrator:
      best.missing.length === 1 &&
      gap.slot >= 4 &&
      stats[gap.slot - 1]?.length === 1 &&
      !alts.some((alt) => Number(alt.slot) === gap.slot),
  }
}
