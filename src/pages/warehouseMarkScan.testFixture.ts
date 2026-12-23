import { driveDiscFactIdentity } from '../db/discReplacementFacts'
import type { DriveDisc } from '../domain/schemas'
import { it, expect } from 'vitest'
import { resolveMarkOrder, fullScanConfig } from './warehouseMarkOrder'
import { markScanGridPosition, matchMarkRows } from './warehouseGameMarkModel'
import { date, disc } from './warehouseMarkFixture'

import { createScanBatchManifest } from '../domain/scanImportManifest'
import type { ScanImportItem, ScanImportBatchMeta } from '../domain/scanImportStagingSchemas'

import { type WarehouseReviewItem } from './warehouseCleanupReview'

import { initialFilters } from './warehouseDiscPresentation'
import { evidence } from './WarehouseRetentionEvidence.testFixture'
export const keep: WarehouseReviewItem = {
  disc,
  action: 'keep',
  recommendationState: 'current',
  evidenceState: 'complete',
  finalRecommendation: { action: 'keep', state: 'current', basis: 'absolute_quality' },
  absoluteRetention: evidence({ disposition: 'keep', reasonKind: 'quality_keep' }),
  compatibleAgentIds: [],
  affectedAgentIds: [],
  affectedPlans: [],
  affectedTeams: [],
  usageAgentIds: [],
  statuses: [],
  reasons: [],
  alternativeDiscIds: [],
}
export const cleanup: WarehouseReviewItem = {
  ...keep,
  action: 'cleanup',
  cleanupGroup: 'first',
  finalRecommendation: { ...keep.finalRecommendation!, action: 'cleanup' },
  absoluteRetention: evidence({
    disposition: 'cleanup_candidate',
    reasonKind: 'proven_low_ceiling',
  }),
  cleanupAssessment: {
    complete: true,
    cleanupEvidenceComplete: true,
    deleteAfterFeasible: true,
    adoptedSetIdentity: true,
    protectedDemandCoverageComplete: true,
    protectedDemandReferencesResolved: true,
  } as WarehouseReviewItem['cleanupAssessment'],
}
export const scope = { actions: [keep], filters: initialFilters, analyzed: [disc], discs: [disc] }
export function fixture() {
  const batch: ScanImportBatchMeta = {
    id: 'batch-marks',
    source: 'screen',
    createdAt: date,
    updatedAt: date,
    dataVersion: '3.4',
    recognitionVersion: 'paddle',
    sourceReport: 'fixture',
    total: 1,
    importHistory: [],
    reviewState: { revision: 0, preflight: 'complete', armedRevision: null, preflightRevision: 0 },
  }
  const item: ScanImportItem = {
    id: 'row',
    batchId: batch.id,
    sourceIdentity: 'source',
    fingerprint: 'panel',
    sequence: 1,
    duplicate: false,
    state: 'ready',
    fields: {},
    issues: [],
    confirmations: [],
    lockState: 'unknown',
    updatedAt: date,
    evidence: { cardPath: 'card', detailPath: 'detail', visualDetailHash: 'panel', rawText: {} },
    candidate: {
      setId: disc.setId,
      setName: '啄木鸟电音',
      slot: 1,
      level: 15,
      rarity: 'S',
      mainStat: 'hp_flat',
      mainStatValue: 2200,
      subStats: disc.subStats.toReversed().map((s) => ({ ...s, confidence: 'high', rawText: '' })),
    },
  }
  const sign = (source: ScanImportItem, config = 'full') => ({
    ...batch,
    manifest: createScanBatchManifest(batch, [source], {
      expectedTotal: 1,
      gameVersion: '3.4',
      scanConfigIdentity: config,
    }),
  })
  return { batch: sign(item), item, sign }
}

export function registerMarkOrderCases() {
  it('uses a single snapshot, including unselected positions, with the same layout as a complete scan', () => {
    const make = (n: number, setId = disc.setId, changes: Partial<DriveDisc> = {}): DriveDisc => ({
      ...disc,
      setId,
      id: 'd' + n,
      importBatchId: 'asset-quick-read-' + 'a'.repeat(64),
      importSource: {
        adapter: 'asset-quick-read',
        sourceId: 'asset-quick-read:' + n,
        capturedAt: date,
      },
      ...changes,
    })
    const pool = [
      make(10),
      make(5, 'set-astral-voice'),
      make(7, 'set-branch-blade-song'),
      make(12, 'set-34300', { level: 0 }),
      make(30, 'set-34300'),
      make(8, 'set-shadow-harmony'),
      make(21),
      make(9),
      make(90, disc.setId, { slot: 2 }),
      make(6, disc.setId, { rarity: 'A', level: 12 }),
    ]
    const equipped = new Set(['d9'])
    const quick = resolveMarkOrder(pool, equipped)
    expect(quick?.ordered?.map((d) => d.id)).toEqual([
      'd30',
      'd8',
      'd7',
      'd5',
      'd9',
      'd21',
      'd10',
      'd90',
      'd12',
      'd6',
    ])
    expect(quick?.index).toHaveLength(9)
    expect(quick?.estimated).toBe(true)
    const calibrated = quick!.ordered!.map((d, i) => ({
      ...d,
      importSource: {
        ...d.importSource!,
        ...(d.rarity === 'S' ? { scanSequence: i + 1 } : {}),
      },
    }))
    expect(resolveMarkOrder(calibrated.toReversed(), equipped)?.estimated).toBe(false)
    // The filtered list may still be displayed, never renumber it into a full mark plan.
    expect(resolveMarkOrder(calibrated.slice(1), equipped)).toBeUndefined()
    expect(resolveMarkOrder([...calibrated.slice(0, -2), pool[3]!], equipped)).toBeUndefined()
    const scan = { config: fullScanConfig, index: quick!.index.toReversed() }
    expect(resolveMarkOrder(pool, equipped, scan)?.ordered?.map(driveDiscFactIdentity)).toEqual(
      quick!.ordered!.map(driveDiscFactIdentity),
    )
    expect(resolveMarkOrder(pool.slice(1), equipped, scan)?.ordered).toBeUndefined()
    expect(resolveMarkOrder([...pool, make(9)], equipped)).toBeUndefined()
    expect(
      resolveMarkOrder([...pool, make(23, disc.setId, { importBatchId: 'other' })], equipped),
    ).toBeUndefined()
    expect(resolveMarkOrder([...pool, make(23, 'unmapped')], equipped)).toBeUndefined()
    expect(matchMarkRows([pool[0]!], quick!.index)[0]?.reason).toBe('duplicate')
    expect(markScanGridPosition(10, quick!.config)).toEqual({ row: 2, column: 1 })
  })
}
