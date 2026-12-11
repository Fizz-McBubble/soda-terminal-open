import type { useAssetCenterData } from './useAssetCenterData'
import { useI18n } from '../i18n'

export function AssetCenterReadFeedback({
  reads,
}: {
  reads: ReturnType<typeof useAssetCenterData>
}) {
  const { locale } = useI18n()
  const isEn = locale === 'en'
  const failures = [
    ...(reads.assets.failed ? [isEn ? 'account assets' : '账户资产'] : []),
    ...(reads.accounts.failed ? [isEn ? 'the account list' : '账户列表'] : []),
    ...(reads.identity.failed ? [isEn ? 'the active account identity' : '当前账户身份'] : []),
  ]
  if (failures.length)
    return (
      <section className="asset-center-loading" role="alert">
        <p>
          {isEn
            ? 'Could not load ' + new Intl.ListFormat(locale).format(failures) + '. '
            : failures.join('和') + '读取失败。'}
          {reads.assets.data
            ? isEn
              ? 'The previous data is still visible. '
              : '页面保留上次读取的资料，'
            : ''}
          {isEn ? 'Retry loading before continuing.' : '请重试读取后继续操作。'}
        </p>
        <button
          className="button button--primary"
          type="button"
          onClick={() => {
            if (reads.assets.failed) reads.assets.retry()
            if (reads.accounts.failed) reads.accounts.retry()
            if (reads.identity.failed) reads.identity.retry()
          }}
        >
          {isEn ? 'Retry loading' : '重试读取'}
        </button>
      </section>
    )
  if (reads.assets.pending || reads.accounts.pending)
    return (
      <section
        className="asset-center-loading"
        data-route-content-loading={reads.assets.data ? undefined : true}
        role="status"
        aria-live="polite"
      >
        {isEn ? 'Loading the current account…' : '正在读取当前账户资料…'}
      </section>
    )
  return null
}
