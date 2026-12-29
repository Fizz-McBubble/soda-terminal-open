import { useI18n } from '../i18n'

export type WarehouseDiscFilterResult = {
  total: number
  clear: (visibleDiscId?: string) => void
}

export function WarehouseDiscListHeader({
  count,
  filterResult,
  selectedId,
  pending = false,
}: {
  count: number
  filterResult?: WarehouseDiscFilterResult
  selectedId?: string
  pending?: boolean
}) {
  const { t } = useI18n()
  const heading = pending ? 'warehouse-pending-list__heading' : 'warehouse-action-list__header'
  return (
    <div className={`${heading}${filterResult ? ' warehouse-disc-list--filtered' : ''}`}>
      <span
        className="warehouse-action-list__result tabular-nums"
        aria-live="polite"
        aria-atomic="true"
      >
        {filterResult
          ? t('warehouse.list.filteredCount', { count, total: filterResult.total })
          : t('warehouse.list.countHeading', { count })}
      </span>
      {!pending && (
        <>
          <span className="warehouse-disc-list__label">{t('warehouse.list.colStats')}</span>
          <span className="warehouse-disc-list__label">{t('warehouse.list.colUsage')}</span>
        </>
      )}
      <span className="warehouse-disc-list__end">
        <span className="warehouse-disc-list__label">
          {pending ? t('warehouse.pending.subtitle') : t('warehouse.list.colAdvice')}
        </span>
        {filterResult && (
          <button
            className="button button--quiet"
            type="button"
            onClick={() => filterResult.clear(selectedId)}
          >
            {t('warehouse.filters.clear')}
          </button>
        )}
      </span>
    </div>
  )
}
