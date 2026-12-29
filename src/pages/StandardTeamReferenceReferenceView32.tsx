import { useSecondarySurfaceCopy } from './secondarySurfaceCopy'
import type { TargetTeamStandardReferenceResult32 } from '../application/targetTeamStandardReference32'
import { formatDevelopmentEntityText, getAgentName } from '../i18n/localizedRosterNames'
import { publicAssetStatLabel } from '../application/publicAssetStatLabels'
import { displayDriveDiscSet, formatDiscStatValue } from './discFactPresentation'

export function StandardReferenceCultivation32({
  result,
}: {
  result: TargetTeamStandardReferenceResult32
}) {
  const copy = useSecondarySurfaceCopy()
  if (!result.referenceCultivation?.length)
    return result.status === 'unsupported' ? null : (
      <p>{copy('这份记录没有保存养成设置。请重新生成队伍参考，查看完整配置。')}</p>
    )
  return (
    <section aria-label={copy('参考队伍的养成设置')}>
      <h3>{copy('养成设置')}</h3>
      <ul>
        {result.referenceCultivation.map((member) => (
          <li key={member.agentId}>
            {getAgentName(member.agentId)} · {member.level}
            {['', copy('级 ·'), ' '].join('')}
            {member.mindscape}
            {copy('影')}
            {member.potential === null
              ? copy(' · 潜能不适用')
              : copy(' · 潜能{0}', [member.potential])}
            {' · '}
            {copy('技能')}
            {member.effectiveSkillLevel}
            {copy('（基础')}
            {member.baseSkillLevel}
            {copy('） · 核心')}
            {member.coreLevel}
            {' · '}
            {copy('副词条')}
            {member.substatRollBudget}
            {copy('次')}
          </li>
        ))}
      </ul>
    </section>
  )
}

export function StandardReferenceRecipe32({
  result,
  edited = false,
}: {
  result: TargetTeamStandardReferenceResult32
  edited?: boolean
}) {
  const copy = useSecondarySurfaceCopy()
  if (result.status !== 'selected') return null
  return (
    <section aria-label={copy('已生成的标准参考')}>
      <h3>{edited ? copy('上次生成的参考（条件尚未更新）') : copy('三人标准参考')}</h3>
      <p>{copy('在当前候选范围内按已列动作比较。以下为参考盘，不占用账户库存。')}</p>
      {result.searchDiagnostics ? (
        <p>
          {copy('已求值')}
          {result.searchDiagnostics.evaluations}
          {copy('套完整配装，其中')}
          {result.searchDiagnostics.unknownEvaluations}
          {copy('套未满足比较条件，')}
          {result.searchDiagnostics.differentCoverageEvaluations}
          {copy('套覆盖范围不一致。')}
          {result.searchDiagnostics.allDiscreteCombinationsVisited
            ? copy('已遍历所列套装与音擎组合，词条分配仍为有限搜索。')
            : copy('所列套装与音擎组合尚未全部遍历。')}
        </p>
      ) : null}
      {result.equipment.map((member) => (
        <details key={member.agentId}>
          <summary>
            {getAgentName(member.agentId)} · {formatDevelopmentEntityText(member.engineId)}{' '}
            {member.refinement}
            {['', copy('叠 ·'), ' '].join('')}
            {member.discCount}
            {copy('张参考盘')}
          </summary>
          {member.discs ? (
            <ol>
              {member.discs.map((disc) => (
                <li key={disc.slot}>
                  {copy('{0}号位 · ', [disc.slot])}
                  {displayDriveDiscSet(disc.setId)} +{disc.level} ·{' '}
                  {publicAssetStatLabel(disc.mainStat)}
                  <br />
                  {disc.subStats
                    .map(
                      (stat) =>
                        `${publicAssetStatLabel(stat.stat)} ${formatDiscStatValue(stat.stat, stat.value)}`,
                    )
                    .join('、')}
                </li>
              ))}
            </ol>
          ) : (
            <p>{copy('这份记录没有保存驱动盘详情，原来的参考方案仍保留。')}</p>
          )}
        </details>
      ))}
    </section>
  )
}
