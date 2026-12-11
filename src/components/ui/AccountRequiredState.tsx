import { Link } from 'react-router-dom'
import { useI18n } from '../../i18n'
import { WorkbenchEmptyState } from '../AppEntryState'

export function AccountRequiredState({ title }: { title?: string }) {
  const { t } = useI18n()
  return (
    <WorkbenchEmptyState
      title={title ?? t('accountRequired.title')}
      description={t('accountRequired.description')}
      action={
        <Link className="button button--primary" to="/system/scanner">
          {t('accountRequired.action')}
        </Link>
      }
    />
  )
}
