import { assessScanImportItem, normalizeCandidate } from './scanImportAssessment'
import type { ScanImportAssessmentContext } from './scanImportAssessment'
export { assessScanImportItem, type ScanImportAssessmentContext } from './scanImportAssessment'
import { scanReviewSnapshotSchema } from './scanImportStagingSchemas'
import type {
  ScanImportItem,
  ScanImportBatchMeta,
  ScanImportReviewPatch,
  ScanImportBatchMatch,
} from './scanImportStagingSchemas'
export * from './scanImportStagingSchemas'
export {
  createScanBatchManifest,
  getScanBatchIncrementalPrefixLimit,
  incrementalPrefixScanConfigPattern,
  isIncrementalPrefixScanBatch,
  isLegacyScanImportBatch,
  refreshScanBatchManifestPayloadHash,
  resolveScanBatchManifest,
} from './scanImportManifest'
import { z } from 'zod'
import type { StatKey } from './schemas'
import { applyScanReviewFields, validateScanReviewPatch } from './scanManualCalibration'
export { summarizeScanImportItems } from './scanImportSummary'

function confirmedFieldNames(candidate: ScanImportItem['candidate']) {
  return [
    'setName',
    'slot',
    'level',
    'rarity',
    'mainStat',
    'mainStatValue',
    'lockState',
    ...candidate.subStats.map((_, index) => `subStats.${index}`),
  ]
}

function markUserConfirmedFields(
  item: ScanImportItem,
  patch: ScanImportReviewPatch,
  confirmedAt: string,
  confirmedFields = confirmedFieldNames(patch.candidate),
) {
  const fields = { ...item.fields }
  const values: Record<string, unknown> = {
    setName: patch.candidate.setName,
    slot: patch.candidate.slot,
    level: patch.candidate.level,
    rarity: patch.candidate.rarity,
    mainStat: patch.candidate.mainStat,
    mainStatValue: patch.candidate.mainStatValue,
    subStats: patch.candidate.subStats.map(({ stat, value, upgrades }) => ({
      stat,
      value,
      upgrades,
    })),
    lockState: patch.lockState,
  }
  patch.candidate.subStats.forEach((subStat, index) => {
    values[`subStats.${index}`] = {
      stat: subStat.stat,
      value: subStat.value,
      upgrades: subStat.upgrades,
    }
  })
  for (const [field, value] of Object.entries(values)) {
    if (!confirmedFields.includes(field)) continue
    const previous = fields[field]
    fields[field] = {
      rawText: previous?.rawText ?? '',
      normalizedValue: value,
      confidence: 'high',
      evidence: [
        ...(previous?.evidence ?? []),
        `user-confirmed-at=${confirmedAt}`,
        `previous-confidence=${previous?.confidence ?? 'missing'}`,
        `previous-normalized=${JSON.stringify(previous?.normalizedValue ?? null)}`,
        `previous-rule=${previous?.rule ?? 'missing'}`,
        `previous-source=${previous?.source ?? 'missing'}`,
      ],
      rule: 'user_confirmed',
      source: 'user-review',
    }
  }
  return fields
}

function reviewFieldValue(snapshot: z.infer<typeof scanReviewSnapshotSchema>, field: string) {
  if (field === 'setName')
    return { setId: snapshot.candidate.setId, setName: snapshot.candidate.setName }
  if (field === 'slot') return snapshot.candidate.slot
  if (field === 'level') return snapshot.candidate.level
  if (field === 'rarity') return snapshot.candidate.rarity
  if (field === 'mainStat') return snapshot.candidate.mainStat
  if (field === 'mainStatValue') return snapshot.candidate.mainStatValue
  if (field === 'subStats')
    return snapshot.candidate.subStats.map(({ stat, value, upgrades }) => ({
      stat,
      value,
      upgrades,
    }))
  if (field === 'lockState') return snapshot.lockState
  const subStatIndex = field.match(/^subStats\.(\d+)$/)?.[1]
  if (subStatIndex === undefined) return undefined
  const subStat = snapshot.candidate.subStats[Number(subStatIndex)]
  return subStat
    ? { stat: subStat.stat, value: subStat.value, upgrades: subStat.upgrades }
    : undefined
}

function applyConfirmedReviewFields(
  target: ScanImportItem,
  sourceAfter: z.infer<typeof scanReviewSnapshotSchema>,
  fields: string[],
) {
  const result = applyScanReviewFields(target, sourceAfter, fields)
  return { ...result, candidate: normalizeCandidate(result.candidate, target.fields) }
}

export function confirmScanImportItem(
  input: ScanImportItem,
  patch: ScanImportReviewPatch,
  context: ScanImportAssessmentContext,
  confirmedAt = new Date().toISOString(),
  declaredFieldsOnly = false,
) {
  const fields = patch.fields ?? confirmedFieldNames(patch.candidate)
  const parsed = validateScanReviewPatch(input, patch)
  // Legacy recovery consumers use whole-snapshot confirmation. Account review
  // explicitly selects the bounded declared-field contract after DB guards.
  const applied = declaredFieldsOnly
    ? applyScanReviewFields(input, parsed, fields)
    : {
        ...parsed,
        candidate: {
          ...parsed.candidate,
          subStats: parsed.candidate.subStats.map((row) => ({
            ...row,
            confidence: 'high' as const,
          })),
        },
      }
  const confirmedCandidate = normalizeCandidate(applied.candidate, input.fields)
  const confirmation = {
    contract: 'user_confirmed.v1' as const,
    confirmedAt,
    source: 'user' as const,
    fields,
    before: { candidate: input.candidate, lockState: input.lockState },
    after: { candidate: confirmedCandidate, lockState: applied.lockState },
  }
  return assessScanImportItem(
    {
      ...input,
      candidate: confirmedCandidate,
      lockState: applied.lockState,
      fields: markUserConfirmedFields(
        input,
        { candidate: confirmedCandidate, lockState: applied.lockState },
        confirmedAt,
        fields,
      ),
      confirmations: [...(input.confirmations ?? []), confirmation],
      updatedAt: confirmedAt,
    },
    context,
  )
}

export function migrateConfirmedScanImportItem(
  target: ScanImportItem,
  source: ScanImportItem,
  sourceConfirmation: ScanImportItem['confirmations'][number],
  match: ScanImportBatchMatch,
  context: ScanImportAssessmentContext,
  confirmedAt = new Date().toISOString(),
) {
  if (
    JSON.stringify(source.candidate) !== JSON.stringify(sourceConfirmation.after.candidate) ||
    source.lockState !== sourceConfirmation.after.lockState
  )
    throw new Error('来源人工确认与当前暂存值不一致，不能安全跨批次迁移。')

  if (!sourceConfirmation.fields.length) throw new Error('来源人工确认没有可迁移字段。')
  const targetBefore = { candidate: target.candidate, lockState: target.lockState }
  for (const field of sourceConfirmation.fields) {
    const evidence = target.fields[field]
    const targetValue = reviewFieldValue(targetBefore, field)
    const sourceValue = reviewFieldValue(sourceConfirmation.after, field)
    if (
      evidence?.confidence === 'high' &&
      evidence.normalizedValue !== null &&
      JSON.stringify(targetValue) !== JSON.stringify(sourceValue)
    )
      throw new Error(`${field} 与新批次高置信值冲突。`)
  }
  const patch = applyConfirmedReviewFields(
    target,
    sourceConfirmation.after,
    sourceConfirmation.fields,
  )
  const migrated = assessScanImportItem(
    {
      ...target,
      candidate: patch.candidate,
      lockState: patch.lockState,
      fields: markUserConfirmedFields(target, patch, confirmedAt, sourceConfirmation.fields),
      confirmations: [
        ...(target.confirmations ?? []),
        {
          contract: 'user_confirmed.v1',
          confirmedAt,
          source: 'cross_batch_migration',
          fields: sourceConfirmation.fields,
          before: sourceConfirmation.before,
          after: patch,
          migration: {
            sourceBatchId: source.batchId,
            sourceItemId: source.id,
            sourceConfirmationAt: sourceConfirmation.confirmedAt,
            matchMethod: match.matchMethod,
            matchConfidence: match.matchConfidence,
            targetBefore,
            sourceFieldEvidence: Object.fromEntries(
              sourceConfirmation.fields.flatMap((field) =>
                source.fields[field] ? [[field, source.fields[field]]] : [],
              ),
            ),
          },
        },
      ],
      updatedAt: confirmedAt,
    },
    context,
  )
  if (migrated.state !== 'ready')
    throw new Error(`迁移后仍有领域问题：${migrated.issues.map((item) => item.message).join('；')}`)
  return migrated
}

function legacyConfirmedAt(item: ScanImportItem, fields: string[]) {
  for (const field of fields) {
    const marker = item.fields[field]?.evidence.find((entry) => entry.startsWith('manual-review='))
    if (marker) return marker.slice('manual-review='.length)
  }
  return item.updatedAt
}

export function reassessSavedScanImportItem(
  input: ScanImportItem,
  context: ScanImportAssessmentContext,
) {
  const legacyFields = Object.keys(input.fields).filter(
    (field) =>
      input.fields[field]?.rule === 'manual_review_confirmation' ||
      input.fields[field]?.source === 'user-review',
  )
  if (!legacyFields.length) return assessScanImportItem(input, context)
  const candidate = normalizeCandidate(
    {
      ...input.candidate,
      subStats: input.candidate.subStats.map((subStat, index) => ({
        ...subStat,
        confidence: legacyFields.includes(`subStats.${index}`)
          ? ('high' as const)
          : subStat.confidence,
      })),
    },
    input.fields,
  )
  const hasConfirmationAudit = (input.confirmations ?? []).some(
    (confirmation) => confirmation.contract === 'user_confirmed.v1',
  )
  const confirmedAt = legacyConfirmedAt(input, legacyFields)
  return assessScanImportItem(
    {
      ...input,
      candidate,
      confirmations: hasConfirmationAudit
        ? input.confirmations
        : [
            ...(input.confirmations ?? []),
            {
              contract: 'user_confirmed.v1',
              confirmedAt,
              source: 'legacy_migration',
              fields: legacyFields,
              before: null,
              after: { candidate, lockState: input.lockState },
            },
          ],
    },
    context,
  )
}

export function createStandardImportFromStaging(
  batch: ScanImportBatchMeta,
  items: ScanImportItem[],
) {
  const ready = items.filter((item) => item.state === 'ready')
  return {
    format: 'soda-terminal-drive-disc-import',
    formatVersion: 1,
    source: {
      adapter: 'soda-terminal-scan-staging',
      sourceFile: batch.sourceReport,
      capturedAt: batch.createdAt,
      detailPanel: {
        resolution: batch.manifest?.viewport ?? undefined,
        region: 'DETAIL',
        // A rarity-filtered traversal can have compacted out A/B between S cells.
        // Preserve panel identity for import and recovery, never reuse that ordinal.
        ...(batch.manifest?.markLayout?.sPrefix === false
          ? { scanOrderBlocked: true as const }
          : {}),
      },
    },
    batch: { id: batch.id, note: `识别版本 ${batch.recognitionVersion}` },
    discs: ready.map((item) => ({
      setId: item.candidate.setId as string,
      setName: item.candidate.setName as string,
      slot: item.candidate.slot as 1 | 2 | 3 | 4 | 5 | 6,
      level: item.candidate.level as number,
      rarity: item.candidate.rarity as 'B' | 'A' | 'S',
      mainStat: item.candidate.mainStat as StatKey,
      subStats: item.candidate.subStats.map((subStat) => ({
        stat: subStat.stat as StatKey,
        value: subStat.value as number,
        upgrades: subStat.upgrades as number,
      })),
      // Locking is a game-local player action, not Soda product data. Retained R4 evidence
      // remains auditable, while imported assets always use the neutral local value.
      locked: false,
      sourceId: item.sourceIdentity,
    })),
  }
}
