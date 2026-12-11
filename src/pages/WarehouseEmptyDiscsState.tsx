import { Link } from 'react-router-dom'
import { WorkbenchEmptyState } from '../components/AppEntryState'
import { useI18n } from '../i18n'

export function WarehouseEmptyDiscsState({ excludedDiscCount }: { excludedDiscCount: number }) {
  const { t } = useI18n()
  if (excludedDiscCount === 0)
    return (
      <WorkbenchEmptyState
        title={t('warehouse.empty.title')}
        description={t('warehouse.empty.description')}
        action={
          <Link className="button button--primary" to="/system/scanner">
            {t('warehouse.empty.action')}
          </Link>
        }
      />
    )
  return (
    <WorkbenchEmptyState
      title={t('warehouse.empty.noEligibleTitle')}
      description={t('warehouse.empty.noEligibleDescription', { count: excludedDiscCount })}
      action={
        <>
          <Link className="button button--primary" to="/assets/discs">
            {t('warehouse.empty.assetsAction')}
          </Link>
          <Link className="button" to="/system/scanner">
            {t('warehouse.empty.action')}
          </Link>
        </>
      }
    />
  )
}
