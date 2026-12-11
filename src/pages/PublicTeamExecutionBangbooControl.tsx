import type {
  TargetTeamEquipmentParameterSelection,
  TargetTeamWarehouseFitQueryResult,
} from '../application/calculationQueryContract'
import { playerFacingBangbooLabel } from '../application/playerFacingLabels'
import { PlayerSelect } from '../components/PlayerSelect'
import { resolveBangbooName } from '../i18n/entityDictionary'
import { useSecondarySurfaceCopy } from './secondarySurfaceCopy'

export function PublicTeamExecutionBangbooControl({
  targetTeamFit,
  selection,
  disabled,
  apply,
}: {
  targetTeamFit?: TargetTeamWarehouseFitQueryResult
  selection: TargetTeamEquipmentParameterSelection | null
  disabled: boolean
  apply: (next: TargetTeamEquipmentParameterSelection) => Promise<void>
}) {
  const copy = useSecondarySurfaceCopy()
  const bangbooOptions = targetTeamFit?.equipmentRecommendations.bangboo.options ?? []
  const selectedBangboo = bangbooOptions.find((option) => option.bangbooId === selection?.bangbooId)
  return (
    <div className="team-execution__bangboo" aria-label={copy('邦布设置')}>
      {selection && bangbooOptions.length ? (
        <div className="team-execution__scheme-control team-execution__scheme-control--bangboo">
          <label>
            <span>{copy('邦布')}</span>
            <PlayerSelect
              aria-label={copy('方案邦布')}
              value={selection.bangbooId}
              disabled={disabled}
              onChange={(value) => {
                const option = bangbooOptions.find((item) => item.bangbooId === value)
                void apply({
                  ...selection,
                  bangbooId: value,
                  bangbooStars: option?.defaultStars ?? selection.bangbooStars,
                })
              }}
            >
              {bangbooOptions.map((option) => (
                <option key={option.bangbooId} value={option.bangbooId}>
                  {resolveBangbooName(option.bangbooId, option.name)}
                </option>
              ))}
            </PlayerSelect>
          </label>
          <label>
            <span>{copy('星级')}</span>
            <PlayerSelect
              aria-label={copy('方案邦布星级')}
              value={selection.bangbooStars}
              disabled={disabled}
              onChange={(value) => void apply({ ...selection, bangbooStars: Number(value) })}
            >
              {[1, 2, 3, 4, 5].map((stars) => (
                <option key={stars} value={stars}>
                  {stars} {copy('星')}
                </option>
              ))}
            </PlayerSelect>
          </label>
        </div>
      ) : (
        <p>
          {copy('邦布：')}
          {selectedBangboo
            ? resolveBangbooName(selectedBangboo.bangbooId, selectedBangboo.name)
            : targetTeamFit?.targetExecution.bangbooId
              ? playerFacingBangbooLabel(targetTeamFit.targetExecution.bangbooId)
              : copy('未记录')}
        </p>
      )}
    </div>
  )
}
