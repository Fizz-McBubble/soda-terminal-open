import type { RefObject } from 'react'
import { useI18n } from '../../../i18n'
import { SelectMenu, type SelectMenuOption } from './SelectMenu'
import type { CatalogKind } from './types'

export function CatalogWorkspaceFilterBar({
  kind,
  kindLabel,
  searchRef,
  query,
  onQueryChange,
  statusFilter,
  statusOptions,
  onStatusFilterChange,
  primaryFilter,
  primaryFilterOptions,
  onPrimaryFilterChange,
  secondaryFilter,
  secondaryFilterOptions,
  onSecondaryFilterChange,
}: {
  kind: CatalogKind
  kindLabel: string
  searchRef: RefObject<HTMLInputElement | null>
  query: string
  onQueryChange: (query: string) => void
  statusFilter: string
  statusOptions: SelectMenuOption[]
  onStatusFilterChange: (status: string) => void
  primaryFilter: string
  primaryFilterOptions: SelectMenuOption[]
  onPrimaryFilterChange: (primary: string) => void
  secondaryFilter: string
  secondaryFilterOptions: SelectMenuOption[]
  onSecondaryFilterChange: (secondary: string) => void
}) {
  const { t } = useI18n()
  return (
    <div
      aria-label={t('assets.filter.aria', { kind: kindLabel })}
      className={`filterbar${kind === 'discs' ? ' filterbar--discs' : kind === 'agents' ? ' filterbar--agents' : ''}`}
      role="group"
    >
      <input
        ref={searchRef}
        aria-label={t('assets.filter.searchAria')}
        placeholder={
          kind === 'agents'
            ? t('assets.filter.searchAgentsPlaceholder')
            : t('assets.filter.searchDefaultPlaceholder')
        }
        value={query}
        onChange={(event) => onQueryChange(event.target.value)}
      />
      {kind !== 'bangboos' ? (
        <SelectMenu
          label={
            kind === 'discs' || kind === 'wengines'
              ? t('assets.filter.statusUsageLabel')
              : t('assets.filter.statusOwnedLabel')
          }
          value={statusFilter}
          options={statusOptions}
          onChange={onStatusFilterChange}
        />
      ) : null}
      <SelectMenu
        label={kind === 'discs' ? t('assets.filter.setLabel') : t('assets.filter.rarityLabel')}
        value={primaryFilter}
        options={primaryFilterOptions}
        onChange={onPrimaryFilterChange}
      />
      {kind !== 'bangboos' && (
        <SelectMenu
          label={
            kind === 'discs' ? t('assets.filter.slotLabel') : t('assets.filter.specialtyLabel')
          }
          value={secondaryFilter}
          options={secondaryFilterOptions}
          onChange={onSecondaryFilterChange}
        />
      )}
    </div>
  )
}
