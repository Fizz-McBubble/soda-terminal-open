import { boxHistoricalTeamFacts } from './boxHistoricalTeamFacts'

export type ReviewedTeamCombatEvidenceOptions = {
  preferredVersion?: '3.2.3' | '3.1.3'
}

/** Upstream groups performance by three agents. Its Bangboo field is the most
 * used Bangboo in that aggregate, not the subject of the performance measure.
 * Prioritizes current 3.2.3 7-partition records, while preserving 3.1.3 fallback. */
export function reviewedTeamCombatEvidence(
  memberIds: readonly string[],
  bangbooId: string | null,
  options?: ReviewedTeamCombatEvidenceOptions,
) {
  if (memberIds.length !== 3 || new Set(memberIds).size !== 3) return null

  const key = [...memberIds].sort().join('|')
  const { combat } = boxHistoricalTeamFacts
  const activeVersion =
    options?.preferredVersion !== '3.1.3' && Object.hasOwn(combat['3.2.3'].teams, key)
      ? '3.2.3'
      : '3.1.3'
  const { checkedAt, sources, teams } = combat[activeVersion]
  if (!Object.hasOwn(teams, key)) return null
  const records = teams[key].map(([source, bangboo, m0, m1, appearanceRank, appRatePercent]) => {
    const observed = boxHistoricalTeamFacts.bangbooCatalog[bangboo]
    return {
      context: sources[source].context,
      bangbooId: observed?.stableId ?? null,
      bangbooName: observed?.playerName ?? '未公布',
      hasM0: m0 > 0,
      hasM1: m1 > 0,
      m0Value: m0 > 0 ? m0 : null,
      m1Value: m1 > 0 ? m1 : null,
      metric: structuredClone(sources[source].metric),
      sourceUrl: sources[source].sourceUrl,
      appearanceRank,
      appRatePercent,
    }
  })
  const selected = records.filter((row) => row.bangbooId === bangbooId)
  const selectedStatus = !bangbooId
    ? ('unselected' as const)
    : selected.length
      ? ('listed_as_common' as const)
      : ('not_listed_as_common' as const)

  const summary = !records.length
    ? '已核对的实战资料中暂无这套三人组合。'
    : records.some((row) => row.hasM0)
      ? '这套三人组合有已公布的限定 S 级零影汇总表现。'
      : records.some((row) => row.hasM1)
        ? '这套三人组合有高影分组汇总表现，零影分组未公布有效数值。'
        : '资料收录了这套三人组合，尚未公布有效表现数值。'

  return {
    version: activeVersion,
    checkedAt,
    selectedBangbooId: bangbooId,
    selectedStatus,
    grain: 'exact_three_aggregate' as const,
    bangbooRole: 'most_used_in_aggregate' as const,
    summary,
    records,
    boundary:
      '表现按三人组合汇总，列出的邦布是该分组最常用的选择，不代表换用它后的收益。零影筛选仅针对限定 S 级代理人；未公布数值不等于无人使用。缺少队伍样本量和统一配装、操作条件，不能据此判定强弱。',
  }
}

export type ReviewedTeamCombatEvidence = NonNullable<ReturnType<typeof reviewedTeamCombatEvidence>>
