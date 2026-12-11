import { ExplanationPopover } from '../components/ExplanationPopover'
import { ToolBlockGuidance } from '../components/ToolBlockGuidance'
import { useI18n } from '../i18n'
import './scanner-guide.css'

export { ToolBlockGuidance }

export function AssetQuickReadGuide() {
  const { t } = useI18n()
  return (
    <ExplanationPopover
      label={t('quickRead.guide.label')}
      closeLabel={t('quickRead.guide.close')}
      className="scanner-guide asset-quick-read__guide-entry"
      align="end"
      variant="button"
    >
      <dl>
        <div>
          <dt>{t('quickRead.guide.firstTitle')}</dt>
          <dd>{t('quickRead.guide.firstBody')}</dd>
        </div>
        <div>
          <dt>{t('quickRead.guide.orderTitle')}</dt>
          <dd>{t('quickRead.guide.orderBody')}</dd>
        </div>
        <div>
          <dt>{t('quickRead.guide.importTitle')}</dt>
          <dd>{t('quickRead.guide.importBody')}</dd>
        </div>
        <div>
          <dt>{t('quickRead.guide.waitTitle')}</dt>
          <dd>{t('quickRead.guide.waitBody')}</dd>
        </div>
        <div>
          <dt>{t('scanner.guide.blockedTitle')}</dt>
          <dd>
            <ToolBlockGuidance tool="asset_quick_read" />
          </dd>
        </div>
      </dl>
    </ExplanationPopover>
  )
}

export function AssetQuickReadBlockGuide() {
  const { t } = useI18n()
  return (
    <ExplanationPopover
      label={t('scanner.guide.blockedTitle')}
      title={t('quickRead.guide.blockTitle')}
      closeLabel={t('scanner.guide.blockClose')}
      className="scanner-guide asset-quick-read__guide-entry"
      align="end"
    >
      <ToolBlockGuidance tool="asset_quick_read" as="section" />
    </ExplanationPopover>
  )
}

export function AssetQuickReadDirectoryGuide() {
  const { locale, t } = useI18n()
  const launcherName = locale === 'en' ? 'HoYoPlay' : 'miHoYo Launcher'
  return (
    <ExplanationPopover
      label={t('quickRead.directory.label')}
      title={t('quickRead.directory.title')}
      closeLabel={t('quickRead.directory.close')}
      className="scanner-guide asset-quick-read__directory-guide"
      align="end"
    >
      <ol>
        <li>{t('quickRead.directory.step1')}</li>
        <li>{t('quickRead.directory.step2')}</li>
        <li>{t('quickRead.directory.step3')}</li>
        <li>{t('quickRead.directory.step4')}</li>
      </ol>
      <p>
        {t('quickRead.directory.pathPrefix')}{' '}
        <code>{launcherName} → games → ZenlessZoneZero Game</code>
        {t('quickRead.directory.pathSuffix')}
      </p>
      <p>
        {t('quickRead.directory.rootPrefix')} <code>ZenlessZoneZero.exe</code>{' '}
        {t('quickRead.directory.rootAnd')} <code>ZenlessZoneZero_Data</code>
        {locale === 'en' ? '' : ' '}
        {t('quickRead.directory.rootSuffix')}
      </p>
    </ExplanationPopover>
  )
}
