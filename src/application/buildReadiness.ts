import { getMindscapeSkillLevelBonus } from '../accounts/agentProgressionRules'
import {
  readTargetPanelMetricSemantic,
  type TargetPanelMetricKey,
} from '../gameDataPacks/targetPanelSemantics'
import type { GraduationMetricCompletion } from '../decision/graduationPanelTargets'
import type { TargetPanel } from './buildTargetPresentation'

export type ReadinessTarget = {
  key: TargetPanelMetricKey
  value: number
  endgame: number
  basis: 'guide' | 'afterburn' | 'community'
}
export type ReadinessTargets = Partial<Record<TargetPanelMetricKey, ReadinessTarget>>

// Only account progress uses the lower checkpoints. Start from the resolved
// required sheet metrics so aliases, conditional minima and caps survive intact.
export function readinessPanelForMetrics(
  metrics: readonly GraduationMetricCompletion[],
  checkpoints: ReadinessTargets,
) {
  const panel: Record<string, number | { max: number }> = {}
  let changed = false
  for (const { key, comparator, target } of metrics) {
    if (comparator === 'at_most') {
      panel[key] = { max: target }
      continue
    }
    const point = checkpoints[key]
    if (
      point?.key === key &&
      point.endgame === target &&
      Number.isFinite(point.value) &&
      point.value > 0 &&
      point.value < target
    ) {
      panel[key] = point.value
      changed = true
    } else {
      panel[key] = target
    }
  }
  return changed ? panel : null
}

// These are alternate checkpoints for a particular adopted build, never a multiplier
// on every target. The final projection (including all current modifiers) stays intact.
// Independent lower checkpoints, keyed to the reviewed source and its sheet minima.
// Per-field references and exceptions live in the project retrospective (#readiness-evidence).
type SheetRow = readonly [key: TargetPanelMetricKey, ready: number, endgame: number]
const communityCheckpoints: Readonly<
  Record<string, readonly [source: string, ...rows: SheetRow[]]>
> = {
  'agent-nekomata': ['prydwen-nekomata-current-2026-08-05', ['critRate', 60, 70]],
  'agent-corin': [
    'prydwen-corin-current-2026-08-05',
    ['critRate', 60, 70],
    ['critDamage', 120, 140],
  ],
  'agent-billy': [
    'prydwen-billy-current-2026-08-05',
    ['critRate', 60, 70],
    ['critDamage', 120, 140],
  ],
  'agent-anton': ['prydwen-anton-current-2026-08-05', ['critRate', 60, 70], ['atk', 2200, 2300]],
  'agent-soldier-11': ['prydwen-soldier-11-current-2026-08-05', ['critRate', 60, 80]],
  'agent-piper': [
    'prydwen-piper-current-2026-08-05',
    ['anomalyProficiency', 300, 350],
    ['atk', 2400, 2500],
  ],
  'agent-grace': [
    'prydwen-grace-current-2026-08-05',
    ['anomalyProficiency', 300, 350],
    ['atk', 2000, 2300],
  ],
  'agent-alice': ['prydwen-alice-current-2026-08-05', ['anomalyProficiency', 300, 330]],
  'agent-aria': [
    'prydwen-aria-2.6-2026-08-05',
    ['anomalyProficiency', 300, 330],
    ['atk', 2200, 2600],
  ],
  'agent-nangong': ['prydwen-nangong-2.7-2026-06-23', ['atk', 2000, 2200]],
  'agent-promeia': ['prydwen-promeia-2.8-2026-07-29', ['atk', 2200, 2600]],
  'agent-velina': [
    'prydwen-velina-3.0-2026-07-29',
    ['anomalyProficiency', 320, 330],
    ['atk', 2200, 2400],
  ],
  'agent-yuzuha': ['prydwen-yuzuha-current-2026-08-05', ['anomalyProficiency', 150, 200]],
  'agent-banyue': ['prydwen-banyue-2.4-2026-08-05', ['hp', 17000, 18000]],
  'agent-yidhari': ['prydwen-yidhari-2.3-2026-08-05', ['hp', 17000, 18000]],
  'agent-manato': ['prydwen-manato-2.3-2026-08-05', ['hp', 17000, 18000], ['critDamage', 100, 120]],
  'agent-starlight-billy': ['prydwen-starlight-billy-2.8-2026-07-29', ['hp', 16000, 18000]],
  'agent-robin': ['nanoka-3.4-fairy-recommend:1661', ['hp', 24000, 26000]],
  'agent-soldier-0-anby': ['prydwen-soldier-0-anby-current-2026-08-05', ['atk', 2600, 2800]],
  'agent-seed': ['prydwen-seed-2.2-2026-08-05', ['atk', 2600, 2700], ['critRate', 60, 75]],
  'agent-cissia': ['prydwen-cissia-2.7-2026-06-14', ['atk', 2400, 2500], ['critDamage', 100, 110]],
  'agent-pyrois': ['prydwen-pyrois-3.0-2026-07-29', ['critRate', 50, 57], ['critDamage', 100, 140]],
  'agent-ye-shunguang': ['prydwen-ye-shunguang-2.5-2026-08-05', ['atk', 2800, 3000]],
  'agent-zhu-yuan': ['prydwen-zhu-yuan-current-2026-08-05', ['atk', 2600, 3000]],
  'agent-hugo': ['prydwen-hugo-current-2026-08-05', ['critDamage', 120, 160]],
  'agent-ellen': ['prydwen-ellen-current-2026-08-05', ['critRate', 70, 90]],
  'agent-harumasa': ['prydwen-harumasa-current-2026-08-05', ['atk', 2500, 2600]],
  'agent-yanagi': [
    'prydwen-yanagi-current-2026-08-05',
    ['anomalyProficiency', 300, 350],
    ['atk', 2450, 2600],
  ],
  'agent-jane': ['prydwen-jane-current-2026-08-05', ['atk', 2220, 2300]],
  'agent-evelyn': ['prydwen-evelyn-current-2026-08-05', ['critDamage', 150, 160]],
  'agent-trigger': ['prydwen-trigger-current-2026-08-05', ['critRate', 50, 60]],
  'agent-yixuan': ['prydwen-yixuan-current-2026-08-05', ['critDamage', 130, 140]],
  'agent-ju-fufu': ['prydwen-ju-fufu-current-2026-08-05', ['atk', 3000, 3100]],
  'agent-lucia': ['prydwen-lucia-2.3-2026-08-05', ['hp', 20000, 22000]],
  'agent-dialyn': ['prydwen-dialyn-2.4-2026-08-05', ['critDamage', 84, 100]],
  'agent-sunna': ['prydwen-sunna-2.6-2026-08-05', ['atk', 3180, 3500]],
  'agent-norma': ['prydwen-norma-2026-07-29', ['atk', 2100, 2400], ['critRate', 75, 80]],
}

export function buildReadinessTargets(agentId: string, panel: TargetPanel): ReadinessTargets {
  const result: ReadinessTargets = {}
  if (!panel || panel.status === 'missing' || !panel.value || typeof panel.value !== 'object')
    return result
  const raw = panel.value as Record<string, unknown>
  if (raw.cultivationReference) return result
  const source = (id: string) => panel.sourceRefs?.some((ref) => ref.id === id)
  const guide = (slug: string) => source('prydwen-' + slug + '-current-2026-08-05')
  function add(
    key: TargetPanelMetricKey,
    value: number,
    basis: ReadinessTarget['basis'],
    expected?: number,
  ) {
    const semantic = readTargetPanelMetricSemantic(raw, key)
    if (
      semantic?.observation !== 'out_of_combat' ||
      semantic.boundary !== 'minimum' ||
      semantic.requirement !== 'required'
    )
      return
    const v = raw[key]
    const endgame = typeof v === 'number' ? v : (v as { min?: number } | undefined)?.min
    if (
      typeof endgame !== 'number' ||
      !Number.isFinite(endgame) ||
      endgame <= value ||
      (expected !== undefined && endgame !== expected)
    )
      return
    result[key] = { key, value, endgame, basis }
  }
  // A contextual target replaces the guide. Never infer its cap from a static
  // panel, or transfer a checkpoint above a cheaper configuration's cap.
  const exact = raw.contextualMechanicTargets as
    | Partial<Record<TargetPanelMetricKey, number>>
    | undefined
  const reviewed = source('reviewed-contextual-target-' + agentId)
  if (
    agentId === 'agent-kafka' &&
    source('nanoka-3.4-character-1651:development') &&
    source('wotpack-34-kafka-stats') &&
    source('showgamer-34-kafka-stats')
  ) {
    add('anomalyProficiency', 350, 'community', 400)
    add('atk', 2400, 'community', 2500)
  } else if (
    agentId === 'agent-astra' &&
    guide('astra-yao') &&
    reviewed &&
    exact?.atk === raw.atk
  ) {
    add('atk', 3100, 'community')
  } else if (
    agentId === 'agent-pan-yinhu' &&
    guide('pan-yinhu') &&
    reviewed &&
    exact?.atk === raw.atk
  ) {
    add('atk', 2700, 'community')
  } else if (
    agentId === 'agent-roxy' &&
    source('prydwen-original-roxy32-endgame-20261011') &&
    reviewed &&
    typeof exact?.critRate === 'number' &&
    exact.critRate === raw.critRate
  ) {
    // Only Core F. At R1 the guide's 69.8% is already the menu stat.
    // For R2–R5 subtract only the *extra* 2/4/6/8, never the full passive again.
    const cap = exact.critRate
    if (source('reviewed-contextual-target-roxy-engine')) {
      if ([76, 74, 72, 70, 68].includes(cap))
        add('critRate', (698 - (76 - cap) * 10) / 10, 'community')
    } else if (cap === 100) add('critRate', 69.8, 'community')
  } else if (agentId === 'agent-zhao' && guide('zhao')) {
    // The guide observation is preserved separately from the 27k Initial HP cap.
    add('hp', 25000, 'guide', 27000)
  } else if (agentId === 'agent-burnice' && guide('burnice')) {
    // 300 AP caps the AP component of Afterburn. Disorder still benefits beyond it.
    add('anomalyProficiency', 300, 'afterburn', 350)
  } else if (
    agentId === 'agent-rina' &&
    guide('rina') &&
    source('reviewed-contextual-target-agent-rina')
  ) {
    const observed = (raw.guideObservation as { pen_ratio?: { min?: number } } | undefined)
      ?.pen_ratio?.min
    if (observed === 38 && exact?.penRatio === raw.penRatio) add('penRatio', observed, 'guide')
  } else {
    const row = communityCheckpoints[agentId]
    if (row && source(row[0])) {
      const [, ...fields] = row
      for (const [key, value, expected] of fields) add(key, value, 'community', expected)
    }
  }
  return result
}

export function readinessValue(target: ReadinessTarget) {
  return (
    target.value +
    (target.key === 'penRatio' || target.key === 'critRate' || target.key === 'critDamage'
      ? '%'
      : '') +
    '+'
  )
}

// A source that says "11+" without specifying the paid/effective scale is
// comparable only when both scales coincide. Keep the source target nullable.
export function comparableTrainingLevel(
  skill:
    | {
        key?: string
        targetLevel?: number | null
        targetType?: string
        minimumReference?: number | null
      }
    | undefined,
  mindscape?: number | null,
): number | null {
  if (skill?.targetLevel != null) return skill.targetLevel
  const level = skill?.minimumReference
  if (
    skill?.targetType !== 'minimum_reference' ||
    !skill.key ||
    skill.key === 'core' ||
    mindscape == null ||
    !Number.isInteger(mindscape) ||
    mindscape < 0 ||
    mindscape > 6 ||
    getMindscapeSkillLevelBonus('basic', mindscape) !== 0 ||
    level == null ||
    !Number.isInteger(level) ||
    level < 1 ||
    level > 12
  )
    return null
  return level
}

// Keep tied priorities together. Never invent a paid level from a display level.
export function firstTrainingGroup<
  T extends { key?: string; label: string; priority: boolean; targetLevel?: number | null },
>(skills: readonly T[], groups?: readonly (readonly string[])[]) {
  const byName = new Map(
    skills.flatMap(
      (s) =>
        [
          [s.label, s],
          [s.key ?? s.label, s],
        ] as const,
    ),
  )
  const combat = groups
    ?.map((group) =>
      group.flatMap((name) => {
        const s = byName.get(name)
        return s?.key && s.key !== 'core' ? [s] : []
      }),
    )
    .find((group) => group.length)
  const focus = new Set(
    skills.filter((s) => s.key === 'core' || (combat ? combat.includes(s) : s.priority)),
  )
  if ([...focus].some((s) => s.key !== 'core')) return focus
  // Some P6 guides give exact levels without a priority order. Group their highest
  // explicit combat targets; never copy the ordinary route's priority.
  const active = skills.filter((s) => s.key && s.key !== 'core')
  if (active.length && active.every((s) => Number.isInteger(s.targetLevel) && s.targetLevel! > 0)) {
    const peak = Math.max(...active.map((s) => s.targetLevel!))
    if (peak > 1) return new Set(skills.filter((s) => s.key === 'core' || s.targetLevel === peak))
  }
  return new Set(skills)
}
export function combineGraduationCompletionScores(scores: readonly number[]) {
  if (!scores.length || scores.some((score) => !Number.isFinite(score) || score < 0 || score > 100))
    return null
  if (scores.every((score) => score === 100)) return 100
  return Math.min(99, Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length))
}
type BuildData = import('../features/agentDevelopmentGolden/types').GoldenWorkbenchData

export function assessTrainingDiscs(subject: Pick<BuildData, 'discs' | 'graduation'>) {
  const missing: number[] = []
  const check: number[] = []
  for (let slot = 1; slot <= 6; slot++) {
    const found = subject.discs.filter((d) => d.slot === slot)
    if (found.length === 0) {
      missing.push(slot)
      continue
    }
    if (found.length !== 1) {
      check.push(slot)
      continue
    }
    if (slot <= 3) continue
    const key = found[0]?.recordedStatKeys?.[0]
    const accepted = subject.graduation.discs.mainStats.find((t) => t.slotNumber === slot)?.statKeys
    if (!key || !accepted?.includes(key)) check.push(slot)
  }
  const counts = new Map<string, number>()
  for (const disc of subject.discs) {
    const id = disc.visual?.entityId
    if (id) counts.set(id, (counts.get(id) ?? 0) + 1)
  }
  const patterns = subject.graduation.discs.sets.filter(
    (row) =>
      !row.recommendationConditionHint &&
      (!row.recommendationPurpose || row.recommendationPurpose === 'recommended'),
  )
  const matched = patterns.some((row) => {
    const pieces = row.pieces ?? [
      { ...row.fourPiece, count: 4 },
      { ...row.twoPiece, count: 2 },
    ]
    return (
      new Set(pieces.map((p) => p.entityId)).size === pieces.length &&
      pieces.reduce((n, p) => n + p.count, 0) === 6 &&
      pieces.every((piece) => (counts.get(piece.entityId) ?? 0) >= piece.count)
    )
  })
  const setStatus =
    missing.length ||
    !patterns.length ||
    subject.discs.length !== 6 ||
    subject.discs.some((d) => !d.visual?.entityId)
      ? 'unknown'
      : matched
        ? 'match'
        : 'review'
  return { missing, check, setStatus }
}

export function buildGoalGaps(
  subject: Pick<BuildData, 'panelFacts' | 'currentPanel'>,
  goals: BuildData['graduation']['panel'],
  ready: boolean,
) {
  const gaps = goals.flatMap((goal) => {
    const target = ready && goal.readiness ? goal.readiness.value : goal.minimum
    if (
      !goal.key ||
      target === undefined ||
      // Placement can hide a fifth required stat in Conditions. Only the
      // typed minimum, never a display-only reference, participates here.
      goal.minimum === undefined ||
      goal.semantic?.observation !== 'out_of_combat' ||
      goal.semantic.requirement !== 'required' ||
      goal.semantic.boundary !== 'minimum'
    )
      return []
    const current = subject.panelFacts.find((item) => item.key === goal.key)?.currentValue
    const valid =
      subject.currentPanel.availability === 'available' &&
      !subject.currentPanel.refreshState &&
      typeof current === 'number' &&
      Number.isFinite(current) &&
      current >= 0
    return [{ goal, missing: valid ? Math.max(0, target - current) : null }]
  })
  return {
    total: gaps.length,
    done: gaps.filter((item) => item.missing === 0).length,
    first: gaps.find((item) => item.missing !== null && item.missing > 0),
    unknown: gaps.some((item) => item.missing === null),
  }
}
