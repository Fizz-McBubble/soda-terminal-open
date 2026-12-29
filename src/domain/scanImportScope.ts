import type { ScanImportBatchMeta } from './scanImportStagingSchemas'

export const incrementalScanChangeNotice =
  '发现可能是已记录驱动盘升级或变化的结果。本次补扫尚未导入，请用完整扫描核对仓库。'

export const incrementalScanReplacementNotice =
  '增量前 N 张补扫批次只能以合并模式新增入库，已阻止整仓替换。'

/** An invalid prefix limit is still evidence of a partial scan, never of a full one. */
export function hasIncrementalScanScope(batch: Pick<ScanImportBatchMeta, 'manifest'>) {
  const config = batch.manifest?.scanConfigIdentity
  return (
    config?.split(':').some((part) => part.trim().toLowerCase() === 'incremental-prefix') ?? false
  )
}

export function assertFullScanBatch(batch: Pick<ScanImportBatchMeta, 'manifest'>) {
  if (hasIncrementalScanScope(batch)) throw new Error(incrementalScanReplacementNotice)
}
