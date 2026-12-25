import { X } from 'lucide-react'
import type { RefObject } from 'react'
import { useI18n } from '../i18n/core'

export function HomeAssetDialog({
  assetDialog,
  assetCacheLabel,
  assetOperationPending,
  removeVisualAssets,
  removingImages,
  downloadVisualAssets,
  assetDownloadLabel,
  isDownloading,
  cancelDownloadVisualAssets,
}: {
  assetDialog: RefObject<HTMLDialogElement | null>
  assetCacheLabel: string
  assetOperationPending: boolean
  removeVisualAssets: () => Promise<void>
  removingImages: boolean
  downloadVisualAssets: () => Promise<void>
  assetDownloadLabel: string
  isDownloading?: boolean
  cancelDownloadVisualAssets?: () => void
}) {
  const { t } = useI18n()
  return (
    <dialog
      id="home-asset-dialog"
      ref={assetDialog}
      className="home-asset-dialog"
      aria-labelledby="home-asset-dialog-title"
      aria-describedby="home-asset-dialog-note"
      aria-busy={assetOperationPending || undefined}
      onCancel={(event) => {
        if (assetOperationPending) event.preventDefault()
      }}
    >
      <header>
        <h2 id="home-asset-dialog-title">{t('home.assets.dialogTitle')}</h2>
        <button
          type="button"
          className="button button--quiet home-asset-dialog__close"
          aria-label={t('home.assets.dialogCloseAria')}
          disabled={assetOperationPending}
          onClick={() => assetDialog.current?.close()}
        >
          <X size={18} aria-hidden="true" />
        </button>
      </header>
      <p role="status">{assetCacheLabel}</p>
      <p id="home-asset-dialog-note">{t('home.assets.dialogNote')}</p>
      <footer>
        {isDownloading && cancelDownloadVisualAssets ? (
          <button
            className="button button--quiet"
            type="button"
            onClick={cancelDownloadVisualAssets}
          >
            {t('home.assets.dialogCancelDownload')}
          </button>
        ) : null}
        <button
          className="button button--quiet"
          type="button"
          disabled={assetOperationPending}
          onClick={() => void removeVisualAssets()}
        >
          {removingImages ? t('home.assets.dialogRemoving') : t('home.assets.dialogRemove')}
        </button>
        <button
          className="home-primary-action"
          type="button"
          disabled={assetOperationPending}
          onClick={() => void downloadVisualAssets()}
        >
          {assetDownloadLabel}
        </button>
      </footer>
    </dialog>
  )
}
