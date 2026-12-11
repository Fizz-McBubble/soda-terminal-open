import { useSecondarySurfaceCopy } from './secondarySurfaceCopy'
import type { CoreWarehouse } from '../accounts/coreFlow'
import type { AccountPlanningDraft } from '../accounts/types'
import { getCandidateWEngineLabels } from '../application/publicCandidateLabels'
import { savedPlanDisplayName } from '../application/savedPlanDisplayName'
import { getAgentName } from '../i18n/localizedRosterNames'
import { playerFacingBangbooLabel } from '../application/playerFacingLabels'
import { isTeamDeploymentOrder } from '../application/publicTeamDeploymentOrder'
import { SavedEquipmentNote } from './SavedEquipmentNote'
import { PublicSavedDiscList } from './PublicSavedDiscList'

/** Historical plan facts are displayed from local storage without inventing a current score. */
export function PublicSavedTeamHistory({
  plan,
  warehouse,
  verifying = false,
}: {
  plan: AccountPlanningDraft
  warehouse: CoreWarehouse
  verifying?: boolean
}) {
  const copy = useSecondarySurfaceCopy()
  const savedOrder = plan.teamExecutionSnapshot?.deploymentOrder
  const memberIds = isTeamDeploymentOrder(savedOrder, plan.selection.agentIds)
    ? savedOrder
    : plan.selection.agentIds
  const loadouts = (plan.candidateWarehouse?.loadouts ?? []).filter((loadout) =>
    plan.selection.agentIds.includes(loadout.agentId),
  )
  const assignedIds = new Set(loadouts.flatMap((loadout) => loadout.discIds))
  const unassignedRefs = plan.warehouseRefs.filter((id) => !assignedIds.has(id))
  return (
    <section
      className="team-execution is-build"
      aria-label={verifying ? copy('已保存方案配装') : copy('历史保存方案配装')}
    >
      <header className="team-execution__header">
        {verifying ? (
          <>
            <h1>{savedPlanDisplayName(plan)}</h1>
            <p role="status">{copy('已读取保存的配装，正在核对当前面板。')}</p>
          </>
        ) : (
          <>
            <p className="team-execution__state">{copy('历史记录')}</p>
            <h2>{copy('已保存的配装')}</h2>
            <p>{copy('按当前仓库资料展示已保存的成员与驱动盘；未重新匹配。')}</p>
          </>
        )}
        {verifying && <SavedEquipmentNote note={plan.candidateWarehouse?.panelObjectiveNote} />}
        {plan.selection.bangbooId ? (
          <p>
            {copy('邦布：')}
            {playerFacingBangbooLabel(plan.selection.bangbooId)}
          </p>
        ) : null}
      </header>
      {memberIds.map((agentId) => {
        const discIds = [
          ...new Set(
            loadouts.filter((item) => item.agentId === agentId).flatMap((item) => item.discIds),
          ),
        ]
        return (
          <article className="team-execution__loadout" key={agentId}>
            <h3>{getAgentName(agentId)}</h3>
            {discIds.length ? (
              <PublicSavedDiscList
                discIds={discIds}
                warehouse={warehouse}
                label={copy('{0}的已保存驱动盘', [getAgentName(agentId)])}
              />
            ) : (
              <p className="team-execution__disc-missing">
                {copy('这份方案未记录该成员的驱动盘。')}
              </p>
            )}
          </article>
        )
      })}
      {unassignedRefs.length ? (
        <article className="team-execution__loadout">
          <h3>{copy('未记录成员归属的已保存驱动盘')}</h3>
          <PublicSavedDiscList
            discIds={unassignedRefs}
            warehouse={warehouse}
            label={copy('未记录成员归属的已保存驱动盘')}
          />
        </article>
      ) : null}
      {plan.teamEquipmentParameters ? (
        <section className="team-execution__loadout" aria-label={copy('保存的方案音擎')}>
          <h3>{copy('保存的方案音擎')}</h3>
          <ul>
            {plan.teamEquipmentParameters.wEngines.map((engine) => (
              <li key={engine.agentId}>
                {getAgentName(engine.agentId)} ·{' '}
                {getCandidateWEngineLabels([engine.engineId])[0] === '音擎资料待补齐'
                  ? copy('音擎名称未知')
                  : getCandidateWEngineLabels([engine.engineId])[0]}
                {typeof engine.refinement === 'number' ? ` · P${engine.refinement}` : ''}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {!plan.warehouseRefs.length && !loadouts.some((loadout) => loadout.discIds.length) ? (
        <p className="team-execution__disc-missing" role="status">
          {copy('这份旧方案未记录具体驱动盘；仍可查看队伍成员，重新匹配后可补齐配装。')}
        </p>
      ) : null}
    </section>
  )
}
