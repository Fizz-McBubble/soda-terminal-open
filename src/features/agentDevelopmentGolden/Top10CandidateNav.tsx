import { Fragment } from 'react'
import type { DevelopmentCandidateRankingBasis } from '../../decision/developmentCandidateRanking'
import { resolveDriveDiscSetByName } from '../../application/agentElementAtmosphere'
import { VisualEntityImage } from '../../components/VisualEntityImage'
import type { AgentDevelopmentGoldenProps, GoldenTop10Data } from './types'
import type { CandidateNavigationGroup } from './top10CandidateOrder'
import { benchmarkLabel, effectiveHitLabel } from './top10Labels'
import { comparisonImpactTone } from './comparisonImpactTone'

type CandidateRow = GoldenTop10Data['candidates'][number]

function groupHeading(basis: DevelopmentCandidateRankingBasis) {
  switch (basis.kind) {
    case 'fixed_event_output':
      return '固定动作输出从高到低'
    case 'prepared_anomaly_output':
      return '单次异常伤害从高到低'
    case 'panel_target':
      return '按面板目标排序'
    case 'functional_capacity':
      return `按${basis.unit}排序`
    default:
      return '同条件方案'
  }
}

/** Keep each set/count together while allowing breaks between set items. */
export function SetSummary({ text }: { text: string }) {
  return (
    <span className="comparison-set-summary">
      {text.split(/\s+\+\s+/u).map((item, index) => {
        const parts = /^(.*?)(\s*(\d+)件)$/u.exec(item)
        const setName = (parts?.[1] ?? item).trim()
        const pieceCount = parts?.[3]
        const resolvedSet = resolveDriveDiscSetByName(setName)
        return (
          <Fragment key={`${index}:${item}`}>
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
              <span className="comparison-set-item__name">{parts?.[1] ?? item}</span>
              {parts ? <span className="comparison-set-item__count">{parts[2]}</span> : null}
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
  const rankedGroups = candidateGroups.filter(({ ranking }) => ranking !== null).length
  const renderCandidate = (row: CandidateRow, group: CandidateNavigationGroup, index: number) => {
    if (conflictFreeOnly && row.conflict) return null
    const isSelected = selectedRow?.rank === row.rank
    const benchmark = data.valueBenchmarks?.[row.rank - 1]
    const impactTone = comparisonImpactTone(benchmark, Boolean(data.snapshot?.stale))
    const groupRank = group.ranking ? index + 1 : null
    const rankLabel = groupRank === null ? null : `组内 ${groupRank}/${group.rows.length}`
    const hasScore =
      !data.snapshot?.stale && row.fit.trim() !== '' && Number.isFinite(Number(row.fit))
    return (
      <button
        key={row.rank}
        data-candidate-id={row.rank}
        data-ranking-basis={group.ranking?.basis.kind ?? 'unranked'}
        title={rankLabel ? `${row.label} · ${rankLabel}` : row.label}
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
          <strong>{row.label}</strong>
          <small>
            <SetSummary text={row.sets} />
          </small>
          {rankLabel ? <small className="sr-only">{rankLabel}</small> : null}
        </span>
        {baselineAvailable ? (
          <span className="comparison-candidate__impact">
            <b data-impact-tone={impactTone}>
              {benchmarkLabel(benchmark, Boolean(data.snapshot?.stale))}
            </b>
            <small>{row.swaps === null ? '—' : `${row.swaps} 张替换`}</small>
          </span>
        ) : null}
        <span className="comparison-candidate__metrics">
          {/^\d+(?:\.\d+)?$/.test(row.effective) ? (
            <small className="comparison-hit-count" aria-label={effectiveHitLabel(row.effective)}>
              有效命中 {row.effective} 次
            </small>
          ) : null}
          {hasScore ? <b>配装评分 {row.fit}</b> : null}
          {row.conflict ? <small className="comparison-conflict-badge">有冲突</small> : null}
        </span>
        <em>{isSelected ? '已选' : '查看'}</em>
      </button>
    )
  }

  return (
    <nav className="comparison-candidates" aria-label="仓库方案比较" tabIndex={0}>
      <div className="comparison-candidates-heading">
        {!data.currentLoadout && !data.currentPlan ? (
          <div className="comparison-baseline">
            <span title={baselineLabel}>{baselineDisplay}</span>
            <strong>
              <SetSummary text={baselineAvailable ? data.baseline.sets : '尚无比较基线'} />
            </strong>
            {!baselineAvailable ? (
              <small>可先查看并保存生成方案。</small>
            ) : /^\d+(?:\.\d+)?$/.test(data.baseline.effective) ? (
              <small>{effectiveHitLabel(data.baseline.effective)}</small>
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
            <span title={baselineLabel}>比较基准 · {baselineDisplay}</span>
            <strong>
              <SetSummary text={data.currentLoadout.sets} />
            </strong>
            <small>无需换盘，可继续查看当前六盘。</small>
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
            <strong>已保存方案</strong>
            <span>
              <SetSummary text={data.currentPlan.sets} />
            </span>
            {/^\d+(?:\.\d+)?$/.test(data.currentPlan.effective) ? (
              <small className="comparison-hit-count">
                {effectiveHitLabel(data.currentPlan.effective)}
              </small>
            ) : null}
          </button>
        ) : null}
        <div className="comparison-filter">
          <button
            type="button"
            aria-pressed={conflictFreeOnly}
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
            仅无冲突
          </button>
        </div>
      </div>
      {rankedGroups > 1 ? (
        <p className="comparison-ranking-note">按适用条件和功能要求分组。</p>
      ) : null}
      {conflictFreeOnly &&
      !candidateGroups.some(({ rows }) => rows.some((row) => !row.conflict)) ? (
        <p className="comparison-filter-empty" role="status">
          当前候选中没有无冲突方案。
        </p>
      ) : null}
      {candidateGroups.map((group, index) => {
        if (conflictFreeOnly && group.rows.every((row) => row.conflict)) return null
        const heading = group.ranking
          ? `${rankedGroups > 1 ? `第 ${index + 1} 组 · ` : ''}${groupHeading(group.ranking.basis)}`
          : '其他搭配 · 暂无同条件排序'
        return (
          <section
            key={group.ranking?.groupId ?? 'unranked'}
            aria-label={heading}
            className="comparison-candidate-group"
          >
            <p className="comparison-ranking-note">{heading}</p>
            {group.rows.map((row, rowIndex) => renderCandidate(row, group, rowIndex))}
          </section>
        )
      })}
    </nav>
  )
}
