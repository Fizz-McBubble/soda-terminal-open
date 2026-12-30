import { Clock3, LoaderCircle, Pause } from 'lucide-react'
import { useI18n } from '../i18n'
import { scannerStageLabel, scannerWindowSummary } from './scannerDiagnosticCopy'
import type { ScannerAssistantSnapshot } from '../scanner/runtime'
import { getAverageScannerRate } from './scannerAssistantPresentation'

export function ScannerProgress({ snapshot }: { snapshot: ScannerAssistantSnapshot }) {
  const { locale } = useI18n()
  const isEn = locale === 'en'
  const processed = snapshot.progress?.processed ?? 0
  const total = snapshot.progress?.total
  const hasTotal = total != null && total > 0
  const progress = hasTotal
    ? processed >= total
      ? 100
      : Math.min(99, Math.round((processed / total) * 100))
    : null
  const paused = snapshot.state === 'paused'
  const averageRate = getAverageScannerRate(snapshot)
  const gameWindow = !paused && scannerWindowSummary(snapshot.diagnostics, locale)
  const pendingTotal = isEn ? 'Total not yet known' : '总量待确认'
  const currentStage = paused
    ? isEn
      ? 'Scan paused'
      : '扫描已暂停'
    : (scannerStageLabel(snapshot.diagnostics?.stage ?? '', locale) ??
      (isEn ? 'Reading Drive Discs' : '正在读取驱动盘'))

  return (
    <div
      className="scanner-web__progress"
      data-paused={paused || undefined}
      aria-label={
        isEn
          ? `Scan progress: ${progress == null ? pendingTotal : `${progress}%`}`
          : progress == null
            ? '扫描进度，总量待确认'
            : `扫描进度 ${progress}%`
      }
    >
      <div className="scanner-web__progress-heading">
        <div>
          <span>{isEn ? 'Current progress' : '当前进度'}</span>
          <strong>
            {processed}
            <small>{hasTotal ? ` / ${total}` : isEn ? ' discs processed' : ' 张已处理'}</small>
          </strong>
        </div>
        <b>{progress == null ? pendingTotal : `${progress}%`}</b>
      </div>
      <progress
        aria-label={
          isEn
            ? hasTotal
              ? `${processed} of ${total} discs processed`
              : `${processed} discs processed. Total not yet known.`
            : hasTotal
              ? `已处理 ${processed}，共 ${total}`
              : `已处理 ${processed}，总量待确认`
        }
        max={hasTotal ? total : undefined}
        value={hasTotal ? processed : undefined}
      >
        {progress == null ? pendingTotal : `${progress}%`}
      </progress>
      <div className="scanner-web__progress-meta">
        <span>
          {paused ? (
            <Pause aria-hidden="true" size={16} />
          ) : (
            <LoaderCircle aria-hidden="true" size={16} />
          )}
          {currentStage}
        </span>
        {gameWindow && <span className="scanner-web__window">{gameWindow}</span>}
        {averageRate == null ? null : (
          <span>
            <Clock3 aria-hidden="true" size={16} />
            {isEn ? `Average: ${averageRate} discs/min` : `平均 ${averageRate} 张/分钟`}
          </span>
        )}
      </div>
    </div>
  )
}
