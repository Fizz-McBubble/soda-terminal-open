import { useI18n } from '../i18n/core'

export function SodaMark({ compact = false }: { compact?: boolean }) {
  const { t } = useI18n()
  return (
    <div className="soda-mark" aria-label="Soda Terminal">
      <div className="soda-mark__symbol" aria-hidden="true">
        <img src="/assets/soda-brand-icon.png" alt="" />
      </div>
      {!compact && (
        <div>
          <strong>Soda Terminal</strong>
          <span>{t('shell.brandSubtitle')}</span>
        </div>
      )}
    </div>
  )
}
