import { ShieldAlert, Upload } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { DriveDiscImportPreflight } from '../../domain/discImport'
import { zodDriveDiscAdapterId } from '../../domain/zodImportAdapter'
import { useI18n } from '../../i18n'

export function DriveDiscImportPanel({
  discImportPreflight,
  discImportResult,
  importingDiscs,
  onInspectFile,
  onConfirmDiscImport,
}: {
  discImportPreflight: DriveDiscImportPreflight | null
  discImportResult: DriveDiscImportPreflight | null
  importingDiscs: boolean
  onInspectFile: (file: File | undefined) => void
  onConfirmDiscImport: () => void
}) {
  const { t } = useI18n()
  const isZodSource = discImportPreflight?.sourceAdapter === zodDriveDiscAdapterId
  return (
    <article className="panel">
      <div className="panel__header">
        <div>
          <span className="eyebrow">{t('import.discs.eyebrow')}</span>
          <h2>{t('import.discs.title')}</h2>
        </div>
      </div>
      <p>
        {t('import.discs.descPrefix')}
        <code>ZOD</code>
        {t('import.discs.descMiddle')}
        <code>scan_data.json</code>
        {t('import.discs.descSuffix')}
      </p>
      <label className="file-picker">
        <Upload size={20} />
        <span>{t('import.discs.selectButton')}</span>
        <input
          accept="application/json,.json"
          type="file"
          onChange={(event) => void onInspectFile(event.target.files?.[0])}
        />
      </label>
      {discImportPreflight && (
        <div
          className={
            discImportPreflight.summary.failed > 0
              ? 'preflight-card preflight-card--error'
              : 'preflight-card preflight-card--ready'
          }
        >
          <h3>
            {discImportResult
              ? t('import.discs.statusDone')
              : discImportPreflight.summary.ready > 0
                ? t('import.discs.statusReady')
                : t('import.discs.statusFailed')}
          </h3>
          <p>
            {t('import.discs.meta', {
              adapter: discImportPreflight.sourceAdapter,
              batchId: discImportPreflight.batchId,
            })}
          </p>
          {isZodSource ? <p className="muted-note">{t('import.discs.zodNotice')}</p> : null}
          {!discImportResult && discImportPreflight.summary.failed > 0 && (
            <p className="muted-note">{t('import.discs.failedNote')}</p>
          )}
          <dl className="count-comparison">
            <div>
              <dt>{t('import.discs.colItem')}</dt>
              <dd>{t('import.discs.colCount')}</dd>
            </div>
            <div>
              <dt>{t('import.discs.countTotal')}</dt>
              <dd>{discImportPreflight.summary.total}</dd>
            </div>
            <div>
              <dt>{t('import.discs.countReady')}</dt>
              <dd>{discImportPreflight.summary.ready}</dd>
            </div>
            <div>
              <dt>{t('import.discs.countSkipped')}</dt>
              <dd>{discImportPreflight.summary.skipped}</dd>
            </div>
            <div>
              <dt>{t('import.discs.countFailed')}</dt>
              <dd>{discImportPreflight.summary.failed}</dd>
            </div>
          </dl>
          {!isZodSource && (
            <p className="danger-note">
              <ShieldAlert size={17} />
              {t('import.discs.dedupeNote')}
            </p>
          )}
          {discImportPreflight.items.some((item) => item.issues.length > 0) && (
            <ul className="preflight-errors">
              {discImportPreflight.items
                .filter((item) => item.issues.length > 0)
                .slice(0, 4)
                .map((item) => (
                  <li key={`${item.index}-${item.status}`}>
                    {t('import.discs.issueItem', {
                      index: item.index + 1,
                      message: item.issues[0]?.message ?? '',
                    })}
                  </li>
                ))}
            </ul>
          )}
          {!discImportResult && discImportPreflight.summary.ready > 0 && (
            <button
              className="button button--primary"
              disabled={importingDiscs}
              type="button"
              onClick={onConfirmDiscImport}
            >
              {importingDiscs
                ? t('import.discs.confirmImporting')
                : t('import.discs.confirmButton')}
            </button>
          )}
          {discImportResult && (
            <Link
              className="button button--primary"
              to={`/assets/discs?importBatch=${encodeURIComponent(discImportResult.batchId)}`}
            >
              {t('import.discs.viewImported')}
            </Link>
          )}
        </div>
      )}
    </article>
  )
}
