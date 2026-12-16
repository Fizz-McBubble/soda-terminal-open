import { getAppLocale, type AppLocale } from '../../i18n'
import type { GoldenTop10Data } from './types'

export function formatStat(value: number, unit: '%' | '', signed = false) {
  const rounded = Math.round(value * 10) / 10
  const prefix = signed && rounded > 0 ? '+' : ''
  const locale = getAppLocale() === 'en' ? 'en-US' : 'zh-CN'
  return `${prefix}${rounded.toLocaleString(locale, { maximumFractionDigits: 1 })}${unit}`
}

type Benchmark = NonNullable<GoldenTop10Data['valueBenchmarks']>[number]

export function benchmarkOverallReason(
  benchmark: Benchmark | undefined,
  locale: AppLocale = getAppLocale(),
) {
  if (!benchmark || benchmark.status !== 'supported') return null
  if (
    benchmark.coverage.generalConclusion === 'supported' &&
    benchmark.candidateDisposition !== 'unresolved'
  )
    return null
  if (locale === 'en') {
    return benchmark.coverage.generalConclusion === 'not_declared'
      ? 'Some effects are not yet declared for comparison.'
      : 'Some effects are excluded from this comparison.'
  }
  return (
    benchmark.coverage.reasons[0] ??
    (benchmark.coverage.generalConclusion === 'not_declared'
      ? '部分效果尚未纳入比较。'
      : '部分效果未计入比较。')
  )
}

export function benchmarkModelScope(benchmark: Benchmark | undefined) {
  if (!benchmark || benchmark.status !== 'supported') return null
  const baseline =
    benchmark.baseline?.modelQualification32 ?? benchmark.baseline?.memberModelQualification32
  const candidate =
    benchmark.candidate?.modelQualification32 ?? benchmark.candidate?.memberModelQualification32
  if (
    baseline?.status !== 'formal' ||
    candidate?.status !== 'formal' ||
    baseline.scope !== candidate.scope ||
    baseline.policyId !== candidate.policyId ||
    baseline.sourceHash !== candidate.sourceHash
  )
    return null
  return baseline.scope
}

export function benchmarkScopeNote(
  benchmark: Benchmark | undefined,
  locale: AppLocale = getAppLocale(),
) {
  if (!benchmark || benchmark.status !== 'supported') return null
  if (locale === 'en') {
    if (benchmark.coverage.domain === 'prepared_anomaly_settlement')
      return 'Compares single anomaly proc damage under equal conditions.'
    if (benchmark.coverage.generalConclusion === 'limited')
      return 'Compares approximate fixed-action output.'
    return benchmarkModelScope(benchmark)
      ? 'Compares action output over the same window.'
      : 'Compares approximate representative action output.'
  }
  if (benchmark.coverage.domain === 'prepared_anomaly_settlement')
    return '比较同条件下的单次异常伤害。'
  if (benchmark.coverage.generalConclusion === 'limited') return '比较固定动作的近似输出。'
  return benchmarkModelScope(benchmark) ? '比较同一时段内的动作输出。' : '比较代表动作的近似输出。'
}

export function benchmarkConditionNote(
  benchmark: Benchmark | undefined,
  conditions: GoldenTop10Data['comparisonConditions'],
  locale: AppLocale = getAppLocale(),
) {
  if (benchmark?.status !== 'unsupported') return null
  const isEn = locale === 'en'
  const reasons = [...(benchmark.baseline?.reasons ?? []), ...(benchmark.candidate?.reasons ?? [])]
  const includes = (reason: string) => reasons.some((value) => value.includes(reason))
  if (
    includes('ye_enlightened_event_state_missing_or_inactive32') ||
    includes('ye_verdict_active_state_missing_or_inactive32')
  ) {
    return conditions?.ye?.yeShunguangEnlightenedMind32 === false ||
      conditions?.ye?.yeShunguangVerdictActive32 === false
      ? isEn
        ? 'Enlightened Mind or Verdict is set to inactive; no comparable enhanced-action result.'
        : '已声明澄明心境或帷幕未生效，当前增强动作无可比结果。'
      : isEn
        ? 'Confirm Enlightened Mind and Verdict status under Conditions on the Development page.'
        : '到养成页「适用条件」确认澄明心境与帷幕是否生效。'
  }
  if (includes('ye_verdict_target_state_unknown32'))
    return isEn
      ? 'Confirm whether the target is inside the Veil under Conditions on the Development page.'
      : '到养成页「适用条件」确认目标是否在帷幕内。'
  if (includes('ye_verdict_replacement_value_unknown32'))
    return isEn
      ? 'Confirm the Verdict vulnerability cap or value under Conditions on the Development page.'
      : '到养成页「适用条件」确认裁决易伤上限或填写数值。'
  if (includes('钢铁肉垫来源裁决仍要求显式背后命中状态'))
    return isEn
      ? 'Confirm Steel Cushion back-attack uptime under Conditions on the Development page.'
      : '到养成页「适用条件」确认钢铁肉垫是否背后命中。'
  if (includes('涅槃初翎必须提供队伍异常暴击窗口状态或有效时序'))
    return isEn
      ? 'Confirm the Fire DMG buff uptime under Conditions on the Development page.'
      : '到养成页「适用条件」确认涅槃初翎的火伤增益是否生效。'
  return null
}

export function isSelfCandidateBaseline(benchmark: Benchmark | undefined) {
  return Boolean(
    benchmark?.status === 'unsupported' &&
    benchmark.comparisonBasis?.baselineSource?.kind === 'candidate' &&
    benchmark.candidate?.state === 'supported' &&
    benchmark.baseline?.reasons?.includes('该方案是试算基线；自身不计算相对提升。'),
  )
}

/** Option 1 can be the generated reference when the account has no complete loadout.
 * Keep comparing if a real equipment or attribute change is present. */
export function isGeneratedReference(
  data: Pick<GoldenTop10Data, 'baselineKind' | 'baseline' | 'valueBenchmarks'>,
  row?: GoldenTop10Data['candidates'][number],
) {
  if (data.baselineKind !== 'candidate' || row?.rank !== 1 || row.swaps !== 0) return false
  const ids = row.discIds
  const source = data.baseline.discIds
  if (
    !ids ||
    !source ||
    new Set(ids).size !== 6 ||
    new Set(source).size !== 6 ||
    !ids.every((id) => source.includes(id))
  )
    return false
  const benchmark = data.valueBenchmarks?.[0]
  if (
    benchmark?.status === 'supported' ||
    benchmark?.comparisonBasis?.changedDimensions?.some((dim) => dim !== 'disc_loadout')
  )
    return false
  const stats = data.baseline.finalStats
  return (
    Object.keys(stats).length === Object.keys(row.finalStats).length &&
    Object.entries(stats).every(([key, value]) => row.finalStats[key] === value)
  )
}

export function displayOptionLabel(label: string, locale: AppLocale) {
  if (locale !== 'en') return label
  return label.replace(/^方案 (\d+)( · 过渡搭配)?$/u, (_, n, temporary) =>
    temporary ? 'Option ' + n + ' · Interim' : 'Option ' + n,
  )
}

export function benchmarkLabel(
  benchmark: Benchmark | undefined,
  stale: boolean,
  locale: AppLocale = getAppLocale(),
) {
  const isEn = locale === 'en'
  if (stale) return isEn ? 'Rematch needed' : '需重新搭配'
  if (isSelfCandidateBaseline(benchmark))
    return isEn ? 'Current comparison baseline' : '当前对比基线'
  if (!benchmark || benchmark.status !== 'supported')
    return isEn ? 'No comparable output' : '暂无同条件输出'
  if (benchmark.coverage.domain === 'prepared_anomaly_settlement') {
    const delta = benchmark.totalDamageDelta
    const percent = benchmark.totalDamagePercentDelta
    if (delta === null) return isEn ? 'No anomaly result' : '暂无单次异常结果'
    if (delta === 0) return isEn ? 'Anomaly dmg: even' : '单次异常比较持平'
    if (percent === null || Math.abs(percent) < 0.005)
      return isEn
        ? `Anomaly ${delta > 0 ? '+' : ''}${delta.toLocaleString('en-US', { maximumFractionDigits: 2 })}`
        : `单次异常比较 ${delta > 0 ? '+' : ''}${delta.toLocaleString('zh-CN', { maximumFractionDigits: 2 })}（无法换算百分比）`
    return isEn
      ? `Anomaly ${percent > 0 ? '+' : ''}${percent.toFixed(2)}%`
      : `单次异常比较 ${percent > 0 ? '+' : ''}${percent.toFixed(2)}%`
  }
  const overallReason = benchmarkOverallReason(benchmark)
  const outputLabel = benchmarkModelScope(benchmark)
    ? isEn
      ? 'Window output'
      : '同段输出'
    : isEn
      ? 'Est. output'
      : '近似输出'
  const singleAction =
    benchmark.comparisonBasis?.rankingMethod === 'fixed_single_action_damage_delta'
  const absoluteDelta = singleAction ? benchmark.totalDamageDelta : benchmark.planningDpsDelta
  const percentDelta = singleAction
    ? benchmark.totalDamagePercentDelta
    : benchmark.planningDpsPercentDelta
  if (absoluteDelta === null) return isEn ? 'No comparable output' : '暂无同条件输出'
  if (percentDelta === null || (absoluteDelta !== 0 && Math.abs(percentDelta) < 0.005)) {
    return absoluteDelta === 0
      ? isEn
        ? `${outputLabel} even`
        : `${outputLabel}持平`
      : isEn
        ? `${outputLabel} ${absoluteDelta > 0 ? '+' : ''}${absoluteDelta.toLocaleString('en-US', { maximumFractionDigits: 2 })}`
        : `${outputLabel} ${absoluteDelta > 0 ? '+' : ''}${absoluteDelta.toLocaleString('zh-CN', { maximumFractionDigits: 2 })}（无法换算百分比）`
  }
  const value = percentDelta
  if (benchmark.coverage.domain === 'fixed_event_direct_damage' || overallReason) {
    return value === 0
      ? isEn
        ? `${outputLabel} even`
        : `${outputLabel}持平`
      : `${outputLabel} ${value > 0 ? '+' : ''}${value.toFixed(2)}%`
  }
  if (benchmark.candidateDisposition === 'executable_alternative')
    return isEn ? `Est. output ${value.toFixed(2)}%` : `预计输出 ${value.toFixed(2)}%`
  if (benchmark.candidateDisposition === 'equivalent')
    return isEn ? 'Est. output even' : '预计输出持平'
  return isEn
    ? `Est. output ${value >= 0 ? '+' : ''}${value.toFixed(2)}%`
    : `预计输出 ${value >= 0 ? '+' : ''}${value.toFixed(2)}%`
}

export function effectiveHitLabel(value: string, locale: AppLocale = getAppLocale()) {
  if (locale === 'en')
    return /^\d+(?:\.\d+)?$/.test(value)
      ? `${value} effective substat rolls`
      : `Effective substats: ${value}`
  return /^\d+(?:\.\d+)?$/.test(value) ? `有效副属性 ${value} 次命中` : `有效副属性 ${value}`
}

/** Search provenance is independent of the displayed comparison formula. */
export function candidateSearchLabel(
  search: GoldenTop10Data['candidateSearch'],
  locale: AppLocale = getAppLocale(),
) {
  const isEn = locale === 'en'
  if (!search)
    return isEn
      ? 'Ranking method was not recorded; rematch to inspect.'
      : '本次排序方法未记录，请重新搭配查看。'
  const method = isEn
    ? search.rankingMethod === 'parameter_bound_unranked'
      ? 'Not enough comparable candidates under equal conditions to rank by damage'
      : search.rankingMethod === 'prepared_anomaly_settlement'
        ? 'Ranked by single anomaly proc under declared conditions; does not represent sustained DPS or full-rotation optimal gear'
        : search.rankingMethod === 'comparison_groups'
          ? 'Grouped comparable candidates by mechanic stat targets and covered fixed-event output; uncovered effects remain unknown'
          : search.rankingMethod === 'dynamic_objective'
            ? 'Ranked by covered stats and output target; uncovered effects remain unknown'
            : 'Ranked by guide priorities and local refinement; uncovered effects remain unknown'
    : search.rankingMethod === 'parameter_bound_unranked'
      ? '当前没有足够的同条件可比候选，未生成伤害排序'
      : search.rankingMethod === 'prepared_anomaly_settlement'
        ? '按同条件单次异常结算排序；仅覆盖已声明条件和结算，不代表持续输出、全角色循环或游戏内整体最优'
        : search.rankingMethod === 'comparison_groups'
          ? `可比候选分组取舍：${[
              ...(search.rankingScopes?.includes('panel_target') ? ['支援按机制面板目标'] : []),
              ...(search.rankingScopes?.includes('declared_event') ? ['已覆盖事件按输出'] : []),
              ...(search.rankingScopes?.includes('fixed_event_slice')
                ? ['其他功能条件与覆盖相同的候选，仅按已计入的固定事件输出排序']
                : []),
            ].join(
              '；',
            )}；异常精通可能还有未计入的收益，未覆盖效果及其换装影响仍未知；顺序不代表整体优先级或游戏内最优`
          : search.rankingMethod === 'dynamic_objective'
            ? '按已覆盖属性与输出目标排序；未覆盖效果仍未知，不代表游戏内整体最优'
            : '按来源建议与局部细化排序；未覆盖效果仍未知，输出对比不代表名次依据或游戏内最优'
  if (search.status === 'not_run')
    return search.rankingMethod === 'comparison_groups'
      ? isEn
        ? `${method}; no extra search was run.`
        : `${method}；未运行额外搜索。`
      : isEn
        ? 'Ranking has not run; current order is not a comparison conclusion.'
        : '排序尚未运行；当前顺序不能作为比较结论。'
  if (search.status === 'budget_exhausted')
    return isEn
      ? `${method}; only part of the search space was scanned, so other options may exist.`
      : `${method}；目前只搜索了部分搭配，可能还有其他方案。`
  if (search.status === 'objective_unresolved')
    return isEn
      ? `${method}; some effects were not included and remain unknown.`
      : `${method}；部分效果暂未计入比较，未计入项保持未知。`
  return isEn ? `${method}.` : `${method}。`
}
