import { useI18n } from '../i18n'
import type { PendingAssetResult } from '../assetQuickRead/pendingResult'
import type { PendingResultRead } from './usePendingAssetResult'
import { prepareAssetSnapshotExport } from '../assetQuickRead/snapshotRecovery'
import { downloadAssetQuickReadSnapshot } from './assetQuickReadSnapshotDownload'

export function AssetQuickReadPendingResult({
  state,
  disabled,
  onContinue,
  onRetry,
}: {
  state: PendingResultRead
  disabled: boolean
  onContinue: (value: PendingAssetResult) => void
  onRetry: () => void
}) {
  const { locale, t } = useI18n()
  const isEn = locale === 'en'
  if (state.status === 'loading')
    return (
      <span role="status">
        {isEn ? 'Checking for a previous Quick Read result…' : '正在核对上次读取结果。'}
      </span>
    )
  if (state.status === 'error')
    return (
      <>
        <span role="alert">
          {isEn
            ? 'Could not check the previous result. It remains saved locally. Retry before starting a read or opening another file.'
            : state.message}
        </span>
        <button
          className="button button--quiet"
          type="button"
          disabled={disabled}
          onClick={onRetry}
        >
          {isEn ? 'Retry Check' : '重试核对'}
        </button>
      </>
    )
  if (state.status === 'damaged') {
    const result = state.recoverable
    return (
      <>
        <span role="alert">
          {result
            ? isEn
              ? 'The save time is invalid. The original is kept. Export the verified data to reopen it, or start a new read.'
              : '保存时间无效，原记录已保留。可以导出核验过的内容后重新打开，也可重新读取。'
            : isEn
              ? 'The previous result could not be verified. The original is kept. Start a new read or open your exported file.'
              : '上次结果未通过核验，原记录已保留。请重新读取或选择之前导出的文件。'}
        </span>
        {result && (
          <button
            className="button button--quiet"
            type="button"
            disabled={disabled}
            onClick={() =>
              downloadAssetQuickReadSnapshot(prepareAssetSnapshotExport(result.snapshot))
            }
          >
            {isEn ? 'Export Verified Data' : '导出已核验内容'}
          </button>
        )}
      </>
    )
  }
  if (state.status !== 'available') return null
  const results = [state.result, ...(state.result.alternatives ?? [])]
  return (
    <>
      {results.map((result, index) => {
        const time = new Date(result.savedAt).toLocaleString(locale)
        return (
          <button
            key={result.snapshotSha256}
            className={index ? 'button button--quiet' : 'button button--primary'}
            type="button"
            disabled={disabled}
            title={
              isEn ? `Saved locally on ${time}. Awaiting import.` : `保存在本机：${time}，尚未导入`
            }
            onClick={() => onContinue(result)}
          >
            {index === 0
              ? t('quickRead.actions.resume')
              : isEn
                ? `Earlier read ${index} · ${time}`
                : `较早的结果 ${index} · ${time}`}
          </button>
        )
      })}
    </>
  )
}
