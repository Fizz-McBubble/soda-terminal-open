import { useSecondarySurfaceCopy } from './secondarySurfaceCopy'
import type { CoreWarehouse } from '../accounts/coreFlow'
import type { PlanningDraftInput } from '../accounts/planningDrafts'
import { publicAssetDiscSetById } from '../application/publicAssetCatalog'
import { getPublicStatLabel } from '../application/publicCandidateLabels'
import { useEntityLocalization } from '../i18n/entityDictionary'
import type { CandidateWarehousePlan } from '../optimizer/candidateWarehouseSolver'
import type { PlanningProfile } from './planningProfile'
import { normalizeVisibleDecisionLines } from './teamLoadoutVisibleDecisionText'

export function PublicAgentPlanDetails({
  profile,
  plan,
  warehouse,
  draft,
  onNameChange,
  onOverrideChange,
}: {
  profile: PlanningProfile
  plan?: CandidateWarehousePlan
  warehouse: CoreWarehouse
  draft: Pick<PlanningDraftInput, 'name' | 'manualOverrides'>
  onNameChange: (name: string) => void
  onOverrideChange: (key: keyof PlanningDraftInput['manualOverrides'], value: string) => void
}) {
  const copy = useSecondarySurfaceCopy()
  const { agentName, driveDiscSetName, displayStatLabel } = useEntityLocalization()
  const name = agentName(profile.agentId, profile.agentName)
  const loadout = plan?.loadouts.find((item) => item.agentId === profile.agentId)
  const conditions = normalizeVisibleDecisionLines(loadout?.degradeReasons, 'condition')
  const gaps = normalizeVisibleDecisionLines(plan?.gaps, 'gap')
  return (
    <>
      {plan ? (
        <section className="panel candidate-warehouse-result" aria-label={copy('仓库参考匹配方案')}>
          <h2>{copy('实际仓库参考方案')}</h2>
          {loadout ? (
            <>
              <p>
                {copy('仓库适配分')} <strong>{loadout.totalScore.toFixed(2)}</strong>
              </p>
              <ol className="candidate-disc-list" aria-label={copy('{0}的六张驱动盘', [name])}>
                {loadout.discs.map((choice) => (
                  <li key={choice.disc.id}>
                    <strong>
                      {choice.disc.slot}
                      {copy('号位')}
                    </strong>{' '}
                    ·{' '}
                    {driveDiscSetName(
                      choice.disc.setId,
                      publicAssetDiscSetById.get(choice.disc.setId)?.playerName ?? copy('未知套装'),
                    )}{' '}
                    ·{' '}
                    {displayStatLabel(
                      getPublicStatLabel(choice.disc.mainStat) ?? copy('主词条资料待补齐'),
                      {
                        statKey: choice.disc.mainStat,
                      },
                    )}{' '}
                    · +{choice.disc.level}
                  </li>
                ))}
              </ol>
              {conditions.length ? (
                <p>
                  {copy('搭配条件：')}
                  {conditions.join(' · ')}
                </p>
              ) : null}
            </>
          ) : (
            <p>{copy('当前仓库暂不能组成完整参考方案。')}</p>
          )}
          {gaps.length ? (
            <p>
              {copy('库存提示：')}
              {gaps.join(' · ')}
            </p>
          ) : null}
        </section>
      ) : null}
      <section className="panel" aria-label={copy('方案条件与调整')}>
        <h2>
          {name} {copy('· 方案条件')}
        </h2>
        <p>
          {copy('当前仓库')} {warehouse.discs.length} {copy('张驱动盘')}
        </p>
        <label>
          {copy('方案名称')}
          <input value={draft.name} onChange={(event) => onNameChange(event.target.value)} />
        </label>
        <label>
          {copy('音擎方向')}
          <input
            value={draft.manualOverrides.wEngineDirection}
            onChange={(event) => onOverrideChange('wEngineDirection', event.target.value)}
          />
        </label>
        <label>
          {copy('驱动盘与词条方向')}
          <textarea
            value={draft.manualOverrides.discDirection}
            onChange={(event) => onOverrideChange('discDirection', event.target.value)}
          />
        </label>
        <label>
          {copy('养成方向')}
          <input
            value={draft.manualOverrides.progressionDirection}
            onChange={(event) => onOverrideChange('progressionDirection', event.target.value)}
          />
        </label>
        <label>
          {copy('方案备注')}
          <textarea
            value={draft.manualOverrides.notes}
            onChange={(event) => onOverrideChange('notes', event.target.value)}
          />
        </label>
      </section>
    </>
  )
}
