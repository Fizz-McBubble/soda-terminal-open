import { secondarySurfaceText, useSecondarySurfaceCopy } from './secondarySurfaceCopy'
import { resolveBangbooName, resolveWEngineName } from '../i18n/entityDictionary'
import { PlayerSelect } from '../components/PlayerSelect'
import type {
  TargetTeamEquipmentParameterSelection,
  TargetTeamWarehouseFitQueryResult,
} from '../application/calculationQueryContract'
import { currentBangbooDirectory } from '../assault/catalog'
import { getAgentName } from '../i18n/localizedRosterNames'
import { getAppLocale } from '../i18n'
import { VisualEntityImage } from '../components/VisualEntityImage'
import './team-equipment-parameters.css'
import { BangbooActivationDetails } from './BangbooActivationDetails'
import { wEngineOptions } from '../application/equipmentParameterSelection'
import type { DevelopmentWEngineComparisonDto } from '../application/publicDevelopmentWEngineComparison'
import type { DevelopmentComparisonParameters } from '../decision/developmentValueBenchmark'
// eslint-disable-next-line react-refresh/only-export-components
export { equipmentParameterSelection } from '../application/equipmentParameterSelection'

function comparisonEngineLabel(engineId: string, name: string, label: string | undefined) {
  if (getAppLocale() !== 'en') return label ?? name
  const [engine = name, ...sections] = (label ?? name).split(' · ')
  const translateSegment = (segment: string) => {
    const ascension = /^突破(\d+)$/u.exec(segment)
    if (ascension) return secondarySurfaceText('突破{0}', [ascension[1]])
    const refinement = /^P(\d+)$/u.exec(segment)
    return refinement ? `R${refinement[1]}` : secondarySurfaceText(segment)
  }
  return [
    resolveWEngineName(engineId, engine),
    ...sections.map((section) => section.split(' / ').map(translateSegment).join(' / ')),
  ].join(' · ')
}

type EquipmentRecommendations = TargetTeamWarehouseFitQueryResult['equipmentRecommendations']

type WEngineControlProps = { agentId: string; pending: boolean } & (
  | {
      comparison: {
        entries: DevelopmentWEngineComparisonDto['entries']
        selectedOptionKey: string | null
        parameters?: DevelopmentComparisonParameters['wEngine']
        onSelect: (optionKey: string) => void
        onRefinement: (refinement: number) => void
      }
      recommendations?: never
      selection?: never
      onChange?: never
    }
  | {
      comparison?: undefined
      recommendations: EquipmentRecommendations
      selection: TargetTeamEquipmentParameterSelection
      onChange: (selection: TargetTeamEquipmentParameterSelection) => void
    }
)

export function TeamSchemeWEngineControl({
  agentId,
  recommendations,
  selection,
  pending,
  onChange,
  comparison,
}: WEngineControlProps) {
  const copy = useSecondarySurfaceCopy()
  if (comparison) {
    const groups = [
      ...new Set(
        comparison.entries.flatMap((entry) =>
          entry.comparisonGroupId ? [entry.comparisonGroupId] : [],
        ),
      ),
    ]
    const selected = comparison.entries.find(
      (entry) => entry.optionKey === comparison.selectedOptionKey,
    )
    return (
      <div className="team-execution__scheme-control team-execution__scheme-control--confirmation">
        <label>
          <span>{copy('音擎')}</span>
          <PlayerSelect
            aria-label={copy('{0} 方案音擎', [getAgentName(agentId)])}
            disabled={pending || !comparison.entries.length}
            value={comparison.selectedOptionKey ?? (comparison.parameters ? '__adjusted__' : '')}
            onChange={comparison.onSelect}
          >
            <option value="" disabled>
              {pending ? copy('正在计算音擎选项…') : copy('选择音擎参数')}
            </option>
            {comparison.parameters && !comparison.selectedOptionKey ? (
              <option value="__adjusted__" disabled>
                {comparison.entries.find(
                  (entry) => entry.engineId === comparison.parameters!.engineId,
                )?.name ?? comparison.parameters.engineId}
                {copy(' · 方案参数 Lv.{0} / P{1}', [
                  comparison.parameters.level,
                  comparison.parameters.refinement,
                ])}
              </option>
            ) : null}
            {comparison.entries.map((entry) => (
              <option key={entry.optionKey} value={entry.optionKey} disabled={!entry.parameters}>
                {comparisonEngineLabel(entry.engineId, entry.name, entry.label)}
                {entry.rankWithinGroup !== null && entry.comparisonGroupId
                  ? copy(' · 同条件{0}第{1}名', [
                      groups.indexOf(entry.comparisonGroupId) + 1,
                      entry.rankWithinGroup,
                    ])
                  : copy(' · 暂无排序')}
                {entry.value !== null
                  ? ` · ${Number(entry.value.toFixed(2))}${entry.metric === 'prepared_anomaly_damage' ? copy(' 单次异常伤害') : copy(' 规划输出/秒')}`
                  : ''}
              </option>
            ))}
          </PlayerSelect>
        </label>
        <label>
          <span>{copy('精炼')}</span>
          <PlayerSelect
            aria-label={copy('{0} 方案音擎精炼', [getAgentName(agentId)])}
            disabled={pending || !comparison.parameters}
            value={comparison.parameters?.refinement ?? ''}
            onChange={(value) => comparison.onRefinement(Number(value))}
          >
            <option value="" disabled>
              {copy('未选择')}
            </option>
            {[1, 2, 3, 4, 5].map((rank) => (
              <option key={rank} value={rank}>
                P{rank}
              </option>
            ))}
          </PlayerSelect>
        </label>
        {selected?.reasons.length ? <p>{selected.reasons.join('；')}</p> : null}
      </div>
    )
  }
  const recommendation = recommendations.wEngines.find((item) => item.agentId === agentId)
  if (!recommendation)
    return <span className="team-execution__scheme-unavailable">{copy('暂无推荐音擎')}</span>
  const options = wEngineOptions(recommendation)
  const current = selection.wEngines.find((item) => item.agentId === agentId) ?? {
    agentId,
    engineId: '',
    refinement: 1,
  }
  const update = (next: Partial<typeof current>) =>
    onChange({
      ...selection,
      wEngines: selection.wEngines.map((item) =>
        item.agentId === agentId ? { ...current, ...next } : item,
      ),
    })
  const selected = options.find((item) => item.engineId === current.engineId)

  return (
    <div className="team-execution__scheme-control team-execution__scheme-control--wengine">
      {current.engineId ? (
        <VisualEntityImage
          className="team-execution__scheme-image"
          entityType="wengine"
          entityId={current.engineId}
          name={resolveWEngineName(current.engineId, selected?.name ?? current.engineId)}
          slotId="wengine.equipment-icon"
          consumer="box.team-workspace"
        />
      ) : null}
      <label>
        <span>{copy('音擎')}</span>
        <PlayerSelect
          aria-label={copy('{0} 方案音擎', [getAgentName(agentId)])}
          disabled={pending || !options.length}
          value={current.engineId}
          onChange={(value) => {
            const next = options.find((item) => item.engineId === value)
            update({
              engineId: value,
              level: next?.level,
              ascension: next?.ascension,
              refinement: next?.refinement ?? current.refinement,
            })
          }}
        >
          {!options.length ? <option value="">{copy('暂无推荐音擎')}</option> : null}
          {options.map((item) => (
            <option key={item.engineId} value={item.engineId}>
              {resolveWEngineName(item.engineId, item.name)}
            </option>
          ))}
        </PlayerSelect>
      </label>
      <label>
        <span>{copy('精炼')}</span>
        <PlayerSelect
          aria-label={copy('{0} 方案音擎精炼', [getAgentName(agentId)])}
          disabled={pending || !options.length}
          value={current.refinement}
          onChange={(value) => update({ refinement: Number(value) })}
        >
          {[1, 2, 3, 4, 5].map((rank) => (
            <option key={rank} value={rank}>
              P{rank}
            </option>
          ))}
        </PlayerSelect>
      </label>
    </div>
  )
}

export function TeamSchemeBangbooControl({
  recommendations,
  selection,
  pending,
  onChange,
}: {
  recommendations: EquipmentRecommendations
  selection: TargetTeamEquipmentParameterSelection
  pending: boolean
  onChange: (selection: TargetTeamEquipmentParameterSelection) => void
}) {
  const copy = useSecondarySurfaceCopy()
  const options = [
    ...recommendations.bangboo.options,
    ...currentBangbooDirectory
      .filter(
        (entry) =>
          entry.releaseState === 'released' &&
          entry.accountOwnable &&
          !recommendations.bangboo.options.some((option) => option.bangbooId === entry.id),
      )
      .map((entry) => ({ bangbooId: entry.id, name: entry.name, defaultStars: 1 })),
  ]
  const selected = options.find((item) => item.bangbooId === selection.bangbooId)
  return (
    <div className="team-execution__scheme-control team-execution__scheme-control--bangboo">
      {selection.bangbooId ? (
        <VisualEntityImage
          className="team-execution__scheme-image"
          entityType="bangboo"
          entityId={selection.bangbooId}
          name={resolveBangbooName(selection.bangbooId, selected?.name ?? selection.bangbooId)}
          slotId="bangboo.team-icon"
          consumer="box.team-workspace"
        />
      ) : null}
      <label>
        <span>{copy('邦布')}</span>
        <PlayerSelect
          aria-label={copy('方案邦布')}
          disabled={pending || !options.length}
          value={selection.bangbooId}
          onChange={(value) => {
            const next = options.find((item) => item.bangbooId === value)
            onChange({
              ...selection,
              bangbooId: value,
              bangbooStars: next?.defaultStars ?? selection.bangbooStars,
            })
          }}
        >
          {!options.length ? <option value="">{copy('暂无可选邦布')}</option> : null}
          {options.map((item) => (
            <option key={item.bangbooId} value={item.bangbooId}>
              {resolveBangbooName(item.bangbooId, item.name)}
            </option>
          ))}
        </PlayerSelect>
      </label>
      <label>
        <span>{copy('星级')}</span>
        <PlayerSelect
          aria-label={copy('方案邦布星级')}
          disabled={pending || !options.length}
          value={selection.bangbooStars}
          onChange={(value) => onChange({ ...selection, bangbooStars: Number(value) })}
        >
          {[1, 2, 3, 4, 5].map((stars) => (
            <option key={stars} value={stars}>
              {stars} {copy('星')}
            </option>
          ))}
        </PlayerSelect>
      </label>
      <BangbooActivationDetails
        memberIds={recommendations.wEngines.map((item) => item.agentId)}
        bangbooId={selection.bangbooId}
        stars={selection.bangbooStars}
      />
    </div>
  )
}
