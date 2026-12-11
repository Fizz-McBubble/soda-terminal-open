import { useRef, useState, type RefObject } from 'react'
import { assetOperationErrorMessage } from '../../../application/assetOperationPresentation'
import { useI18n } from '../../../i18n'
import type { AssetGoldenProps } from './types'
import './asset-dialog.css'

export function DiscBulkDeleteDialog({
  dialogRef,
  open,
  pending,
  onNativeClose,
  onClose,
  onDelete,
  onDeleted,
}: {
  dialogRef: RefObject<HTMLDialogElement | null>
  open: boolean
  pending: Array<{ stableId: string; revision: string }>
  onNativeClose: () => void
  onClose: () => void
  onDelete: AssetGoldenProps['onDeleteDiscs']
  onDeleted: () => void
}) {
  const { locale, t } = useI18n()
  const singularEnglish = locale === 'en' && pending.length === 1
  const [deleting, setDeleting] = useState(false)
  const deletingRef = useRef(false)
  const [error, setError] = useState<{ pending: typeof pending; message: string } | null>(null)
  const [confirmation, setConfirmation] = useState({ pending, value: '' })
  const value = confirmation.pending === pending ? confirmation.value : ''
  const confirmPhrase = t('assets.bulkDelete.confirmPhrase', { count: pending.length })
  return (
    <dialog
      className="soda-asset-dialog"
      ref={dialogRef}
      open={open || undefined}
      aria-labelledby="bulk-delete-title"
      onCancel={(event) => {
        if (deleting) event.preventDefault()
      }}
      onClose={onNativeClose}
    >
      <form>
        <header>
          <div>
            <small>{t('assets.bulkDelete.badge')}</small>
            <h2 id="bulk-delete-title">
              {singularEnglish
                ? 'Delete 1 Drive Disc?'
                : t('assets.bulkDelete.title', { count: pending.length })}
            </h2>
          </div>
          <button
            type="button"
            className="icon-button"
            aria-label={t('assets.bulkDelete.closeAria')}
            disabled={deleting}
            onClick={onClose}
          >
            ×
          </button>
        </header>
        <p>
          {singularEnglish
            ? 'This removes 1 Drive Disc and its appraisal notes from the active account and clears any loadout or plan references.'
            : t('assets.bulkDelete.body', { count: pending.length })}
        </p>
        <p>{t('assets.bulkDelete.undoHint')}</p>
        <label className="field">
          {t('assets.bulkDelete.confirmLabel')}
          <input
            aria-label={t('assets.bulkDelete.confirmLabel')}
            value={value}
            placeholder={t('assets.bulkDelete.confirmPlaceholder', { phrase: confirmPhrase })}
            onChange={(event) => setConfirmation({ pending, value: event.target.value })}
          />
        </label>
        {error?.pending === pending ? <p role="alert">{error.message}</p> : null}
        <footer>
          <button type="button" className="quiet" disabled={deleting} onClick={onClose}>
            {t('assets.bulkDelete.cancel')}
          </button>
          <button
            type="button"
            className="danger"
            disabled={deleting || value !== confirmPhrase}
            onClick={async () => {
              if (deletingRef.current) return
              deletingRef.current = true
              setDeleting(true)
              setError(null)
              try {
                const deleted = await onDelete(
                  pending.map((disc) => disc.stableId),
                  Object.fromEntries(pending.map((disc) => [disc.stableId, disc.revision])),
                )
                if (deleted) {
                  onDeleted()
                  onClose()
                } else setError({ pending, message: t('assets.bulkDelete.errorFallback') })
              } catch (cause) {
                setError({
                  pending,
                  message: assetOperationErrorMessage(cause, t('assets.bulkDelete.errorFallback')),
                })
              } finally {
                deletingRef.current = false
                setDeleting(false)
              }
            }}
          >
            {t('assets.bulkDelete.confirmButton', { count: pending.length })}
          </button>
        </footer>
      </form>
    </dialog>
  )
}
