import { AlertTriangle, ShieldCheck } from 'lucide-react'
import { useI18n } from '../i18n'
import type { ScannerAssistantSnapshot } from '../scanner/runtime'
import { getAverageScannerRate } from './scannerAssistantPresentation'

export function ScannerCompletedSummary({
  snapshot,
  completedImportCount,
}: {
  snapshot: ScannerAssistantSnapshot
  completedImportCount: number | null
}) {
  const { locale } = useI18n()
  const isEn = locale === 'en'
  const discCount = (count: number) =>
    isEn ? `${count} ${count === 1 ? 'disc' : 'discs'}` : `${count} 张`
  if (snapshot.state !== 'completed') return null
  if (!snapshot.summary)
    return (
      <p role="alert">
        {isEn
          ? 'The result summary is missing. The original result is saved, but it cannot be imported safely.'
          : '结果摘要缺失，无法确认可导入范围。原结果保留，当前不能导入。'}
      </p>
    )
  const averageRate = getAverageScannerRate(snapshot)
  return (
    <div
      className="scanner-web__summary"
      aria-label={isEn ? 'Drive Disc import summary' : '驱动盘导入摘要'}
    >
      <article>
        <AlertTriangle aria-hidden="true" size={20} />
        <span>
          {isEn ? 'Scan results' : '本次结果'}
          {averageRate == null
            ? ''
            : isEn
              ? ` · Average: ${averageRate} discs/min`
              : ` · 平均 ${averageRate} 张/分钟`}
        </span>
        <strong>{discCount(snapshot.summary.uniqueRecords)}</strong>
        <small>
          {isEn
            ? snapshot.summary.resultStatus === 'blocked_import'
              ? 'Recognized'
              : 'Ready to import'
            : snapshot.summary.resultStatus === 'blocked_import'
              ? '已识别'
              : '可直接导入'}{' '}
          {discCount(snapshot.summary.reliable)}
        </small>
      </article>
      <article>
        <ShieldCheck aria-hidden="true" size={20} />
        <span>{isEn ? 'Needs review' : '待校准'}</span>
        <strong>{discCount(snapshot.summary.needsReview)}</strong>
        <small>
          {snapshot.summary.unreadable > 0
            ? isEn
              ? `Unreadable: ${discCount(snapshot.summary.unreadable)}`
              : `未识别 ${snapshot.summary.unreadable} 张`
            : isEn
              ? 'Your account updates after you confirm the import'
              : '确认导入前不会改动账户'}
        </small>
      </article>
      {completedImportCount !== null && (
        <article>
          <span>{isEn ? 'Imported' : '已导入'}</span>
          <strong>{discCount(completedImportCount)}</strong>
          <small>{isEn ? 'Current account updated' : '当前账户已更新'}</small>
        </article>
      )}
    </div>
  )
}
