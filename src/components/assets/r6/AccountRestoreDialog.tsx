import type { RefObject } from 'react'
import { useI18n } from '../../../i18n'
import type { BackupPreview } from './types'
import { AccountRestorePreview } from './AccountRestorePreview'

export function AccountRestoreDialog({
  dialogRef,
  open,
  restoring,
  restorePendingRef,
  preview,
  operationError,
  restoreCancelRef,
  onClose,
  onNativeClose,
  onPreviewChange,
  onConfirmRestore,
}: {
  dialogRef: RefObject<HTMLDialogElement | null>
  open: boolean
  restoring: boolean
  restorePendingRef: RefObject<boolean>
  preview: BackupPreview | null
  operationError: string | null
  restoreCancelRef: RefObject<HTMLButtonElement | null>
  onClose: () => void
  onNativeClose: () => void
  onPreviewChange: (preview: BackupPreview | null) => void
  onConfirmRestore: () => void
}) {
  const { t } = useI18n()
  return (
    <dialog
      className="soda-asset-dialog"
      ref={dialogRef}
      open={open || undefined}
      aria-labelledby="restore-title"
      aria-describedby={preview ? 'restore-summary' : undefined}
      aria-busy={restoring || undefined}
      onCancel={(event) => {
        event.preventDefault()
        if (!restorePendingRef.current) onClose()
      }}
      onClose={onNativeClose}
    >
      <form>
        <header>
          <div>
            <small>{t('account.restore.dialogKicker')}</small>
            <h2 id="restore-title">{t('account.restore.dialogTitle')}</h2>
          </div>
          <button
            type="button"
            className="icon-button"
            aria-label={t('common.close')}
            disabled={restoring}
            onClick={onClose}
          >
            ×
          </button>
        </header>
        {preview && (
          <AccountRestorePreview
            preview={preview}
            restoring={restoring}
            onChange={onPreviewChange}
          />
        )}
        {operationError && preview ? <p role="alert">{operationError}</p> : null}
        <footer>
          <button
            ref={restoreCancelRef}
            type="button"
            className="quiet"
            disabled={restoring}
            onClick={onClose}
          >
            {t('common.cancel')}
          </button>
          <button
            type="button"
            className={
              preview?.identity === 'new_account' || preview?.identity === 'same_name_different_id'
                ? 'primary'
                : 'danger'
            }
            disabled={restoring}
            onClick={onConfirmRestore}
          >
            {restoring
              ? t('account.restore.restoring')
              : preview?.identity === 'same_name_different_id'
                ? t('account.restore.confirmIndependent')
                : t('account.restore.confirmReplace')}
          </button>
        </footer>
      </form>
    </dialog>
  )
}
