import { useI18n } from '../i18n'
import type { PendingAssetResult } from '../assetQuickRead/pendingResult'
import type { PendingResultRead } from './usePendingAssetResult'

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
  return state.status === 'available' ? (
    <button
      className="button button--primary"
      type="button"
      disabled={disabled}
      title={
        isEn
          ? `Saved locally on ${new Date(state.result.savedAt).toLocaleString(locale)}. Awaiting import.`
          : `保存在本机：${new Date(state.result.savedAt).toLocaleString(locale)}，尚未导入`
      }
      onClick={() => onContinue(state.result)}
    >
      {t('quickRead.actions.resume')}
    </button>
  ) : null
}
