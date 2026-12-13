import {ShareButton} from '../components/share/ShareButton'
import { useSecondarySurfaceCopy } from './secondarySurfaceCopy'
import type { AccountPlanningDraft } from '../accounts/types'
import type { CoreWarehouse } from '../accounts/coreFlow'
import { getAgentName } from '../i18n/localizedRosterNames'
import { currentWEngineDirectory } from '../assault/planningCatalog'
import { playerFacingBangbooLabel } from '../application/playerFacingLabels'
import { VisualEntityImage } from '../components/VisualEntityImage'
import { displayDriveDiscSet, presentDiscFactFromChoice } from './discFactPresentation'
import { savedPlanHistoricalDiscRefs } from './savedTeamHistoricalDiscRefs'
import { TeamExecutionDiscCard } from './teamExecutionWorkspaceParts'
import {
  displayDiscMainValue,
  type TeamExecutionDiscPresentation,
} from './teamExecutionPresentation'

function historicalDiscCard(disc: CoreWarehouse['discs'][number]): TeamExecutionDiscPresentation {
  return {
    ...presentDiscFactFromChoice({
      agentId: 'agent-history',
      choice: null,
      disc,
      set: displayDriveDiscSet(disc.setId),
      mainValue: displayDiscMainValue(disc),
    }),
    effective: '保存记录',
    state: 'recorded',
  }
}

function HistoricalDiscList({
  discIds,
  warehouse,
  label,
}: {
  discIds: readonly string[]
  warehouse: CoreWarehouse
  label: string
}) {
  const copy = useSecondarySurfaceCopy()
  const discsById = new Map(warehouse.discs.map((disc) => [disc.id, disc]))
  const present = discIds.flatMap((discId) => {
    const disc = discsById.get(discId)
    return disc ? [historicalDiscCard(disc)] : []
  })
  const missingCount = discIds.length - present.length
  return (
    <>
      {present.length ? (
        <ol className="team-execution__disc-slots" aria-label={label}>
          {present.map((disc) => (
            <TeamExecutionDiscCard disc={disc} key={disc.id} />
          ))}
        </ol>
      ) : null}
      {missingCount ? (
        <p className="team-execution__disc-missing" role="status">
          {['', copy('有'), ' '].join('')}
          {missingCount} {copy('张已保存的驱动盘当前不在仓库。')}
        </p>
      ) : null}
    </>
  )
}

/**
 * Read-only fallback for legacy saved team rows that predate an execution snapshot. It deliberately
 * renders only persisted member-to-disc links and current warehouse facts: it does not reconstruct
 * equipment parameters, actions, scores, or a current Authority result.
 */
export function SavedTeamHistory({
  plan,
  warehouse,
}: {
  plan: AccountPlanningDraft
  warehouse: CoreWarehouse
}) {
  const copy = useSecondarySurfaceCopy()
  const allRefs = savedPlanHistoricalDiscRefs(plan)
  const loadouts = plan.candidateWarehouse?.loadouts ?? []
  const selectedLoadouts = loadouts.filter((loadout) =>
    plan.selection.agentIds.includes(loadout.agentId),
  )
  const assignedIds = new Set(selectedLoadouts.flatMap((loadout) => loadout.discIds))
  const unassignedRefs = allRefs.filter((discId) => !assignedIds.has(discId))
  return (
    <section className="team-execution is-build" aria-label={copy('历史保存方案配装')}>
      <header className="team-execution__header">
        <p className="team-execution__state">{copy('历史记录')}</p>
        <h2>{copy('已保存的配装')}</h2>
        <p>{copy('按当前仓库资料展示已保存的成员与驱动盘；未重新匹配。')}</p>
        {plan.selection.bangbooId ? (
          <p>
            <VisualEntityImage
              className="team-execution__bangboo-visual"
              consumer="box.team-workspace"
              entityId={plan.selection.bangbooId}
              entityType="bangboo"
              name={playerFacingBangbooLabel(plan.selection.bangbooId)}
              slotId="bangboo.team-icon"
            />
            {copy('邦布：')}
            {playerFacingBangbooLabel(plan.selection.bangbooId)}
          </p>
        ) : null}
              {plan.selection.agentIds.length===3 && <ShareButton source={{
          kind:'squad',
          history:true,
          bangbooId:plan.teamEquipmentParameters?.bangbooId??plan.selection.bangbooId,
          bangbooLabel:plan.selection.bangbooId?playerFacingBangbooLabel(plan.selection.bangbooId):undefined,
          stars:plan.teamEquipmentParameters?.bangbooStars,
          members:()=>plan.selection.agentIds.map((agentId)=>{
            const chosen=plan.teamEquipmentParameters?.wEngines.find((w)=>w.agentId===agentId)
            const refs=new Set(selectedLoadouts.filter((m)=>m.agentId===agentId).flatMap((m)=>m.discIds))
            return {
              agentId,
              agentName:getAgentName(agentId),
              engineId:chosen?.engineId,
              engineName:currentWEngineDirectory.find((e)=>e.id===chosen?.engineId)?.name,
              refinement:chosen?.refinement,
              discs:warehouse.discs.filter((d)=>refs.has(d.id)).map(historicalDiscCard)
            }
          })
        }}/>}
</header>
      {plan.selection.agentIds.map((agentId) => {
        const discIds = [
          ...new Set(
            selectedLoadouts
              .filter((loadout) => loadout.agentId === agentId)
              .flatMap((loadout) => loadout.discIds),
          ),
        ]
        return (
          <article className="team-execution__loadout" key={agentId}>
            <h3>{getAgentName(agentId)}</h3>
            {discIds.length ? (
              <HistoricalDiscList
                discIds={discIds}
                label={copy('{0}的已保存驱动盘', [getAgentName(agentId)])}
                warehouse={warehouse}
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
          <HistoricalDiscList
            discIds={unassignedRefs}
            label={copy('未记录成员归属的已保存驱动盘')}
            warehouse={warehouse}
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
                {currentWEngineDirectory.find((item) => item.id === engine.engineId)?.name ??
                  copy('音擎名称未知')}{' '}
                {typeof engine.refinement === 'number' ? ` · P${engine.refinement}` : ''}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {!allRefs.length ? (
        <p className="team-execution__disc-missing" role="status">
          {copy('这份旧方案未记录具体驱动盘；仍可查看队伍成员，重新匹配后可补齐配装。')}
        </p>
      ) : null}
    </section>
  )
}
