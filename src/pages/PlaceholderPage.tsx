import { ArrowLeft, MapPinOff, ScanLine } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useI18n } from '../i18n'

export function PlaceholderPage() {
  const { t } = useI18n()
  return (
    <section className="f5v-not-found">
      <span className="f5v-not-found__icon" aria-hidden="true">
        <MapPinOff size={28} />
      </span>
      <h1>{t('ui.notFound.title')}</h1>
      <p>{t('ui.notFound.desc')}</p>
      <div className="f5v-not-found__actions">
        <Link className="button button--primary" to="/">
          <ArrowLeft size={17} /> {t('ui.notFound.backHome')}
        </Link>
        <Link className="button button--ghost" to="/system/scanner">
          <ScanLine size={17} /> {t('ui.notFound.openScanner')}
        </Link>
      </div>
    </section>
  )
}
