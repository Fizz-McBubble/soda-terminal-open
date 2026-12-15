import { cleanupOrder, cleanupGroupLabel, type WarehouseReviewItem } from './warehouseCleanupReview'
import { matchesWarehouseDiscFilters } from './warehouseDiscFilters'
import { useMemo } from 'react'
import type { WarehouseActionProjection } from '../application/warehouseActionContract'
import { PlayerSelect } from '../components/PlayerSelect'
import { X } from 'lucide-react'
import { getPublicStatLabel, publicStatOrder } from '../application/publicCandidateLabels'
import type { DriveDisc } from '../domain/schemas'
import { useEntityLocalization, useI18n } from '../i18n'
import { readableAgentName, readableSetName, setNames } from './warehouseFactLabels'
import { actionKinds, type FilterState } from './warehouseDiscPresentation'
import { sortCompatibleAgentsForPicker } from './teamPickerPresentation'

export function WarehouseActionSummary({
  filters,
  updateFilters,
  stale,
  projection,
}: {
  filters: FilterState
  updateFilters: (updater: (current: FilterState) => FilterState) => void
  stale: boolean
  projection: WarehouseActionProjection | null
}) {
  const { t } = useI18n()
  const actionLabel = (action: (typeof actionKinds)[number]) =>
    ({
      keep: t('warehouse.action.keep'),
      enhance: t('warehouse.action.enhance'),
      cleanup: t('warehouse.action.cleanup'),
    })[action]
  const actionDesc = (action: (typeof actionKinds)[number]) =>
    ({
      keep: t('warehouse.action.desc.keep'),
      enhance: t('warehouse.action.desc.enhance'),
      cleanup: t('warehouse.action.desc.cleanup'),
    })[action]
  return (
    <div
      className="warehouse-action-summary"
      role="group"
      aria-label={t('warehouse.action.summaryAria')}
    >
      {actionKinds.map((action) => (
        <button
          key={action}
          type="button"
          className={`warehouse-action-summary__item warehouse-action-summary__item--${action}${filters.action === action ? ' is-active' : ''}`}
          aria-pressed={filters.action === action}
          disabled={!projection}
          aria-description={actionDesc(action)}
          title={actionDesc(action)}
          onClick={() =>
            updateFilters((current) => {
              const nextAction = current.action === action ? 'all' : action
              return {
                ...current,
                action: nextAction,
                cleanupGroup: undefined,
                referenced: nextAction === 'cleanup' ? 'all' : current.referenced,
                sort:
                  nextAction === 'cleanup'
                    ? 'cleanup'
                    : current.sort === 'cleanup' ||
                        (current.sort === 'development' && nextAction !== 'enhance')
                      ? 'game'
                      : current.sort,
              }
            })
          }
        >
          <span>
            {stale
              ? t('warehouse.action.stalePrefix', { label: actionLabel(action) })
              : actionLabel(action)}
          </span>
          <strong>{projection ? projection.counts[action] : t('warehouse.action.pending')}</strong>
        </button>
      ))}
    </div>
  )
}

export function WarehouseDiscControls({
  filters,
  updateFilters,
  discs,
  compatibleAgentIds,
  ownedAgentIds,
  projection,
}: {
  filters: FilterState
  updateFilters: (updater: (current: FilterState) => FilterState) => void
  discs: readonly DriveDisc[]
  compatibleAgentIds: string[]
  ownedAgentIds: Set<string>
  projection: WarehouseActionProjection | null
}) {
  const totals = useMemo(() => {
    const counts = { all: 0, first: 0, growth: 0, invested: 0, flex: 0, last: 0, similar: 0 }
    if (filters.action !== 'cleanup' || !projection) return counts
    const scope = { ...filters, cleanupGroup: undefined }
    for (const item of projection.actions as readonly WarehouseReviewItem[]) {
      if (item.cleanupGroup && matchesWarehouseDiscFilters(item, scope)) {
        counts[item.cleanupGroup]++
        counts.all++
      }
    }
    return counts
  }, [projection, filters])
  const availableMainStats = new Set(
    discs
      .filter((disc) => !filters.slot || String(disc.slot) === filters.slot)
      .map((disc) => disc.mainStat),
  )
  const { locale, t } = useI18n()
  const { displayStatLabel } = useEntityLocalization()
  return (
    <section className="warehouse-action-controls" aria-label={t('warehouse.filters.sectionAria')}>
      <form
        className="warehouse-analysis-filters"
        aria-label={t('warehouse.filters.formAria')}
        onSubmit={(event) => event.preventDefault()}
      >
        <label>
          {t('warehouse.filters.set')}
          <PlayerSelect
            aria-label={t('warehouse.filters.set')}
            value={filters.setId}
            onChange={(value) => updateFilters((current) => ({ ...current, setId: value }))}
          >
            <option value="">{t('warehouse.filters.allSets')}</option>
            {[...new Set([...setNames.keys(), ...discs.map((disc) => disc.setId)])].map((id) => (
              <option key={id} value={id}>
                {readableSetName(id)}
              </option>
            ))}
          </PlayerSelect>
        </label>
        <label>
          {t('warehouse.filters.slot')}
          <PlayerSelect
            aria-label={t('warehouse.filters.slot')}
            value={filters.slot}
            onChange={(value) =>
              updateFilters((current) => ({
                ...current,
                slot: value,
                mainStat: discs.some(
                  (disc) =>
                    (!value || String(disc.slot) === value) && disc.mainStat === current.mainStat,
                )
                  ? current.mainStat
                  : '',
              }))
            }
          >
            <option value="">{t('warehouse.filters.allSlots')}</option>
            {[1, 2, 3, 4, 5, 6].map((slot) => (
              <option key={slot} value={slot}>
                {t('warehouse.filters.slotOption', { slot })}
              </option>
            ))}
          </PlayerSelect>
        </label>
        <label>
          {t('warehouse.filters.mainStat')}
          <PlayerSelect
            aria-label={t('warehouse.filters.mainStat')}
            value={filters.mainStat}
            onChange={(value) => updateFilters((current) => ({ ...current, mainStat: value }))}
          >
            <option value="">{t('warehouse.filters.allMainStats')}</option>
            {publicStatOrder
              .filter((id) => availableMainStats.has(id as DriveDisc['mainStat']))
              .map((id) => (
                <option key={id} value={id}>
                  {locale === 'en'
                    ? displayStatLabel(getPublicStatLabel(id) ?? id, { statKey: id })
                    : getPublicStatLabel(id)}
                </option>
              ))}
          </PlayerSelect>
        </label>
        <label>
          {t('warehouse.filters.level')}
          <PlayerSelect
            aria-label={t('warehouse.filters.level')}
            value={filters.level}
            onChange={(value) => updateFilters((current) => ({ ...current, level: value }))}
          >
            <option value="">{t('warehouse.filters.allLevels')}</option>
            {Array.from({ length: 16 }, (_, level) => level).map((level) => (
              <option key={level} value={level}>
                +{level}
              </option>
            ))}
          </PlayerSelect>
        </label>
        <label>
          {t('warehouse.filters.sort')}
          <PlayerSelect
            aria-label={t('warehouse.filters.sortAria')}
            value={filters.sort}
            onChange={(value) =>
              updateFilters((current) => ({ ...current, sort: value as FilterState['sort'] }))
            }
          >
            {filters.action === 'cleanup' && (
              <option value="cleanup">{t('warehouse.review.priority')}</option>
            )}
            <option value="game">{t('warehouse.filters.sortGame')}</option>
            <option value="catalog">{t('warehouse.filters.sortCatalog')}</option>
            <option value="level">{t('warehouse.filters.sortLevel')}</option>
            {filters.action === 'enhance' ? (
              <option value="development">{t('warehouse.filters.sortDevelopment')}</option>
            ) : null}
          </PlayerSelect>
        </label>
        <label>
          {t('warehouse.filters.fit')}
          <PlayerSelect
            aria-label={t('warehouse.filters.fit')}
            disabled={!projection}
            value={filters.fit}
            onChange={(value) => updateFilters((current) => ({ ...current, fit: value }))}
          >
            <option value="">{t('warehouse.filters.allAgents')}</option>
            {sortCompatibleAgentsForPicker(compatibleAgentIds, ownedAgentIds).map((agentId) => (
              <option key={agentId} value={agentId}>
                {readableAgentName(agentId)}
                {ownedAgentIds.has(agentId)
                  ? t('warehouse.filters.agentOwnedSuffix')
                  : t('warehouse.filters.agentUnownedSuffix')}
              </option>
            ))}
          </PlayerSelect>
        </label>
        {filters.action === 'cleanup' ? (
          <label>
            {t('warehouse.review.group')}
            <PlayerSelect
              aria-label={t('warehouse.review.group')}
              value={filters.cleanupGroup ?? ''}
              onChange={(value) =>
                updateFilters((current) => ({
                  ...current,
                  cleanupGroup: (value || undefined) as FilterState['cleanupGroup'],
                }))
              }
            >
              <option value="">
                {t('warehouse.review.all')} · {totals.all}
              </option>
              {cleanupOrder.map((group) => (
                <option key={group} value={group}>
                  {t(cleanupGroupLabel[group])} · {totals[group]}
                </option>
              ))}
            </PlayerSelect>
          </label>
        ) : (
          <label>
            {t('warehouse.filters.referenced')}
            <PlayerSelect
              aria-label={t('warehouse.filters.referenced')}
              disabled={!projection}
              value={filters.referenced}
              onChange={(value) =>
                updateFilters((current) => ({
                  ...current,
                  referenced: value as FilterState['referenced'],
                }))
              }
            >
              <option value="all">{t('warehouse.filters.referencedAll')}</option>
              <option value="yes">{t('warehouse.filters.referencedYes')}</option>
              <option value="no">{t('warehouse.filters.referencedNo')}</option>
            </PlayerSelect>
          </label>
        )}
      </form>
      {filters.level !== '' || filters.referenced !== 'all' ? (
        <div
          className="warehouse-active-filters"
          role="group"
          aria-label={t('warehouse.filters.activeGroupAria')}
        >
          <span>{t('warehouse.filters.activeLabel')}</span>
          {filters.level !== '' ? (
            <button
              className="button button--quiet"
              type="button"
              aria-label={t('warehouse.filters.clearLevelAria', { level: filters.level })}
              onClick={() => updateFilters((current) => ({ ...current, level: '' }))}
            >
              {t('warehouse.filters.levelChip', { level: filters.level })}
              <X size={13} aria-hidden="true" />
            </button>
          ) : null}
          {filters.referenced !== 'all' ? (
            <button
              className="button button--quiet"
              type="button"
              aria-label={t('warehouse.filters.clearReferencedAria')}
              onClick={() => updateFilters((current) => ({ ...current, referenced: 'all' }))}
            >
              {filters.referenced === 'yes'
                ? t('warehouse.filters.referencedYes')
                : t('warehouse.filters.referencedNo')}
              <X size={13} aria-hidden="true" />
            </button>
          ) : null}
        </div>
      ) : null}
    </section>
  )
}
