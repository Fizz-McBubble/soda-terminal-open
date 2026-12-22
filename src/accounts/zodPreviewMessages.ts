import type { DataCenterFileRecognition } from './dataCenter'

// Present each failed disc once, by its first blocking field. Never render a raw row.
export function zodPreviewMessages(result: DataCenterFileRecognition | null, en: boolean) {
  if (result?.kind !== 'scan_data' || !result.zodRoster) return null
  const { zodRoster: roster, scanPreflight, input } = result
  const rows =
    input && typeof input === 'object' && 'discs' in input && Array.isArray(input.discs)
      ? input.discs
      : []
  const groups = new Map<string, number>()
  const add = (key: string, count = 1) => groups.set(key, (groups.get(key) ?? 0) + count)
  let ambiguous = false
  for (const row of scanPreflight.items) {
    if (row.ambiguousMatch) ambiguous = true
    if (row.status !== 'failed') continue
    const field = row.issues[0]?.field
    if (field === 'set') {
      const key = rows[row.index]?.setKey
      const label = en ? 'Unrecognized set' : '套装未识别'
      add(
        typeof key === 'string' && /^[A-Za-z][A-Za-z0-9_]{0,39}$/.test(key)
          ? label + ' ' + key
          : label,
      )
    } else if (field === 'mainStat') add(en ? 'Main stat or slot' : '主词条或号位')
    else if (field?.startsWith('subStats')) add(en ? 'Substats or rolls' : '副词条或强化次数')
    else if (field === 'level') add(en ? 'Disc level' : '驱动盘等级')
    else add(en ? 'File format or rarity' : '文件格式或稀有度')
  }
  if (roster.issues.length)
    add(en ? 'Agent or W-Engine data' : '代理人或音擎数据', roster.issues.length)
  const errors = [...groups].slice(0, 4).map(([title, count]) => title + ' × ' + count)
  if (groups.size > 4)
    errors.push(en ? `+${groups.size - 4} more groups` : `另有 ${groups.size - 4} 类`)
  const skippedAgents = roster.unmatchedCharacters.length
  const skippedEngines = roster.unmatchedWEngines.length
  const risks: string[] = []
  if (skippedAgents || skippedEngines) {
    risks.push(
      en
        ? `Unmatched and skipped · Agents ${skippedAgents} · W-Engines ${skippedEngines}`
        : `未匹配，已跳过代理人 ${skippedAgents} 名、音擎 ${skippedEngines} 件`,
    )
  }
  if (ambiguous)
    risks.push(
      en
        ? 'Identical discs matched by count. Check who has them equipped.'
        : '相同盘面已按数量核对，请确认装备归属。',
    )
  return { errors, risks }
}
