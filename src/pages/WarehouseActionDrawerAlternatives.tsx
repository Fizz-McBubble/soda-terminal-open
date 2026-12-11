import { useId, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import type { WarehouseActionItem } from '../application/warehouseActionProjection'
import type { DriveDisc } from '../domain/schemas'
import { DevelopmentDiscCard } from '../features/agentDevelopmentGolden/DevelopmentDiscCard'
import { useI18n } from '../i18n'
import { presentDiscFactFromChoice } from './discFactPresentation'
import { formatRecordedDiscStatValue } from './discStatPresentation'
import { displayDiscMainValue } from './publicDiscFacts'
import { readablePhysicalDiscLabel, readableSetName, statLabel } from './warehouseFactLabels'

export function WarehouseActionDrawerAlternatives({
  alternatives,
  disc,
  discs,
  comparisonDisc,
  comparisonItem,
  displayedSameKindOrdinals,
  replacementIds,
  developmentIds,
  alternativeRecommendations,
  onSelectAlternative,
}: {
  alternatives: readonly DriveDisc[]
  disc: DriveDisc
  discs: readonly DriveDisc[]
  comparisonDisc: DriveDisc
  comparisonItem: WarehouseActionItem
  displayedSameKindOrdinals: ReadonlyMap<string, number>
  replacementIds: ReadonlySet<string>
  developmentIds: ReadonlySet<string>
  alternativeRecommendations?: ReadonlyMap<string, { label: string; prioritize: boolean }>
  onSelectAlternative?: (id: string) => void
}) {
  const { locale, t } = useI18n()
  const alternativesPanelPrefix = useId()
  const [expandedAlternativeId, setExpandedAlternativeId] = useState<string | null>(null)

  return (
    <div className="warehouse-action-drawer__comparison-picker">
      <ul className="warehouse-alternatives" aria-label={t('warehouse.drawer.alternativesAria')}>
        {alternatives.map((alternative) => {
          const physicalIdentity = readablePhysicalDiscLabel(alternative, discs)
          const recommendation =
            comparisonItem.recommendationState === 'stale'
              ? undefined
              : alternativeRecommendations?.get(alternative.id)
          const sameKind =
            alternative.setId === comparisonDisc.setId &&
            alternative.slot === comparisonDisc.slot &&
            alternative.mainStat === comparisonDisc.mainStat
          const displayOrdinal = sameKind
            ? displayedSameKindOrdinals.get(alternative.id)
            : undefined
          const ordinal = displayOrdinal
            ? t('warehouse.drawer.sameKindOrdinal', { ordinal: displayOrdinal })
            : undefined
          const identity =
            sameKind && ordinal
              ? physicalIdentity.replace(/同类第\d+张|Same-kind #\d+/u, ordinal)
              : physicalIdentity
          const expanded = expandedAlternativeId === alternative.id
          const panelId = `${alternativesPanelPrefix}-${alternative.id}`
          return (
            <li key={alternative.id}>
              <div className="warehouse-alternative__item">
                <button
                  className="warehouse-alternative__summary"
                  type="button"
                  aria-current={alternative.id === disc.id ? 'true' : undefined}
                  aria-expanded={expanded}
                  aria-controls={panelId}
                  data-alternative-id={alternative.id}
                  aria-label={t('warehouse.drawer.altButtonAria', {
                    verb: expanded
                      ? t('warehouse.drawer.collapseVerb')
                      : t('warehouse.drawer.expandVerb'),
                    identity,
                    rec: recommendation
                      ? `${locale === 'en' ? ', ' : '，'}${recommendation.label}`
                      : '',
                  })}
                  onClick={() =>
                    setExpandedAlternativeId((current) =>
                      current === alternative.id ? null : alternative.id,
                    )
                  }
                >
                  <span
                    className={`warehouse-alternative__info${sameKind ? ' warehouse-alternative__info--same-kind' : ''}`}
                  >
                    <strong>
                      {sameKind && ordinal
                        ? ordinal
                        : `${readableSetName(alternative.setId)} · ${t('assets.card.slotFull', { slot: alternative.slot })}`}
                    </strong>
                    <span className="warehouse-alternative__meta">
                      {!sameKind ? `${statLabel(alternative.mainStat)} · ` : ''}+{alternative.level}
                      {!sameKind && ordinal ? ` · ${ordinal}` : ''}
                      {replacementIds.has(alternative.id)
                        ? t('warehouse.drawer.tagReplacement')
                        : developmentIds.has(alternative.id)
                          ? t('warehouse.drawer.tagUpgrade')
                          : t('warehouse.drawer.tagSameKind')}
                    </span>
                    <span className="warehouse-alternative__feature">
                      {alternative.subStats
                        .slice(0, 2)
                        .map(
                          (substat) =>
                            `${statLabel(substat.stat)} ${formatRecordedDiscStatValue(substat.stat, substat.value)}`,
                        )
                        .join(' · ')}
                    </span>
                  </span>
                  {recommendation ? (
                    <span
                      className="warehouse-alternative__status"
                      data-priority={recommendation.prioritize || undefined}
                    >
                      {recommendation.label}
                    </span>
                  ) : null}
                  <ChevronDown
                    className="warehouse-alternative__chevron"
                    size={16}
                    aria-hidden="true"
                  />
                </button>
              </div>
              {expanded ? (
                <div
                  id={panelId}
                  className="warehouse-alternative__card"
                  aria-label={t('warehouse.drawer.altCardAria', { identity })}
                >
                  <DevelopmentDiscCard
                    disc={presentDiscFactFromChoice({
                      agentId: 'warehouse-same-kind-comparison',
                      choice: null,
                      disc: alternative,
                      set: readableSetName(alternative.setId),
                      mainValue: displayDiscMainValue(alternative),
                    })}
                    changed={null}
                    consumer="warehouse.action-list"
                    conflictContext="equipment_or_plan"
                  />
                  {onSelectAlternative ? (
                    <button
                      className="button button--quiet"
                      type="button"
                      onClick={() => onSelectAlternative(alternative.id)}
                    >
                      {t('warehouse.drawer.compareThisDisc')}
                    </button>
                  ) : null}
                </div>
              ) : null}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
