import { PlayerSelect } from '../../components/PlayerSelect'
import { useEntityLocalization, useI18n } from '../../i18n'
import { currentDriveDiscRecommendationCatalog as sets } from '../../gameDataPacks/currentDriveDiscRecommendationCatalog'

export type FitDraft = { idleOnly: boolean; four: string; two: string }
export function WarehouseFitControls({
  value,
  change,
  disabled,
}: {
  value: FitDraft
  change: (draft: FitDraft) => void
  disabled: boolean
}) {
  const en = useI18n().locale === 'en'
  const { driveDiscSetName } = useEntityLocalization()
  const choices = sets.map((set) => ({ value: set.id, label: driveDiscSetName(set.id, set.name) }))
  return (
    <div className="warehouse-fit" role="group" aria-label={en ? 'Disc preferences' : '选盘条件'}>
      <label className="warehouse-fit__idle">
        <input
          type="checkbox"
          checked={value.idleOnly}
          disabled={disabled}
          onChange={(e) => change({ ...value, idleOnly: e.target.checked })}
        />
        {en ? 'Unequipped only' : '只用闲置盘'}
      </label>
      <PlayerSelect
        aria-label={en ? '4-piece set' : '四件套'}
        disabled={disabled}
        className="warehouse-fit__set"
        value={value.four}
        onChange={(four) =>
          change({ ...value, four, two: four && value.two !== four ? value.two : '' })
        }
      >
        <option value="">{en ? 'Auto sets' : '自动选套装'}</option>
        {choices.map((s) => (
          <option value={s.value} key={s.value}>
            {'4 × ' + s.label}
          </option>
        ))}
      </PlayerSelect>
      {value.four && (
        <PlayerSelect
          aria-label={en ? '2-piece set' : '两件套'}
          disabled={disabled}
          className="warehouse-fit__set"
          value={value.two}
          onChange={(two) => change({ ...value, two })}
        >
          <option value="">{en ? 'Pick 2-piece' : '选择两件套'}</option>
          {choices
            .filter((s) => s.value !== value.four)
            .map((s) => (
              <option value={s.value} key={s.value}>
                {'2 × ' + s.label}
              </option>
            ))}
        </PlayerSelect>
      )}
    </div>
  )
}
