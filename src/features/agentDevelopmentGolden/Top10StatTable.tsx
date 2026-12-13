import { useId, useMemo, useRef } from 'react'
import {
  formatCharacterPanelValue,
  isCharacterPanelDetailRelevant,
} from '../../application/characterPanelFields'
import { useChangedValueHighlight } from '../../motion/useChangedValueHighlight'
import { resolveDisplayStatLabel, useI18n } from '../../i18n'
import type { GoldenTop10Data, LoadoutRow } from './types'
import { benchmarkLabel, displayOptionLabel, formatStat } from './top10Labels'
import { comparisonImpactTone } from './comparisonImpactTone'
import { staticPanelTargetDisplay } from '../../gameDataPacks/targetPanelSemantics'

type Top10StatTableProps = {
  data: GoldenTop10Data
  selectedRow?: LoadoutRow
  baselineAvailable: boolean
  baselineLabel: string
}

export function Top10StatTable(props: Top10StatTableProps) {
  // Expansion belongs to this account/agent view, independently of the compared loadouts.
  const scope = props.data.panelScopeKey ?? props.data.agentName
  return <ComparisonStatTable key={scope} {...props} />
}

function ComparisonStatTable({
  data,
  selectedRow,
  baselineAvailable,
  baselineLabel,
}: Top10StatTableProps) {
  const { locale, t } = useI18n()
  const tableId = useId()
  const tableScopeRef = useRef<HTMLDivElement>(null)
  const known = (value: number | undefined): value is number =>
    value !== undefined && Number.isFinite(value)
  const visibleStats = data.allStats.filter(
    (stat) =>
      data.statPresentation !== 'static_panel' ||
      isCharacterPanelDetailRelevant(
        stat,
        selectedRow?.finalStats[stat.key],
        baselineAvailable ? data.baseline.finalStats[stat.key] : undefined,
      ),
  )
  const statValues = useMemo(
    () =>
      Object.fromEntries(
        visibleStats.map((stat) => [stat.key, selectedRow?.finalStats[stat.key] ?? 'none']),
      ),
    [visibleStats, selectedRow?.finalStats],
  )
  useChangedValueHighlight({
    scope: tableScopeRef,
    values: statValues,
    enabled: Boolean(selectedRow),
  })
  const valueText = (stat: GoldenTop10Data['allStats'][number], value: number | undefined) => {
    if (!known(value)) return '—'
    if (data.statPresentation !== 'static_panel') return formatStat(value, stat.unit)
    return formatCharacterPanelValue(stat, value)
  }
  const title =
    data.statPresentation === 'static_panel'
      ? t('compare.stats.staticTitle')
      : t('compare.stats.substatTitle')
  const deltaText = (stat: GoldenTop10Data['allStats'][number], delta: number | undefined) => {
    if (delta === undefined) return '—'
    if (data.statPresentation !== 'static_panel') return formatStat(delta, stat.unit, true)
    const text = formatCharacterPanelValue(stat, delta, { isDelta: true })
    return `${Number.parseFloat(text) > 0 ? '+' : ''}${text}`
  }
  const renderTable = (
    stats: GoldenTop10Data['allStats'],
    details = false,
    label: string = title,
  ) => (
    <div
      ref={details ? undefined : tableScopeRef}
      id={details ? undefined : tableId}
      className={`comparison-stat-table${baselineAvailable ? '' : ' is-candidate-only'}`}
      role="table"
      aria-label={label}
    >
      {(details ? [0] : [0, 1]).map((column) => (
        <div role="rowgroup" key={column}>
          <div role="row" className="comparison-stat-table__head">
            <span role="columnheader">{t('compare.stats.colStat')}</span>
            {baselineAvailable ? (
              <>
                <span role="columnheader">{baselineLabel}</span>
                <span role="columnheader">{t('compare.stats.colDelta')}</span>
              </>
            ) : null}
            <span role="columnheader">
              {selectedRow
                ? displayOptionLabel(selectedRow.label, locale)
                : t('compare.stats.colPlan')}
            </span>
          </div>
          {stats
            .filter((_, index) => details || index % 2 === column)
            .map((stat) => {
              const current = data.baseline.finalStats[stat.key]
              const candidate = selectedRow?.finalStats[stat.key]
              const delta =
                baselineAvailable && known(candidate) && known(current)
                  ? data.statPresentation === 'static_panel'
                    ? Number.parseFloat(formatCharacterPanelValue(stat, candidate)) -
                      Number.parseFloat(formatCharacterPanelValue(stat, current))
                    : candidate - current
                  : undefined
              const target = staticPanelTargetDisplay(stat.target)?.trim()
              const statLabel =
                locale === 'en' ? resolveDisplayStatLabel(stat.label, { locale }) : stat.label
              return (
                <div
                  role="row"
                  key={stat.key}
                  data-motion-value-key={stat.key}
                  className={[
                    stat.highlight ? 'is-priority' : '',
                    delta !== undefined && delta !== 0 ? 'is-changed' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                >
                  <strong role="cell" aria-label={statLabel}>
                    {statLabel}
                    {data.statPresentation !== 'disc_contribution' && target ? (
                      <small className="comparison-priority-label">
                        {t('compare.stats.targetPrefix', { target })}
                      </small>
                    ) : null}
                  </strong>
                  {baselineAvailable ? (
                    <>
                      <span role="cell">{valueText(stat, current)}</span>
                      <b
                        role="cell"
                        className="comparison-stat-delta"
                        data-delta-sign={
                          delta === undefined || delta === 0
                            ? 'zero'
                            : delta > 0
                              ? 'positive'
                              : 'negative'
                        }
                      >
                        {deltaText(stat, delta)}
                      </b>
                    </>
                  ) : null}
                  <span role="cell">{valueText(stat, candidate)}</span>
                </div>
              )
            })}
        </div>
      ))}
    </div>
  )
  return (
    <section
      className="comparison-stats"
      aria-label={data.statPresentation === 'static_panel' ? title : undefined}
      aria-labelledby={
        data.statPresentation === 'static_panel' ? undefined : 'comparison-stats-title'
      }
    >
      {data.statPresentation !== 'static_panel' ? (
        <header>
          <div>
            <h2 id="comparison-stats-title">{title}</h2>
            <p>{t('compare.stats.substatDesc')}</p>
          </div>
        </header>
      ) : null}
      {data.statPresentation === 'static_panel' ? (
        <header className="comparison-stats__attributes-header">
          <h2>{title}</h2>
        </header>
      ) : null}
      {renderTable(visibleStats)}
    </section>
  )
}

export function Top10ComparisonMetrics({
  baselineDisplay,
  selectedRow,
  benchmark,
  stale,
  reanalyzing,
}: {
  baselineDisplay: string | null
  selectedRow: LoadoutRow | undefined
  benchmark: NonNullable<GoldenTop10Data['valueBenchmarks']>[number] | undefined
  stale: boolean
  reanalyzing: boolean
}) {
  const { locale, t } = useI18n()
  const scope = useRef<HTMLDListElement>(null)
  const rank = selectedRow?.rank ?? 0
  const swaps = selectedRow?.swaps
  const label = benchmarkLabel(benchmark, stale, locale)
  const values = useMemo(
    () => ({ benchmark: `${rank}:${label}`, swaps: `${rank}:${swaps ?? 'none'}` }),
    [rank, label, swaps],
  )
  useChangedValueHighlight({ scope, values, enabled: baselineDisplay !== null && !reanalyzing })
  return (
    <dl ref={scope}>
      {baselineDisplay !== null ? (
        <>
          <div data-motion-value-key="benchmark">
            <dt>{t('compare.vsBaseline', { baseline: baselineDisplay })}</dt>
            <dd data-impact-tone={comparisonImpactTone(benchmark, stale)}>{label}</dd>
          </div>
          <div data-motion-value-key="swaps">
            <dt>{t('compare.swaps')}</dt>
            <dd>
              {swaps === null
                ? '—'
                : swaps === 1
                  ? t('compare.swapSingle')
                  : t('compare.swapsCount', { count: swaps ?? 0 })}
            </dd>
          </div>
        </>
      ) : null}
      {selectedRow?.conflict ? (
        <div>
          <dt>{t('compare.conflictLabel')}</dt>
          <dd>{selectedRow.conflict}</dd>
        </div>
      ) : null}
    </dl>
  )
}
