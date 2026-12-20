import type { DriveDisc } from '../domain/schemas'
import { contentHash } from './contentHash'
import { extendedPanelKeys, type ExtendedPanelKey } from '../domain/characterPanelStats'
import type { DevelopmentDiscScore } from './publicDevelopmentDiscScore'

export const developmentComparisonPanelsContract = 'soda-development-comparison-panels/v1' as const

export const developmentPanelKeys = [
  'hp',
  'atk',
  'def',
  'impact',
  'critRate',
  'critDamage',
  'anomalyMastery',
  'anomalyProficiency',
  'pen',
  'penRatio',
  'energyRegen',
] as const

export type DevelopmentPanelTargets = Pick<
  DevelopmentComparisonPanels,
  'targetDisplayByLabel' | 'targetConditionsByLabel' | 'readinessTargets'
>

export type DevelopmentComparisonPanel = {
  /** Only an explicitly parameterized build may override the account targets. */
  targets?: DevelopmentPanelTargets
  discFingerprint: string
  parameterFingerprint?: string
  status: 'ok' | 'unsupported'
  values: Record<(typeof developmentPanelKeys)[number], number> &
    Partial<Record<ExtendedPanelKey | 'lacerationDamage', number>>
  reason?: string
  /** Optional in v1 snapshots. Missing or invalid data is never a cached score. */
  discScore?: DevelopmentDiscScore
}

export type DevelopmentComparisonPanels = {
  contract: typeof developmentComparisonPanelsContract
  agentId: string
  entries: DevelopmentComparisonPanel[]
  targetDisplayByLabel: Record<string, string>
  readinessTargets?: import('./buildReadiness').ReadinessTargets
  /** Optional for v1 snapshots; absence never implies unconditional source applicability. */
  targetConditionsByLabel?: Record<string, readonly string[]>
  saveKnowledge: {
    scenario: string
    profileId: string
    status: 'formal' | 'candidate' | 'missing'
    version: string
    source: string
    currentEngineRecorded: boolean
    /** Current-account reference bound to this comparison capture. */
    severianSignatureRefinement?: number
  }
}

/** Bind the read-only panel to all disc facts, not just IDs, across cache and account changes. */
export function developmentPanelDiscFingerprint(discs: DriveDisc[]) {
  return contentHash(
    discs
      .toSorted((a, b) => a.slot - b.slot || a.id.localeCompare(b.id))
      .map((disc) => ({
        id: disc.id,
        setId: disc.setId,
        slot: disc.slot,
        level: disc.level,
        rarity: disc.rarity,
        mainStat: disc.mainStat,
        subStats: disc.subStats,
        locked: disc.locked,
        favorite: disc.favorite,
        tags: disc.tags,
        discVersion: disc.discVersion,
        importBatchId: disc.importBatchId,
        importFingerprint: disc.importFingerprint,
        importSource: disc.importSource,
        evaluationSnapshot: disc.evaluationSnapshot,
        previousEvaluationSnapshot: disc.previousEvaluationSnapshot,
        createdAt: disc.createdAt,
        updatedAt: disc.updatedAt,
        dataVersion: disc.dataVersion,
      })),
  )
}

function validTargets(value: DevelopmentPanelTargets) {
  return Boolean(
    value &&
    value.targetDisplayByLabel != null &&
    typeof value.targetDisplayByLabel === 'object' &&
    !Array.isArray(value.targetDisplayByLabel) &&
    Object.values(value.targetDisplayByLabel).every((target) => typeof target === 'string') &&
    (value.readinessTargets === undefined ||
      (value.readinessTargets !== null &&
        typeof value.readinessTargets === 'object' &&
        !Array.isArray(value.readinessTargets) &&
        Object.entries(value.readinessTargets).every(
          ([key, point]) =>
            point != null &&
            point.key === key &&
            developmentPanelKeys.some((stat) => stat === key) &&
            Number.isFinite(point.value) &&
            Number.isFinite(point.endgame) &&
            point.value > 0 &&
            point.value < point.endgame &&
            ['guide', 'afterburn', 'community'].includes(point.basis),
        ))) &&
    (value.targetConditionsByLabel === undefined ||
      (value.targetConditionsByLabel !== null &&
        typeof value.targetConditionsByLabel === 'object' &&
        !Array.isArray(value.targetConditionsByLabel) &&
        Object.values(value.targetConditionsByLabel).every(
          (conditions) =>
            Array.isArray(conditions) &&
            conditions.every((condition) => typeof condition === 'string'),
        ))),
  )
}

export function hasDevelopmentComparisonPanels(
  value: DevelopmentComparisonPanels | undefined,
  agentId: string,
): value is DevelopmentComparisonPanels {
  return Boolean(
    value?.contract === developmentComparisonPanelsContract &&
    value.agentId === agentId &&
    Array.isArray(value.entries) &&
    validTargets(value) &&
    typeof value.saveKnowledge?.scenario === 'string' &&
    typeof value.saveKnowledge.profileId === 'string' &&
    ['formal', 'candidate', 'missing'].includes(value.saveKnowledge.status) &&
    typeof value.saveKnowledge.version === 'string' &&
    typeof value.saveKnowledge.source === 'string' &&
    typeof value.saveKnowledge.currentEngineRecorded === 'boolean' &&
    (value.saveKnowledge.severianSignatureRefinement === undefined ||
      (agentId === 'agent-severian' &&
        Number.isInteger(value.saveKnowledge.severianSignatureRefinement) &&
        value.saveKnowledge.severianSignatureRefinement >= 1 &&
        value.saveKnowledge.severianSignatureRefinement <= 5)) &&
    value.entries.every(
      (entry) =>
        typeof entry.discFingerprint === 'string' &&
        (entry.targets === undefined ||
          (typeof entry.parameterFingerprint === 'string' && validTargets(entry.targets))) &&
        (entry.status === 'ok' || entry.status === 'unsupported') &&
        (entry.reason === undefined || typeof entry.reason === 'string') &&
        (entry.values?.lacerationDamage === undefined ||
          Number.isFinite(entry.values.lacerationDamage)) &&
        extendedPanelKeys.every(
          (key) => entry.values?.[key] === undefined || Number.isFinite(entry.values[key]),
        ) &&
        developmentPanelKeys.every((key) => Number.isFinite(entry.values?.[key])),
    ),
  )
}

export function findDevelopmentComparisonPanel(
  presentation: DevelopmentComparisonPanels | undefined,
  discs: DriveDisc[],
  parameters?: import('../decision/developmentValueBenchmark').DevelopmentComparisonParameters,
) {
  return (
    presentation?.entries.find(
      (entry) =>
        entry.discFingerprint === developmentPanelDiscFingerprint(discs) &&
        (entry.parameterFingerprint ?? null) === (parameters ? contentHash(parameters) : null),
    ) ?? null
  )
}
