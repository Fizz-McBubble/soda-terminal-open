import { useI18n } from '../../../i18n'
import type { BackupPreview } from './types'

export function AccountRestorePreview({
  preview,
  restoring,
  onChange,
}: {
  preview: BackupPreview
  restoring: boolean
  onChange: (preview: BackupPreview) => void
}) {
  const { locale, t } = useI18n()
  return (
    <>
      <p id="restore-summary">
        {preview.identity === 'same_name_different_id' ? (
          t('account.restore.sameNameNotice')
        ) : (
          <>
            {t(
              preview.identity === 'new_account'
                ? 'account.restore.newSummary'
                : preview.identity === 'same_id'
                  ? 'account.restore.existingSummary'
                  : 'account.restore.replaceSummary',
              {
                accountName: preview.accountName,
                exportedAt: new Date(preview.exportedAt).toLocaleString(locale),
              },
            )}
            {preview.archived ? t('account.restore.archivedNotice') : null}
          </>
        )}
      </p>
      {preview.identity === 'same_name_different_id' && (
        <label>
          {t('account.restore.displayNameLabel')}
          <input
            value={preview.restoreDisplayName ?? ''}
            disabled={restoring}
            onChange={(event) => onChange({ ...preview, restoreDisplayName: event.target.value })}
          />
        </label>
      )}
      <dl className="restore-facts">
        {preview.replacementNotice ? (
          <div>
            <dt>{t('account.restore.targetAccount')}</dt>
            <dd>{preview.replacementNotice}</dd>
          </div>
        ) : null}
        <div>
          <dt>{t('account.restore.file')}</dt>
          <dd>{preview.fileName}</dd>
        </div>
        <div>
          <dt>{t('account.restore.scope')}</dt>
          <dd>{preview.scope}</dd>
        </div>
      </dl>
    </>
  )
}
