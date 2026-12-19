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
  function range(pairs: [number, number][], scenarios: number[] = []) {
    const gains = pairs.flatMap(([before, after]) =>
      [0, ...scenarios].map((amount) => (after + amount) / (before + amount) - 1),
    )
    return [...new Set([format(Math.min(...gains)), format(Math.max(...gains))])].join(' – ')
  }
  const fixedTeams = data.fixedTeams.filter((team) => team.agent === agentId)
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
            {data.rows.map(({ ally, allyMindscape, batches, partial, flareScenarios }) => {
              const before = batches.filter((x) => (sun ? x.sun : x.robin) === level)
              const pairs = before.map(
                (x) =>
                  [
                    x,
                    batches.find((y) =>
                      sun
                        ? y.sun === level + 1 && y.robin === x.robin
                        : y.robin === level + 1 && y.sun === x.sun,
                    ),
                  ] as const,
              )
              return (
                <tr key={ally}>
                  <th scope="row">
                    {getAgentName(ally)} M{allyMindscape}
                    {partial ? ' *' : ''}
                  </th>
                  {data.defenses.map((defense, i) => {
                    const valid = pairs.flatMap<[number, number]>(([a, b]) =>
                      b && a.damage[i] > 0 ? [[a.damage[i], b.damage[i]]] : [],
                    )
                    return (
                      <td key={defense}>
                        {valid.length && valid.length === before.length
                          ? range(valid, flareScenarios?.[i])
                          : '—'}
                      </td>
                    )
                  })}
                </tr>
              )
            })}
          </tbody>
          <tbody>
            <tr>
              <th scope="rowgroup" colSpan={3}>
                {en ? 'Fixed teammates' : '固定两位队友'}
              </th>
            </tr>
            {fixedTeams.map(({ partners, axis, batches, partial, flareScenarios }) => {
              const at = (rank: number) => batches.find((x) => (sun ? x.sun : x.robin) === rank)
              const before = at(level)
              const after = at(level + 1)
              if (!before || !after) return null
              return (
                <tr key={axis}>
                  <th scope="row">
                    {partners.map((partner, index) => (
                      <div key={partner.id}>
                        {getAgentName(partner.id)} M{partner.mindscape}
                        {'potential' in partner && partner.potential
                          ? ` P${partner.potential}`
                          : ''}
                        {partial && index === 0 ? ' *' : ''}
                      </div>
                    ))}
                  </th>
                  {data.defenses.map((defense, i) => (
                    <td key={defense}>
                      {range([[before.damage[i], after.damage[i]]], flareScenarios?.[i])}
                    </td>
                  ))}
                </tr>
              )
            })}
          </tbody>
        </table>
        <small>
          {en
            ? '180s of action time, 20% RES. Gear and rotation stay fixed within each team. Ranges reflect ally Mindscapes. * Counting no Disorder on Genesis Flare, base damage only or standard Burn changes the gain by less than 0.05 percentage points.'
            : '固定各队装备和操作，按180行动秒、20%抗性测算。区间随搭档影画变化。* 燎源紊乱分别按不计、仅计基础伤害和普通灼烧估算，收益相差不到 0.05 个百分点。'}
        </small>
      </div>
    </details>
  )
}
