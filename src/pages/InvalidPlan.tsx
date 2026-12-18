import { Link } from 'react-router-dom'
import { useI18n } from '../i18n'

export function InvalidPlan({ back, label }: { back: string; label: string }) {
  const { locale, t } = useI18n()
  const savedPlan = label === '方案' || label === 'plan'
  const displayLabel =
    locale === 'en' ? (label === '队伍' ? 'Team' : label === '代理人' ? 'Agent' : label) : label
  return (
    <section className="panel result-empty" role="alert">
      <h1>{savedPlan ? t('ui.invalidPlan.savedTitle') : t('ui.invalidPlan.targetTitle')}</h1>
      <p>
        {savedPlan
          ? t('ui.invalidPlan.savedDesc')
          : t('ui.invalidPlan.targetDesc', { label: displayLabel })}
      </p>
      <Link className="button button--primary primary-action" to={back}>
        {savedPlan
          ? t('ui.invalidPlan.backSaved')
          : t('ui.invalidPlan.backTarget', { label: displayLabel })}
      </Link>
    </section>
  )
}
