import { ExplanationPopover } from '../components/ExplanationPopover'
import { ToolBlockGuidance } from '../components/ToolBlockGuidance'
import { useI18n } from '../i18n'
import './scanner-guide.css'

export { ToolBlockGuidance }

export function ScannerGuide() {
  const { t } = useI18n()
  return (
    <ExplanationPopover
      label={t('scanner.guide.label')}
      closeLabel={t('scanner.guide.close')}
      className="scanner-guide"
      align="end"
      variant="button"
    >
      <dl>
        <div>
          <dt>{t('scanner.guide.prepareTitle')}</dt>
          <dd>{t('scanner.guide.prepareBody')}</dd>
        </div>
        <div>
          <dt>{t('scanner.guide.displayTitle')}</dt>
          <dd>{t('scanner.guide.displayBody')}</dd>
        </div>
        <div>
          <dt>{t('scanner.guide.startTitle')}</dt>
          <dd>{t('scanner.guide.startBody')}</dd>
        </div>
        <div>
          <dt>{t('scanner.guide.importTitle')}</dt>
          <dd>{t('scanner.guide.importBody')}</dd>
        </div>
        <div>
          <dt>{t('scanner.guide.cantStartTitle')}</dt>
          <dd>{t('scanner.guide.cantStartBody')}</dd>
        </div>
        <div>
          <dt>{t('scanner.guide.blockedTitle')}</dt>
          <dd>
            <ToolBlockGuidance tool="scanner" title={t('scanner.guide.blockedSub')} />
          </dd>
        </div>
      </dl>
    </ExplanationPopover>
  )
}

export function ScannerBlockGuide() {
  const { t } = useI18n()
  return (
    <ExplanationPopover
      label={t('scanner.guide.blockedTitle')}
      title={t('scanner.guide.blockTitle')}
      closeLabel={t('scanner.guide.blockClose')}
      className="scanner-guide"
      align="end"
    >
      <ToolBlockGuidance tool="scanner" as="section" />
    </ExplanationPopover>
  )
}
