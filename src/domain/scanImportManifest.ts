import { canonicalJson, contentHash, sha256 } from '../application/contentHash'
import {
  legacyScanImportExpectedTotal,
  scanBatchManifestSchema,
  scanBatchManifestV2Schema,
  type ScanBatchManifest,
  type ScanImportBatchMeta,
  type ScanImportItem,
} from './scanImportStagingSchemas'

export const incrementalPrefixScanConfigPattern = /:incremental-prefix:(\d+)$/u

export function getScanBatchIncrementalPrefixLimit(
  batch: Pick<ScanImportBatchMeta, 'manifest'> | null | undefined,
): number | null {
  const configId = batch?.manifest?.scanConfigIdentity
  if (!configId) return null
  const match = incrementalPrefixScanConfigPattern.exec(configId)
  if (!match) return null
  const parsed = Number.parseInt(match[1] ?? '', 10)
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null
}

export function isIncrementalPrefixScanBatch(
  batch: Pick<ScanImportBatchMeta, 'manifest'> | null | undefined,
): boolean {
  return getScanBatchIncrementalPrefixLimit(batch) !== null
}

export function isLegacyScanImportBatch(
  batch: Pick<ScanImportBatchMeta, 'manifest' | 'total' | 'recognitionVersion'>,
) {
  return (
    !batch.manifest &&
    batch.total === legacyScanImportExpectedTotal &&
    /paddle/i.test(batch.recognitionVersion)
  )
}

type ScanManifestBatchIdentity = Pick<
  ScanImportBatchMeta,
  'id' | 'source' | 'createdAt' | 'dataVersion' | 'recognitionVersion' | 'sourceReport' | 'total'
>

function scanPayloadIdentityV1(items: ScanImportItem[]) {
  return items
    .map((item) => ({
      id: item.id,
      batchId: item.batchId,
      sequence: item.sequence,
      sourceIdentity: item.sourceIdentity,
      fingerprint: item.fingerprint,
      detailPath: item.evidence.detailPath,
      cardPath: item.evidence.cardPath,
      visualDetailHash: item.evidence.visualDetailHash,
    }))
    .toSorted((left, right) => left.sequence - right.sequence)
}

function scanPayloadIdentityV2(items: ScanImportItem[]) {
  return items
    .map((item) => ({
      id: item.id,
      batchId: item.batchId,
      sequence: item.sequence,
      sourceIdentity: item.sourceIdentity,
      duplicate: item.duplicate,
      fingerprint: item.fingerprint,
      lockState: item.lockState,
      candidate: item.candidate,
      fields: item.fields,
      confirmations: item.confirmations,
      issues: item.issues,
      state: item.state,
      evidence: item.evidence,
    }))
    .toSorted((left, right) => left.sequence - right.sequence)
}

// R4 v2 uses System.Text.Json. Its UTF-8 payload escapes non-ASCII space
// separators even with relaxed escaping. Keep the original evidence intact.
function scanPayloadHashV2(batch: ScanManifestBatchIdentity, items: ScanImportItem[]) {
  const payload = scanPayloadIdentityV2(items)
  if (batch.recognitionVersion !== 'PaddleOCR-PP-OCRv6-small-rec-onnx+r10c-dotnet-r4-v2')
    return contentHash(payload)
  const json = canonicalJson(payload).replace(
    /(?! )\p{Zs}/gu,
    (space) => `\\u${space.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0')}`,
  )
  return `sha256:${sha256(json)}`
}

function scanSourceIdentity(
  batch: ScanManifestBatchIdentity,
  manifest: Pick<
    ScanBatchManifest,
    'gameVersion' | 'scanConfigIdentity' | 'viewport' | 'legacyAdapter' | 'markLayout'
  >,
) {
  return {
    id: batch.id,
    source: batch.source,
    createdAt: batch.createdAt,
    dataVersion: batch.dataVersion,
    recognitionVersion: batch.recognitionVersion,
    sourceReport: batch.sourceReport,
    total: batch.total,
    gameVersion: manifest.gameVersion,
    scanConfigIdentity: manifest.scanConfigIdentity,
    viewport: manifest.viewport,
    legacyAdapter: manifest.legacyAdapter ?? null,
    ...(manifest.markLayout ? { markLayout: manifest.markLayout } : {}),
  }
}

export function createScanBatchManifest(
  batch: ScanManifestBatchIdentity,
  items: ScanImportItem[],
  input: {
    expectedTotal: number
    markLayout?: ScanBatchManifest['markLayout']
    gameVersion: string
    scanConfigIdentity: string
    viewport?: string | null
    legacyAdapter?: 'legacy-343-v1'
  },
): ScanBatchManifest {
  const uniqueItemCount = new Set(items.map((item) => item.sourceIdentity)).size
  const identity = {
    gameVersion: input.gameVersion,
    scanConfigIdentity: input.scanConfigIdentity,
    viewport: input.viewport ?? null,
    legacyAdapter: input.legacyAdapter,
    ...(input.markLayout ? { markLayout: input.markLayout } : {}),
  }
  return scanBatchManifestSchema.parse({
    schemaVersion: 2,
    batchId: batch.id,
    expectedTotal: input.expectedTotal,
    capturedTotal: items.length,
    uniqueItemCount,
    ...identity,
    payloadHash: scanPayloadHashV2(batch, items),
    sourceHash: contentHash(scanSourceIdentity(batch, identity)),
  })
}

export function resolveScanBatchManifest(
  batch: ScanImportBatchMeta,
  items: ScanImportItem[],
  options: { allowLegacy343?: boolean; allowManifestV1ReadOnly?: boolean } = {},
): { manifest: ScanBatchManifest; legacy: boolean } {
  const manifest =
    batch.manifest ??
    (options.allowLegacy343 &&
    isLegacyScanImportBatch(batch) &&
    items.length === legacyScanImportExpectedTotal &&
    new Set(items.map((item) => item.sourceIdentity)).size === legacyScanImportExpectedTotal
      ? createScanBatchManifest(batch, items, {
          expectedTotal: legacyScanImportExpectedTotal,
          gameVersion: batch.dataVersion,
          scanConfigIdentity: 'legacy-343-v1',
          legacyAdapter: 'legacy-343-v1',
        })
      : null)
  if (!manifest) throw new Error('扫描批次缺少版本化 manifest，不能推断预期总数。')
  const parsed = scanBatchManifestSchema.parse(manifest)
  if (parsed.schemaVersion === 1 && !options.allowManifestV1ReadOnly)
    throw new Error('扫描批次 manifest v1 仅允许显式只读审计，不能进入正式暂存或导入。')
  if (
    parsed.markLayout &&
    (parsed.schemaVersion !== 2 ||
      parsed.legacyAdapter ||
      isIncrementalPrefixScanBatch(batch) ||
      parsed.markLayout.warehouseTotal < parsed.expectedTotal)
  )
    throw new Error('扫描批次的仓库总数与采集范围不符。')
  if (parsed.batchId !== batch.id) throw new Error('扫描批次 manifest 的 batchId 不一致。')
  if (batch.total !== parsed.expectedTotal)
    throw new Error('扫描批次声明数量与 manifest 预期总数不一致。')
  if (items.length !== parsed.capturedTotal || parsed.capturedTotal !== parsed.expectedTotal)
    throw new Error(`扫描批次捕获数量 ${items.length} 与预期 ${parsed.expectedTotal} 不一致。`)
  const uniqueItemCount = new Set(items.map((item) => item.sourceIdentity)).size
  if (uniqueItemCount !== parsed.uniqueItemCount || uniqueItemCount !== parsed.expectedTotal)
    throw new Error('扫描批次包含重复稳定身份或唯一记录数量不完整。')
  if (items.some((item) => item.batchId !== batch.id)) throw new Error('扫描暂存项批次 ID 不一致。')
  const expectedPayloadHash =
    parsed.schemaVersion === 2
      ? scanPayloadHashV2(batch, items)
      : contentHash(scanPayloadIdentityV1(items))
  if (parsed.payloadHash !== expectedPayloadHash) throw new Error('扫描批次 payloadHash 校验失败。')
  if (parsed.sourceHash !== contentHash(scanSourceIdentity(batch, parsed)))
    throw new Error('扫描批次 sourceHash 校验失败。')
  return { manifest: parsed, legacy: parsed.legacyAdapter === 'legacy-343-v1' }
}

export function refreshScanBatchManifestPayloadHash(
  batch: ScanImportBatchMeta,
  items: ScanImportItem[],
) {
  const manifest = scanBatchManifestV2Schema.parse(batch.manifest)
  if (manifest.sourceHash !== contentHash(scanSourceIdentity(batch, manifest)))
    throw new Error('扫描批次 sourceHash 校验失败。')
  if (items.length !== manifest.expectedTotal)
    throw new Error('扫描批次复核内容数量与 manifest 预期总数不一致。')
  if (
    items.some((item) => item.batchId !== batch.id) ||
    new Set(items.map((item) => item.sourceIdentity)).size !== manifest.expectedTotal
  )
    throw new Error('扫描批次复核内容身份不完整。')
  return scanBatchManifestV2Schema.parse({
    ...manifest,
    payloadHash: scanPayloadHashV2(batch, items),
  })
}
