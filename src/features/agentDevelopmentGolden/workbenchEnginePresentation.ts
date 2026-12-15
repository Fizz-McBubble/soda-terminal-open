import { getPlayerEntityName } from '../../i18n/localizedRosterNames'
import { currentGameDataSelection } from '../../gameDataPacks/currentGameDataSelection'
import currentAdvice from '../../gameDataPacks/data/reviewed-workbench-engine-guidance.3.4.json'
import {
  getReviewedWorkbenchEngineGuidance33,
  reviewedWorkbenchEngineGuidanceVersion33,
  type ReviewedWorkbenchEngineGuidance,
} from '../../gameDataPacks/reviewedWorkbenchEngineGuidance33'
import { getAppLocale, resolveWEngineName } from '../../i18n'
import { engineConditionPresentation } from './engineConditionPresentation'
import { reviewedEngineConditionRules33 } from './reviewedEngineConditionRules33'
import type { GoldenWorkbenchData } from './types'

type Input = Pick<GoldenWorkbenchData, 'agentId' | 'engine' | 'graduation'>
export type EngineAdviceGroup = { engineId: string; name: string; lines: string[] }

const currentAdviceByAgent = currentAdvice.agents as Readonly<
  Partial<Record<string, ReviewedWorkbenchEngineGuidance>>
>

const knownInteger = (value: number | null | undefined, maximum: number, minimum = 1) =>
  value != null && Number.isInteger(value) && value >= minimum && value <= maximum ? value : null

export function workbenchEnginePresentation(subject: Input) {
  const en = getAppLocale() === 'en'
  const currentId = Object.hasOwn(subject.engine, 'currentId')
    ? subject.engine.currentId || null
    : subject.engine.visual?.entityId || null
  const rawName =
    !subject.engine.name || ['未记录音擎', 'Unrecorded W-Engine'].includes(subject.engine.name)
      ? en
        ? 'Unrecorded W-Engine'
        : '未记录音擎'
      : subject.engine.name
  const name = currentId ? resolveWEngineName(currentId, rawName) : rawName
  const recorded = Boolean(
    currentId || (rawName !== '未记录音擎' && rawName !== 'Unrecorded W-Engine' && rawName !== '—'),
  )
  const level = recorded ? knownInteger(subject.engine.level, 60, 0) : null
  const refinement = recorded ? knownInteger(subject.engine.refinement, 5) : null
  // The new options extend the qualitative workbench only. Solver and rating
  // inputs continue to use their separately verified candidate domains.
  const gameVersion = currentGameDataSelection.gameVersion
  const reviewedGuidance =
    (gameVersion === currentAdvice.gameVersion
      ? currentAdviceByAgent[subject.agentId]
      : undefined) ??
    (gameVersion === reviewedWorkbenchEngineGuidanceVersion33 ||
    gameVersion === currentAdvice.gameVersion
      ? getReviewedWorkbenchEngineGuidance33(subject.agentId)
      : undefined)
  const selectedOptions = reviewedGuidance
    ? reviewedGuidance.displayEngineIds
        .map((id) => reviewedGuidance.reviewedOptions.find((option) => option.id === id))
        .filter((option) => option !== undefined)
    : undefined
  const engineOptions = selectedOptions
    ? selectedOptions.map((option, index) => {
        const displayName = resolveWEngineName(option.id, option.name)
        return {
          tier: index === 0 ? ('推荐' as const) : ('替代' as const),
          name: displayName,
          bonus: '',
          visual: { entityId: option.id, name: displayName },
        }
      })
    : subject.graduation.engines.slice(0, 3).map((engine) => {
        const displayName = engine.visual?.entityId
          ? resolveWEngineName(engine.visual.entityId, engine.name)
          : engine.name
        return {
          ...engine,
          name: displayName,
          visual: engine.visual ? { ...engine.visual, name: displayName } : undefined,
        }
      })
  const recommendations = engineOptions.map((engine) => ({
    ...engine,
    // Account identity alone decides the marker. An upstream isCurrent flag or
    // matching display name cannot mark a different record as equipped.
    isCurrent: Boolean(currentId && engine.visual?.entityId === currentId),
    tierLabel:
      engine.tier === '推荐'
        ? en
          ? 'Recommended'
          : '推荐'
        : engine.tier === '首选'
          ? en
            ? 'Best'
            : '首选'
          : ['替代', 'S级替代', 'A级下位替代'].includes(engine.tier)
            ? en
              ? 'Alt'
              : '备选'
            : engine.tier === '下位'
              ? en
                ? 'Budget'
                : '下位'
              : en
                ? 'Alt'
                : '备选',
  }))
  const relevantIds = new Set([
    ...(currentId ? [currentId] : []),
    ...recommendations.flatMap((engine) => (engine.visual ? [engine.visual.entityId] : [])),
  ])
  const groups = new Map<string, EngineAdviceGroup>()
  for (const option of reviewedGuidance?.reviewedOptions ?? []) {
    if (!relevantIds.has(option.id)) continue
    groups.set(option.id, {
      engineId: option.id,
      name: resolveWEngineName(option.id, option.name),
      lines: [en && option.conditionEn ? option.conditionEn : option.condition],
    })
  }
  const rules =
    currentGameDataSelection.gameVersion === '3.3' || currentGameDataSelection.gameVersion === '3.4'
      ? (reviewedEngineConditionRules33[subject.agentId] ?? [])
      : []
  const bySource = new Map(rules.map((rule) => [rule.sourceText, rule]))
  const unreviewedConditions: string[] = []
  const legacyConditions = engineConditionPresentation(
    subject.graduation.engineConditions ?? [],
    subject.graduation.panelConditions ?? [],
  )
  for (const { text } of legacyConditions) {
    const rule = bySource.get(text)
    if (!rule) {
      // A changed source must be routed before entering player copy. Keep the
      // field available to the adoption audit, never show internal prose here.
      unreviewedConditions.push(text)
      continue
    }
    if (reviewedGuidance || rule.disposition !== 'engine') continue
    for (const note of rule.notes ?? []) {
      if (!relevantIds.has(note.engineId)) continue
      let group = groups.get(note.engineId)
      if (!group) {
        const engineName =
          getPlayerEntityName(note.engineId) ??
          recommendations.find((engine) => engine.visual?.entityId === note.engineId)?.name ??
          (currentId === note.engineId ? name : undefined)
        if (!engineName) continue
        group = { engineId: note.engineId, name: engineName, lines: [] }
        groups.set(note.engineId, group)
      }
      if (!group.lines.includes(note.text)) group.lines.push(note.text)
    }
  }
  return {
    current: {
      id: currentId,
      name,
      visual: currentId ? { entityId: currentId, name } : undefined,
      recorded,
      level,
      refinement,
      parameters: recorded
        ? en
          ? `Lv.${level ?? '—'} · R${refinement ?? '—'}`
          : `Lv.${level ?? '—'} · 精${refinement ?? '—'}`
        : '',
      parameterLabel: recorded
        ? en
          ? `Level ${level ?? 'unrecorded'}, Refinement ${refinement ?? 'unrecorded'}`
          : `等级${level ?? '未记录'}，精炼${refinement ?? '未记录'}`
        : undefined,
    },
    visibleRecommendations: recommendations.slice(0, 3),
    advice: [...groups.values()].sort(
      (left, right) =>
        (recommendations.findIndex((engine) => engine.visual?.entityId === left.engineId) + 1 ||
          Number.MAX_SAFE_INTEGER) -
        (recommendations.findIndex((engine) => engine.visual?.entityId === right.engineId) + 1 ||
          Number.MAX_SAFE_INTEGER),
    ),
    unreviewedConditions,
  }
}
