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
  const resultSummary = (
    (compact ? preview.compactSummary : undefined) ??
    preview.validSummary ??
    []
  ).filter(
    (s) =>
      !compact ||
      !/^(?:本次仅检查已出现的代理人和|This check only covers detected Agents)/u.test(s),
  )

  return (
    <>
      <p className="asset-quick-read__target">
        {isEn ? 'Import to: ' : '导入目标：'}
        <strong>
          {targetAccountName || (isEn ? 'No target account selected' : '尚未选择目标账户')}
        </strong>
        {preview.regionLabel && (
          <span>
            {regionalFile
              ? isEn
                ? ' · File region: '
                : ' · 文件区服：'
              : isEn
                ? ' · Server: '
                : ' · 区服：'}
            {preview.regionLabel}
          </span>
        )}
      </p>
      <dl className="asset-quick-read__counts">
        <div>
          <dt>{isEn ? 'Agents' : '代理人'}</dt>
          <dd>
            {preview.counts.agents}
            {isEn ? '' : ' 位'}
          </dd>
        </div>
        <div>
          <dt>{isEn ? 'Total Drive Discs' : '驱动盘总数'}</dt>
          <dd>
            {preview.counts.discs}
            {isEn ? '' : ' 张'}
          </dd>
        </div>
      </dl>
      {resultSummary.length > 0 && (
        <ul className="asset-quick-read__summary">
          {resultSummary.map((summary, index) => (
            <li key={index}>{summary}</li>
          ))}
        </ul>
      )}
    </>
  )
}
