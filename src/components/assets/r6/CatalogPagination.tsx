import type { ReactNode } from 'react'
import { useI18n } from '../../../i18n'
import { CATALOG_PAGE_SIZE } from './useCatalogPagination'

export function CatalogPagination({
  pagination,
  total,
  actions,
}: {
  pagination: { page: number; pages: number; start: number; change: (page: number) => void }
  total: number
  actions?: ReactNode
}) {
  const { t } = useI18n()
  const hasPages = pagination.pages > 1
  if (!hasPages && !actions) return null
  const endActions = (
    <div className="catalog-foot__actions">
      {actions}
      {hasPages && (
        <button
          className="quiet"
          disabled={pagination.page === pagination.pages - 1}
          onClick={() => pagination.change(pagination.page + 1)}
        >
          {t('assets.pagination.next')}
        </button>
      )}
    </div>
  )
  if (!hasPages)
    return <footer className="catalog-foot catalog-foot--actions-only">{endActions}</footer>
  return (
    <nav className="catalog-foot" aria-label={t('assets.pagination.aria')}>
      <button
        className="quiet"
        disabled={pagination.page === 0}
        onClick={() => pagination.change(pagination.page - 1)}
      >
        {t('assets.pagination.prev')}
      </button>
      <span role="status">
        {t('assets.pagination.status', {
          page: pagination.page + 1,
          pages: pagination.pages,
          start: pagination.start + 1,
          end: Math.min(total, pagination.start + CATALOG_PAGE_SIZE),
          total,
        })}
      </span>
      {endActions}
    </nav>
  )
}
