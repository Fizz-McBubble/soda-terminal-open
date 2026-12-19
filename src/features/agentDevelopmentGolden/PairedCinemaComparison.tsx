import data from '../../gameDataPacks/data/reviewed-sunbringer-robin-mindscapes.3.4.json'
import { publicVersionIdentity } from '../../application/publicVersionIdentity'
import { formatLocaleNumber, useI18n } from '../../i18n'
import { getAgentName } from '../../i18n/localizedRosterNames'

// The same snapshot is consumed in every rank of each starred team. Compare
// like with like: the scenario offset must be shared across both ranks.
export function PairedCinemaComparison({ agentId, level }: { agentId: string; level: number }) {
  const { locale } = useI18n()
  const en = locale === 'en'
  const sun = agentId === 'agent-sunbringer'
  if (
    !(sun ? level === 0 || level === 1 : agentId === 'agent-robin' && level === 0) ||
    data.gameVersion !== publicVersionIdentity.gameVersion ||
    data.packageVersion !== publicVersionIdentity.packageVersion ||
    data.phase !== publicVersionIdentity.phase
  )
    return null
  const partner = getAgentName(sun ? 'agent-robin' : 'agent-sunbringer')
  const tiers = sun ? 'M0–M1' : 'M0–M2'
  const format = (ratio: number) =>
    formatLocaleNumber(
      ratio,
      {
        style: 'percent',
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
        signDisplay: 'exceptZero',
      },
      locale,
    )
  // Vary one shared reaction within an adjacent-rank pair, separately from
  // the spread between different teammate investments.
  function compare(team: {
    batches: (typeof data.rows)[number]['batches']
    flareScenarios?: number[][]
  }) {
    const pairs = team.batches
      .filter((x) => (sun ? x.sun : x.robin) === level)
      .map((before) => ({
        before,
        after: team.batches.find((x) =>
          sun
            ? x.sun === level + 1 && x.robin === before.robin
            : x.robin === level + 1 && x.sun === before.sun,
        ),
      }))
    return data.defenses.map((_, i) => {
      const scenarios = team.flareScenarios?.[i] ?? []
      const gains = pairs.map(({ before, after }) => {
        if (!after || !(before.damage[i] > 0)) return []
        return [0, ...scenarios].map(
          (amount) => (after.damage[i] - before.damage[i]) / (before.damage[i] + amount),
        )
      })
      if (!gains.length || gains.some((values) => !values.length)) return null
      const values = gains.flat()
      return {
        range: [...new Set([format(Math.min(...values)), format(Math.max(...values))])].join(' – '),
        spread: Math.max(...gains.map((g) => Math.max(...g) - Math.min(...g))),
      }
    })
  }
  const rows = data.rows.map((team) => ({ ...team, cells: compare(team) }))
  const fixedTeams = data.fixedTeams
    .filter((team) => team.agent === agentId)
    .map((team) => ({ ...team, cells: compare(team) }))
    .filter((team) => team.cells.some(Boolean))
  const spread = Math.max(
    0,
    ...[...rows, ...fixedTeams].flatMap(({ cells }) => cells.map((cell) => cell?.spread ?? 0)),
  )
  const bound = formatLocaleNumber(
    Math.ceil(spread * 10000) / 100,
    { maximumFractionDigits: 2 },
    locale,
  )
  return (
    <details className="next-cinema__panel">
      <summary>
        {en
          ? `M${level} to M${level + 1} · Team damage`
          : `${level}影升${level + 1}影 · 队伍伤害变化`}
      </summary>
      <div className="next-cinema__panel-body">
        <p className="next-cinema__context">
          {en
            ? `With ${partner} at ${tiers}. Each row shows the third Agent.`
            : `搭配${partner}（${tiers}），每行列出第三位队友。`}
        </p>
        <table className="next-cinema__comparison">
          <thead>
            <tr>
              <th scope="col">{en ? 'Ally' : '队友'}</th>
              {data.defenses.map((d) => (
                <th scope="col" key={d}>
                  {d} {en ? 'DEF' : '防御'}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(({ ally, allyMindscape, cells, partial }) => (
              <tr key={ally}>
                <th scope="row">
                  {getAgentName(ally)} M{allyMindscape}
                  {partial ? ' *' : ''}
                </th>
                {cells.map((cell, i) => (
                  <td key={data.defenses[i]}>{cell?.range ?? '—'}</td>
                ))}
              </tr>
            ))}
          </tbody>
          <tbody>
            <tr>
              <th scope="rowgroup" colSpan={3}>
                {en ? 'Fixed teammates' : '固定两位队友'}
              </th>
            </tr>
            {fixedTeams.map(({ partners, axis, cells, partial }) => (
              <tr key={axis}>
                <th scope="row">
                  {partners.map((partner, index) => (
                    <div key={partner.id}>
                      {getAgentName(partner.id)} M{partner.mindscape}
                      {'potential' in partner && partner.potential ? ` P${partner.potential}` : ''}
                      {partial && index === 0 ? ' *' : ''}
                    </div>
                  ))}
                </th>
                {cells.map((cell, i) => (
                  <td key={data.defenses[i]}>{cell?.range ?? '—'}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <small>
          {en
            ? '180s of action time, 20% RES. Fixed gear and rotation. Ranges include teammate Mindscapes.'
            : '固定装备和操作，按 180 行动秒、20% 抗性测算。区间包含队友影画差异。'}
          {spread > 0 &&
            (en
              ? ` * Excluding Genesis Flare Disorder or estimating it with base or regular Burn damage shifts the gain by at most ${bound} percentage points.`
              : ` * 燎源紊乱按不计、仅计基础伤害或普通灼烧估算，影画收益最多相差 ${bound} 个百分点。`)}
        </small>
      </div>
    </details>
  )
}
