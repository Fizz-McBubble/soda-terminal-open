import { useSecondarySurfaceCopy } from './secondarySurfaceCopy'
import { getCandidateWEngineLabels } from '../application/publicCandidateLabels'
import { playerFacingBangbooLabel } from '../application/playerFacingLabels'
import { getAgentName } from '../i18n/localizedRosterNames'
import { PublicSavedDiscList } from './PublicSavedDiscList'
import {
  playerFacingExecutionBlocker,
  presentTeamExecutionPortfolio,
} from './teamExecutionPortfolioPresentation'
import type { SavedPortfolioPlanTeamsProps } from './SavedPortfolioPlanTeamsProps'

/**
 * Public body: the frozen portfolio and its saved 18-disc facts, read straight from local storage.
 * No score, rating or solver default is invented, and nothing is re-matched here.
 */
export function SavedPortfolioPlanTeams({ plan, warehouse }: SavedPortfolioPlanTeamsProps) {
  const copy = useSecondarySurfaceCopy()
  const snapshot = plan.teamPortfolioSnapshot
  if (!snapshot) return null
  const savedView = presentTeamExecutionPortfolio(snapshot)
  return (
    <>
      <header className="optimizer-portfolio__heading">
        <div>
          <h2>{copy('保存时的方案结论')}</h2>
          <p>
            {copy('历史状态：保存时')}
            {savedView.statusLabel}（{savedView.headline}）
            {savedView.equipmentLine ? ` · ${savedView.equipmentLine}` : ''}
          </p>
        </div>
      </header>
      <p className="panel optimizer-portfolio__why" role="status">
        {copy('下方展示保存的驱动盘及当前仓库记录。')}
      </p>
      <div className="optimizer-portfolio__teams">
        {snapshot.executions.map((execution, index) => {
          const assignedIds = new Set(
            execution.members.flatMap((member) => member.suggested.discIds),
          )
          const unattributedIds = execution.physicalDiscIds.filter((id) => !assignedIds.has(id))
          const savedIds = [...new Set(execution.physicalDiscIds)]
          const presentCount = savedIds.filter((id) =>
            warehouse.discs.some((disc) => disc.id === id),
          ).length
          const missingCount = savedIds.length - presentCount
          const blockerLines = [
            ...new Set(execution.blockers.map((value) => playerFacingExecutionBlocker(value))),
          ]
          return (
            <article className="panel" key={`${execution.memberIds.join('+')}:${index}`}>
              <p className="eyebrow">
                {['', copy('第'), ' '].join('')}
                {index + 1} {[' ', copy('队 · 保存时'), ' '].join('')}
                {savedIds.length} {copy('张不同驱动盘')}
              </p>
              <p>
                {execution.memberIds.map(getAgentName).join(' · ')} ·{' '}
                {execution.bangbooId
                  ? playerFacingBangbooLabel(execution.bangbooId)
                  : copy('邦布未记录')}
              </p>
              <p role="status">
                {copy('当前仓库核对：')}
                {presentCount}/{savedIds.length} {copy('张可找到')}
                {missingCount ? copy(' · 缺少 {0} 张', [missingCount]) : copy(' · 未发现缺盘')}
              </p>
              {execution.members.map((member) => {
                const discIds = [...new Set(member.suggested.discIds)]
                const engineLabel = member.suggested.wEngine
                  ? getCandidateWEngineLabels([member.suggested.wEngine.engineId])[0]
                  : null
                return (
                  <section className="team-execution__loadout" key={member.agentId}>
                    <h3>{getAgentName(member.agentId)}</h3>
                    {member.suggested.wEngine && engineLabel ? (
                      <p>
                        {copy('方案音擎：')}
                        {engineLabel === '音擎资料待补齐' ? copy('音擎名称未知') : engineLabel}
                        {typeof member.suggested.wEngine.refinement === 'number'
                          ? ` · P${member.suggested.wEngine.refinement}`
                          : ''}
                      </p>
                    ) : (
                      <p>{copy('未记录音擎')}</p>
                    )}
                    {discIds.length ? (
                      <PublicSavedDiscList
                        discIds={discIds}
                        warehouse={warehouse}
                        label={copy('{0}的已保存驱动盘', [getAgentName(member.agentId)])}
                      />
                    ) : (
                      <p className="team-execution__disc-missing">{copy('未记录驱动盘')}</p>
                    )}
                  </section>
                )
              })}
              {unattributedIds.length ? (
                <section className="team-execution__loadout">
                  <h3>{copy('未记录成员归属的已保存驱动盘')}</h3>
                  <PublicSavedDiscList
                    discIds={unattributedIds}
                    warehouse={warehouse}
                    label={copy('未记录成员归属的已保存驱动盘')}
                  />
                </section>
              ) : null}
              {blockerLines.length ? (
                <details className="team-execution__loadout">
                  <summary>
                    {['', copy('保存时的'), ' '].join('')}
                    {blockerLines.length} {[' ', copy('项待补条件'), ''].join('')}
                  </summary>
                  <ul>
                    {blockerLines.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                </details>
              ) : null}
            </article>
          )
        })}
      </div>
    </>
  )
}
