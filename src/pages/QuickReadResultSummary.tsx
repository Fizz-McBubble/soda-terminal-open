import { ImportResultSummary } from './ImportResultSummary'
import type { AssetQuickReadPreview } from './assetQuickReadEntryContract'

interface QuickReadResultSummaryProps {
  preview: AssetQuickReadPreview
  targetAccountName: string
  regionalFile: boolean
  compact: boolean
  isEn: boolean
}

export function QuickReadResultSummary({
  preview,
  targetAccountName,
  regionalFile,
  compact,
  isEn,
}: QuickReadResultSummaryProps) {
  const resultSummary = compact ? [] : preview.validSummary
  const regionLabel = regionalFile
    ? isEn
      ? 'File region: '
      : '文件区服：'
    : isEn
      ? 'Server: '
      : '区服：'
  return (
    <ImportResultSummary
      compact={compact}
      isEn={isEn}
      accountName={targetAccountName}
      region={preview.regionLabel && regionLabel + preview.regionLabel}
      metrics={[
        {
          kind: 'agents',
          label: isEn ? 'Agents' : '代理人',
          count: preview.counts.agents,
        },
        {
          kind: 'discs',
          label: isEn ? 'Drive Discs' : '驱动盘',
          previous: preview.previousDiscCount,
          count: preview.counts.discs,
        },
      ]}
      details={resultSummary}
    />
  )
}
