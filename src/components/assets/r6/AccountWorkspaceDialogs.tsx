import type { RefObject } from 'react'
import { useI18n } from '../../../i18n'

export function AccountRenameDialog({
  dialogRef,
  open,
  pendingRef,
  value,
  renaming,
  error,
  onClose,
  onChangeValue,
  onSave,
}: {
  dialogRef: RefObject<HTMLDialogElement | null>
  open: boolean
  pendingRef: RefObject<boolean>
  value: string
  renaming: boolean
  error: string | null
  onClose: () => void
  onChangeValue: (val: string) => void
  onSave: () => void
}) {
  const { t } = useI18n()
  return (
    <dialog
      className="soda-asset-dialog account-rename-dialog"
      ref={dialogRef}
      open={open || undefined}
      aria-labelledby="rename-account-title"
      aria-describedby="rename-account-guidance"
      onCancel={(event) => {
        if (pendingRef.current) event.preventDefault()
        else onClose()
      }}
      onClose={onClose}
    >
      <form
        onSubmit={(event) => {
          event.preventDefault()
          onSave()
        }}
      >
        <header>
          <h2 id="rename-account-title">{t('account.rename.title')}</h2>
          <button
            type="button"
            className="icon-button"
            aria-label={t('common.close')}
            disabled={renaming}
            onClick={onClose}
          >
            ×
          </button>
        </header>
        <p id="rename-account-guidance">{t('account.rename.guidance')}</p>
        <label htmlFor="rename-account-name">{t('account.rename.nameLabel')}</label>
        <input
          id="rename-account-name"
          autoFocus
          maxLength={40}
          value={value}
          disabled={renaming}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? 'rename-account-error' : undefined}
          onChange={(event) => onChangeValue(event.target.value)}
        />
        {error ? (
          <p id="rename-account-error" role="alert">
            {error}
          </p>
        ) : null}
        <footer>
          <button type="button" className="quiet" disabled={renaming} onClick={onClose}>
            {t('common.cancel')}
          </button>
          <button type="submit" className="primary" disabled={renaming}>
            {renaming ? t('account.rename.saving') : t('common.save')}
          </button>
        </footer>
      </form>
    </dialog>
  )
}

export function AccountDeleteDialog({
  dialogRef,
  open,
  deleting,
  error,
  deleteTarget,
  onClose,
  onConfirmDelete,
}: {
  dialogRef: RefObject<HTMLDialogElement | null>
  open: boolean
  deleting: boolean
  error: string | null
  deleteTarget: { id: string; displayName: string } | null
  onClose: () => void
  onConfirmDelete: () => void
}) {
  const { t } = useI18n()
  return (
    <dialog
      className="soda-asset-dialog"
      ref={dialogRef}
      open={open || undefined}
      aria-labelledby="delete-account-title"
      aria-describedby="delete-account-consequence delete-account-recovery"
      onCancel={(event) => {
        if (deleting) event.preventDefault()
      }}
      onClose={onClose}
    >
      <form>
        <header>
          <div>
            <small>{t('account.delete.kicker')}</small>
            <h2 id="delete-account-title">
              {t('account.delete.title', { name: deleteTarget?.displayName ?? '' })}
            </h2>
          </div>
          <button
            type="button"
            className="icon-button"
            aria-label={t('common.close')}
            disabled={deleting}
            onClick={onClose}
          >
            ×
          </button>
        </header>
        <p id="delete-account-consequence">{t('account.delete.consequence')}</p>
        <p id="delete-account-recovery">{t('account.delete.recovery')}</p>
        {error ? (
          <p className="account-dialog-error" role="alert">
            {error}
          </p>
        ) : null}
        <footer>
          <button autoFocus type="button" className="quiet" disabled={deleting} onClick={onClose}>
            {t('common.cancel')}
          </button>
          <button
            type="button"
            className="danger"
            disabled={deleting || !deleteTarget}
            onClick={onConfirmDelete}
          >
            {deleting ? t('account.delete.deleting') : t('account.delete.confirm')}
          </button>
        </footer>
      </form>
    </dialog>
  )
}
