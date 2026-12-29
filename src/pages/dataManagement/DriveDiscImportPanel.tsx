import { ShieldAlert, Upload } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { DriveDiscImportItem, DriveDiscImportPreflight } from '../../domain/discImport'
import { zodDriveDiscAdapterId } from '../../domain/zodImportAdapter'
import { useI18n } from '../../i18n'

function sourceLabel(source: string, en: boolean) {
  switch (source) {
    case zodDriveDiscAdapterId:
      return 'Zenless Optimizer (ZOD)'
    case 'soda-terminal-standard':
      return 'Soda Terminal'
    case 'zzz-scanner-compatible':
      return 'ZZZ-Scanner'
    default:
      return en ? 'Unrecognized format' : '未识别'
  }
}

// The source may include parser errors, field paths and arbitrary file contents.
function importIssue(item: DriveDiscImportItem, batch: DriveDiscImportPreflight, en: boolean) {
  if (item.status === 'skipped')
    return en ? 'Duplicate disc skipped.' : '这张盘与已有记录重复，已跳过。'
  if (batch.batchId === 'unparsed')
    return en
      ? 'Invalid JSON. Choose a complete export file.'
      : '文件不是有效 JSON，请选择完整的导出文件。'
  if (batch.sourceAdapter === 'unknown')
    return en ? 'Choose a supported Drive Disc file.' : '请检查文件格式是否受支持。'
  switch (item.issues[0]?.field?.split('.')[0]) {
    case 'set':
      return en ? 'Check the disc set.' : '请核对这张盘的套装。'
    case 'mainStat':
      return en ? 'Check the main stat for this slot.' : '请核对号位和主词条。'
    case 'subStats':
      return en
        ? 'Check the substats, values, and upgrade counts.'
        : '请核对副词条、数值和强化次数。'
    case 'level':
      return en ? 'Check the disc level and rank.' : '请核对驱动盘等级和品质。'
    default:
      return en ? 'Check the disc details in the original file.' : '请核对原文件中的驱动盘信息。'
  }
}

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
  const { t, locale } = useI18n()
  const en = locale === 'en'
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
              adapter: sourceLabel(discImportPreflight.sourceAdapter, en),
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
                      message: importIssue(item, discImportPreflight, en),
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
