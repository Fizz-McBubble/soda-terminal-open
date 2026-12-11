import { AlertTriangle, Database, ScanLine } from 'lucide-react'
import { ExplanationPopover } from '../components/ExplanationPopover'
import { useI18n } from '../i18n'
import './AssetCaptureMethodsNotice.css'

const officialTermsUrlCn =
  'https://fastcdn.mihoyo.com/static-resource-v2/2025/12/30/f91a0c8796a63ce69bb054d096371593_7574548664798296571.pdf'
const officialTermsUrlGlobal = 'https://zzz.hoyoverse.com/en-us/company/terms'

export function AssetCaptureRiskNotice() {
  const { locale, t } = useI18n()
  const termsUrl = locale === 'en' ? officialTermsUrlGlobal : officialTermsUrlCn
  return (
    <aside
      id="scanner-risk-notice"
      className="asset-capture-risk"
      aria-label={t('scanner.risk.aria')}
    >
      <AlertTriangle size={20} aria-hidden="true" />
      <p>
        <strong>{t('scanner.risk.title')}</strong>
        {t('scanner.risk.summary')}
      </p>
      <div className="asset-capture-risk__actions">
        <AssetCaptureRiskDetails />
        <a href={termsUrl} target="_blank" rel="noopener noreferrer">
          {t('scanner.risk.terms')}
        </a>
      </div>
    </aside>
  )
}

export function AssetCaptureRiskDetails({ label }: { label?: string }) {
  const { t } = useI18n()
  return (
    <ExplanationPopover
      label={label ?? t('scanner.risk.detailsLabel')}
      title={t('scanner.risk.detailsTitle')}
      className="asset-capture-risk-details"
      align="end"
      variant="button"
    >
      <ul>
        <li>{t('scanner.risk.item1')}</li>
        <li>{t('scanner.risk.item2')}</li>
        <li>{t('scanner.risk.item3')}</li>
      </ul>
    </ExplanationPopover>
  )
}

/** Only facts that help choose a method belong here; operational steps stay in its guide. */
export function AssetCaptureMethodsNotice() {
  const { t } = useI18n()
  return (
    <section
      id="scanner-capture-methods"
      className="asset-capture-methods"
      aria-label={t('scanner.methods.aria')}
      tabIndex={-1}
    >
      <div className="asset-capture-methods__grid">
        <article
          className="asset-capture-methods__card"
          aria-label={t('scanner.methods.scanCardAria')}
        >
          <h3>
            <ScanLine size={21} aria-hidden="true" />
            {t('scanner.methods.scanTitle')}
          </h3>
          <h4>{t('scanner.methods.scopeHeading')}</h4>
          <p>{t('scanner.methods.scanScope')}</p>
          <h4>{t('scanner.methods.afterHeading')}</h4>
          <p>{t('scanner.methods.scanAfter')}</p>
          <h4>{t('scanner.methods.limitsHeading')}</h4>
          <ul>
            <li>
              {t('scanner.methods.scanLimit1Prefix')}
              <strong className="asset-capture-methods__advantage">
                {t('scanner.methods.scanLimit1Cloud')}
              </strong>
              {t('scanner.methods.scanLimit1Mid')}
              <strong className="asset-capture-methods__advantage">
                {t('scanner.methods.scanLimit1NoRelogin')}
              </strong>
              {t('scanner.methods.scanLimit1Suffix')}
            </li>
            <li>{t('scanner.methods.scanLimit2')}</li>
            <li>{t('scanner.methods.scanLimit3')}</li>
          </ul>
        </article>
        <article
          className="asset-capture-methods__card"
          aria-label={t('scanner.methods.quickCardAria')}
        >
          <h3>
            <Database size={21} aria-hidden="true" />
            {t('scanner.methods.quickTitle')}
          </h3>
          <h4>{t('scanner.methods.scopeHeading')}</h4>
          <p>
            {t('scanner.methods.quickScopePrefix')}
            <strong className="asset-capture-methods__advantage">
              {t('scanner.methods.quickScopeAgents')}
            </strong>
            {t('scanner.methods.quickScopeMid')}
            <strong className="asset-capture-methods__advantage">
              {t('scanner.methods.quickScopeEquipped')}
            </strong>
            {t('scanner.methods.quickScopeSuffix')}
          </p>
          <h4>{t('scanner.methods.afterHeading')}</h4>
          <p>{t('scanner.methods.quickAfter')}</p>
          <h4>{t('scanner.methods.limitsHeading')}</h4>
          <ul>
            <li>{t('scanner.methods.quickLimit1')}</li>
            <li>
              <strong className="asset-capture-methods__advantage">
                {t('scanner.methods.quickLimit2NoMouse')}
              </strong>
              {t('scanner.methods.quickLimit2Mid')}
              <strong className="asset-capture-methods__advantage">
                {t('scanner.methods.quickLimit2NoFlip')}
              </strong>
              {t('scanner.methods.quickLimit2Suffix')}
            </li>
            <li>{t('scanner.methods.quickLimit3')}</li>
          </ul>
        </article>
      </div>
    </section>
  )
}
