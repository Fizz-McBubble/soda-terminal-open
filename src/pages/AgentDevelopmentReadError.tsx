import { Link } from 'react-router-dom'
import { playerErrorMessage } from '../application/playerErrorMessage'
import { useI18n } from '../i18n'
import '../components/AppEntryState.css'

export function AgentDevelopmentReadError({
  message,
  onRetry,
}: {
  message: string
  onRetry?: () => void
}) {
  const { t } = useI18n()
  return (
    <section className="panel" role="alert">
      <h1>{t('devError.title')}</h1>
      <p>{playerErrorMessage(message, t('devError.fallback'))}</p>
      <p>{onRetry ? t('devError.retryHint') : t('devError.reloadHint')}</p>
      <div className="app-recovery-actions">
        {onRetry ? (
          <button className="button button--primary" type="button" onClick={onRetry}>
            {t('devError.retryUpdate')}
          </button>
        ) : null}
        <button
          className={onRetry ? 'button' : 'button button--primary'}
          type="button"
          onClick={() => window.location.reload()}
        >
          {t('devError.reload')}
        </button>
        <Link className="button" to="/development">
          {t('devError.backToDev')}
        </Link>
      </div>
    </section>
  )
}
