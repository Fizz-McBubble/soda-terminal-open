import { Fragment } from 'react'
import type { DevelopmentCandidateRankingBasis } from '../../decision/developmentCandidateRanking'
import { resolveDriveDiscSetByName } from '../../application/agentElementAtmosphere'
import { VisualEntityImage } from '../../components/VisualEntityImage'
import { useEntityLocalization, useI18n } from '../../i18n'
import type { AgentDevelopmentGoldenProps, GoldenTop10Data } from './types'
import type { CandidateNavigationGroup } from './top10CandidateOrder'
import {
  benchmarkLabel,
  displayOptionLabel,
  isGeneratedReference,
  effectiveHitLabel,
} from './top10Labels'
import { comparisonImpactTone } from './comparisonImpactTone'

type CandidateRow = GoldenTop10Data['candidates'][number]

function useGroupHeading() {
  const { t } = useI18n()
  return (basis: DevelopmentCandidateRankingBasis) => {
    switch (basis.kind) {
      case 'fixed_event_output':
        return t('compare.nav.group.fixedEvent')
      case 'prepared_anomaly_output':
        return t('compare.nav.group.anomaly')
      case 'panel_target':
        return t('compare.nav.group.panelTarget')
      case 'functional_capacity':
        return t('compare.nav.group.capacity', { unit: basis.unit })
      default:
        return t('compare.nav.group.sameCondition')
    }
  }
}

/** Keep each set/count together while allowing breaks between set items. */
export function SetSummary({ text }: { text: string }) {
  const { locale } = useI18n()
  const { driveDiscSetName } = useEntityLocalization()
  return (
    <span className="comparison-set-summary">
      {text.split(/\s+\+\s+/u).map((item, index) => {
        const parts = /^(.*?)(\s*(\d+)件)$/u.exec(item)
        const fullName = (parts?.[1] ?? item).trim()
        const prefix = /^(?:\d+(?:\+\d+)+|散搭)[：:]\s*/u.exec(fullName)?.[0] ?? ''
        const setName = fullName.slice(prefix.length)
        const pieceCount = parts?.[3]
        const resolvedSet = resolveDriveDiscSetByName(setName)
        const countLabel = parts ? (locale === 'en' ? ` ${parts[3]}-Pc` : parts[2]) : null
        const displayName = resolvedSet ? driveDiscSetName(resolvedSet.entityId, setName) : setName
        return (
          <Fragment key={`${index}:${item}`}>
            {locale === 'zh-CN' && prefix}
            {index > 0 ? <span className="comparison-set-delimiter"> + </span> : null}
            <span className="comparison-set-item" data-piece-count={pieceCount}>
              {resolvedSet ? (
                <span className="comparison-set-item__icon" aria-hidden="true">
                  <VisualEntityImage
                    entityType="drive_disc_set"
                    entityId={resolvedSet.entityId}
                    name={resolvedSet.name}
                    slotId="drive-disc-set.icon"
                    consumer="agent-development.workbench"
                    compactFallback
                  />
                </span>
              ) : null}
              <span className="comparison-set-item__name">{displayName}</span>
              {countLabel ? <span className="comparison-set-item__count">{countLabel}</span> : null}
            </span>
          </Fragment>
        )
      })}
    </span>
  )
}

export interface Top10CandidateNavProps {
  data: GoldenTop10Data
  conflictFreeOnly: boolean
  setConflictFreeOnly: (value: boolean) => void
  selected: number
  selectedRow?: CandidateRow
  candidateGroups: CandidateNavigationGroup[]
  baselineAvailable: boolean
  baselineLabel: string
  baselineDisplay: string
  onSelectCandidatePlan?: AgentDevelopmentGoldenProps['onSelectCandidatePlan']
  setSelected: (rank: number) => void
}

export function Top10CandidateNav({
  data,
  conflictFreeOnly,
  setConflictFreeOnly,
  selected,
  selectedRow,
  candidateGroups,
  baselineAvailable,
  baselineLabel,
  baselineDisplay,
  onSelectCandidatePlan,
  setSelected,
}: Top10CandidateNavProps) {
  const { locale, t } = useI18n()
  const groupHeading = useGroupHeading()
  const rankedGroups = candidateGroups.filter(({ ranking }) => ranking !== null).length
  const renderCandidate = (
    row: CandidateRow,
    group: CandidateNavigationGroup,
    index: number,
    sharedNote: string | null,
  ) => {
    if (conflictFreeOnly && row.conflict) return null
    const isSelected = selectedRow?.rank === row.rank
    const displayLabel = displayOptionLabel(row.label, locale)
    const reference = baselineAvailable && isGeneratedReference(data, row)
    const benchmark = data.valueBenchmarks?.[row.rank - 1]
    const impactTone = comparisonImpactTone(benchmark, Boolean(data.snapshot?.stale))
    const groupRank = group.ranking ? index + 1 : null
    const rankLabel =
      groupRank === null
        ? null
        : t('compare.nav.rankInGroup', { rank: groupRank, total: group.rows.length })
    const hasScore =
      !data.snapshot?.stale && row.fit.trim() !== '' && Number.isFinite(Number(row.fit))
    return (
      <button
        key={row.rank}
        data-candidate-id={row.rank}
        data-ranking-basis={group.ranking?.basis.kind ?? 'unranked'}
        title={rankLabel ? `${displayLabel} · ${rankLabel}` : displayLabel}
        className={`comparison-candidate${isSelected ? ' is-selected' : ''}`}
        type="button"
        aria-pressed={isSelected}
        onClick={() => {
          setSelected(row.rank)
          onSelectCandidatePlan?.(row.rank)
        }}
      >
        <span className="comparison-candidate__rank" aria-hidden="true">
          {groupRank ?? '—'}
        </span>
        <span className="comparison-candidate__identity">
          <strong>{displayLabel}</strong>
          <small>
            <SetSummary text={row.sets} />
          </small>
          {rankLabel ? <small className="sr-only">{rankLabel}</small> : null}
        </span>
        {reference && !data.snapshot?.stale ? (
          <span className="comparison-candidate__impact">
            <b>{locale === 'en' ? 'Baseline' : '比较基准'}</b>
          </span>
        ) : baselineAvailable ? (
          <span className="comparison-candidate__impact">
            {!sharedNote ? (
              <b data-impact-tone={impactTone}>
                {benchmarkLabel(benchmark, Boolean(data.snapshot?.stale), locale)}
              </b>
            ) : null}
            <small>
              {row.swaps === null
                ? '—'
                : row.swaps === 1
                  ? t('compare.swapReplaceSingle')
                  : t('compare.swapsReplaceCount', { count: row.swaps })}
            </small>
          </span>
        ) : null}
        <span className="comparison-candidate__metrics">
          {/^\d+(?:\.\d+)?$/.test(row.effective) ? (
            <small
              className="comparison-hit-count"
              aria-label={effectiveHitLabel(row.effective, locale)}
            >
              {t('compare.nav.effectiveHits', { value: row.effective })}
            </small>
          ) : null}
          {hasScore ? <b>{t('compare.nav.fitScore', { score: row.fit })}</b> : null}
          {row.conflict ? (
            <small
              className="comparison-conflict-badge"
              title={locale === 'en' ? t('compare.nav.conflictBadgeDetail') : row.conflict}
            >
              {t('compare.nav.conflictBadge')}
            </small>
          ) : null}
        </span>
        <em>{isSelected ? t('compare.nav.selected') : t('compare.nav.view')}</em>
      </button>
    )
  }

  return (
    <nav className="comparison-candidates" aria-label={t('compare.nav.aria')} tabIndex={0}>
      <div className="comparison-candidates-heading">
        {!data.currentLoadout && !data.currentPlan ? (
          <div className="comparison-baseline">
            <span title={baselineLabel}>{baselineDisplay}</span>
            <strong>
              <SetSummary
                text={baselineAvailable ? data.baseline.sets : t('compare.baseline.none')}
              />
            </strong>
            {!baselineAvailable ? (
              <small>{t('compare.nav.noBaselineHint')}</small>
            ) : /^\d+(?:\.\d+)?$/.test(data.baseline.effective) ? (
              <small>{effectiveHitLabel(data.baseline.effective, locale)}</small>
            ) : null}
          </div>
        ) : null}
        {data.currentLoadout ? (
          <button
            type="button"
            className="comparison-baseline comparison-current-plan"
            aria-pressed={selected === 0}
            onClick={() => {
              setSelected(0)
              onSelectCandidatePlan?.(0)
            }}
          >
            <span title={baselineLabel}>
              {t('compare.nav.baselinePrefix', { baseline: baselineDisplay })}
            </span>
            <strong>
              <SetSummary text={data.currentLoadout.sets} />
            </strong>
            <small>{t('compare.nav.keepCurrentHint')}</small>
          </button>
        ) : null}
        {data.currentPlan ? (
          <button
            type="button"
            className="comparison-baseline comparison-current-plan"
            aria-pressed={selected === data.currentPlan.rank}
            onClick={() => {
              setSelected(data.currentPlan!.rank)
              onSelectCandidatePlan?.(data.currentPlan!.rank)
            }}
          >
            <strong>{t('compare.savedPlan')}</strong>
            <span>
              <SetSummary text={data.currentPlan.sets} />
            </span>
            {/^\d+(?:\.\d+)?$/.test(data.currentPlan.effective) ? (
              <small className="comparison-hit-count">
                {effectiveHitLabel(data.currentPlan.effective, locale)}
              </small>
            ) : null}
          </button>
        ) : null}
        <div className="comparison-filter">
          <button
            type="button"
            aria-pressed={conflictFreeOnly}
            title={t('compare.nav.conflictFilterDescription')}
            aria-description={t('compare.nav.conflictFilterDescription')}
            onClick={() => {
              const next = !conflictFreeOnly
              setConflictFreeOnly(next)
              if (next && selectedRow?.conflict) {
                const first = candidateGroups
                  .flatMap((group) => group.rows)
                  .find((row) => !row.conflict)
                if (first) {
                  setSelected(first.rank)
                  onSelectCandidatePlan?.(first.rank)
                }
              }
            }}
          >
            {t('compare.nav.conflictFreeOnly')}
          </button>
        </div>
      </div>
      {rankedGroups > 1 ? (
        <p className="comparison-ranking-note">{t('compare.nav.groupedNote')}</p>
      ) : null}
      {conflictFreeOnly &&
      !candidateGroups.some(({ rows }) => rows.some((row) => !row.conflict)) ? (
        <p className="comparison-filter-empty" role="status">
          {t('compare.nav.noConflictFree')}
        </p>
      ) : null}
      {candidateGroups.map((group, index) => {
        const visible = group.rows.filter((row) => !conflictFreeOnly || !row.conflict)
        if (!visible.length) return null
        const stale = Boolean(data.snapshot?.stale)
        const compared = stale ? visible : visible.filter((row) => !isGeneratedReference(data, row))
        const sharedNote =
          baselineAvailable &&
          compared.length > 1 &&
          (stale ||
            compared.every((row) => data.valueBenchmarks?.[row.rank - 1]?.status !== 'supported'))
            ? benchmarkLabel(undefined, stale, locale)
            : null
        const heading = group.ranking
          ? `${rankedGroups > 1 ? t('compare.nav.groupPrefix', { index: index + 1 }) : ''}${groupHeading(group.ranking.basis)}`
          : t('compare.nav.unrankedHeading')
        return (
          <section
            key={group.ranking?.groupId ?? 'unranked'}
            aria-label={heading}
            className="comparison-candidate-group"
          >
            <p className="comparison-ranking-note">
              {heading}
              {sharedNote && (group.ranking || stale) ? ' · ' + sharedNote : ''}
            </p>
            {group.rows.map((row, rowIndex) => renderCandidate(row, group, rowIndex, sharedNote))}
          </section>
        )
      })}
    </nav>
  )
}
