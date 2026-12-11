import { Plus, Check } from 'lucide-react'
import { useRef, useState } from 'react'
import { PlayerSelect } from '../components/PlayerSelect'
import { publicScannerSetIdentities } from '../application/publicScannerCatalog'
import type { ScanImportItem } from '../domain/scanImportStaging'
import type { StatKey } from '../domain/schemas'
import { resolveDriveDiscSetName, resolveStatLabel, useI18n } from '../i18n'
import { statOptions } from './dataManagementPresentation'
import {
  calibrateSubStatValues,
  getCalibrationContext,
  calibrationFieldMessages,
  type CalibrationCandidate,
} from './scannerCalibrationForm'

export function ScannerCalibrationEditor({
  item,
  onSave,
  remaining,
}: {
  item: ScanImportItem
  remaining: number
  onSave: (candidate: CalibrationCandidate) => Promise<void>
}) {
  const { locale } = useI18n()
  const isEn = locale === 'en'
  const [candidate, setCandidate] = useState(() => structuredClone(item.candidate))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<{ action: 'review' | 'save'; detail?: string } | null>(null)
  const saving = useRef(false)
  const messages = calibrationFieldMessages(item, calibrateSubStatValues(candidate), locale)
  const rules = getCalibrationContext().rules
  const allowedMain = candidate.slot ? rules.mainStatsBySlot[String(candidate.slot)] : null
  const allowedSub = new Set(
    rules.subStatStepsByRarity[candidate.rarity ?? 'S'].map((rule) => rule.stat),
  )
  const percent = (stat: StatKey | null) =>
    !!stat &&
    rules.mainStatBaseByRarity.S.some((rule) => rule.stat === stat && rule.unit === 'percent')
  const update = (patch: Partial<CalibrationCandidate>) => {
    setCandidate((current) => ({ ...current, ...patch }))
    setError(null)
  }
  const number = (value: string) => (value.trim() === '' ? null : Number(value))
  const flagged = (field: string) =>
    messages.some((issue) => issue.field === field || issue.field.startsWith(`${field}.`))
  async function submit() {
    if (saving.current) return
    if (messages.length) {
      setError({ action: 'review' })
      return
    }
    saving.current = true
    setBusy(true)
    setError(null)
    try {
      await onSave(calibrateSubStatValues(candidate))
    } catch (cause) {
      setError({ action: 'save', detail: cause instanceof Error ? cause.message : undefined })
    } finally {
      saving.current = false
      setBusy(false)
    }
  }
  return (
    <form
      className="scanner-calibration__form"
      aria-label={isEn ? `Correct Drive Disc ${item.sequence}` : `校准第 ${item.sequence} 张驱动盘`}
      onSubmit={(event) => {
        event.preventDefault()
        void submit()
      }}
    >
      <fieldset disabled={busy}>
        <legend className="visually-hidden">
          {isEn ? 'Enter the details shown on the Drive Disc' : '对照盘面填写驱动盘信息'}
        </legend>
        <div className="scanner-calibration__identity">
          <div
            className="scanner-calibration__field scanner-calibration__field--wide"
            data-needs-review={flagged('setId')}
          >
            <span id="calibration-set-label">{isEn ? 'Set name' : '套装名称'}</span>
            <PlayerSelect
              value={candidate.setId ?? ''}
              aria-label={isEn ? 'Set name' : '套装名称'}
              disabled={busy}
              onChange={(value) => {
                const set = publicScannerSetIdentities.find((entry) => entry.id === value)
                update({ setId: set?.id ?? null, setName: set?.name ?? null })
              }}
            >
              <option value="">{isEn ? 'Choose a set' : '请选择套装'}</option>
              {publicScannerSetIdentities.map((set) => (
                <option key={set.id} value={set.id}>
                  {resolveDriveDiscSetName(set.id, set.name, locale)}
                </option>
              ))}
            </PlayerSelect>
          </div>
          <div className="scanner-calibration__basics">
            <div className="scanner-calibration__field" data-needs-review={flagged('slot')}>
              <span>{isEn ? 'Slot' : '号位'}</span>
              <PlayerSelect
                value={candidate.slot ?? ''}
                aria-label={isEn ? 'Slot' : '号位'}
                disabled={busy}
                onChange={(value) =>
                  update({ slot: Number(value) as CalibrationCandidate['slot'] })
                }
              >
                <option value="" disabled>
                  {isEn ? 'Select…' : '请选择'}
                </option>
                {[1, 2, 3, 4, 5, 6].map((slot) => (
                  <option key={slot} value={slot}>
                    {isEn ? `Slot ${slot}` : `${slot} 号位`}
                  </option>
                ))}
              </PlayerSelect>
            </div>
            <div className="scanner-calibration__field" data-needs-review={flagged('rarity')}>
              <span>{isEn ? 'Rank' : '稀有度'}</span>
              <PlayerSelect
                value={candidate.rarity ?? ''}
                aria-label={isEn ? 'Rank' : '稀有度'}
                disabled={busy}
                onChange={(value) => update({ rarity: value as 'A' | 'S' })}
              >
                <option value="" disabled>
                  {isEn ? 'Select…' : '请选择'}
                </option>
                <option value="S">{isEn ? 'S Rank' : 'S 级'}</option>
                <option value="A">{isEn ? 'A Rank' : 'A 级'}</option>
              </PlayerSelect>
            </div>
            <label className="scanner-calibration__field" data-needs-review={flagged('level')}>
              <span>{isEn ? 'Enhancement level' : '强化等级'}</span>
              <input
                className="scanner-input"
                type="number"
                aria-label={isEn ? 'Enhancement level' : '强化等级'}
                min="0"
                max={candidate.rarity ? rules.maxLevelByRarity[candidate.rarity] : 15}
                step="1"
                value={candidate.level ?? ''}
                onChange={(event) => update({ level: number(event.target.value) })}
              />
            </label>
          </div>
          <div className="scanner-calibration__stats">
            <div className="scanner-calibration__field" data-needs-review={flagged('mainStat')}>
              <span>{isEn ? 'Main stat' : '主词条'}</span>
              <PlayerSelect
                value={candidate.mainStat ?? ''}
                aria-label={isEn ? 'Main stat' : '主词条'}
                disabled={busy}
                onChange={(value) => update({ mainStat: value as StatKey })}
              >
                <option value="" disabled>
                  {isEn ? 'Choose a main stat' : '请选择主词条'}
                </option>
                {statOptions
                  .filter(
                    (stat) =>
                      !allowedMain ||
                      allowedMain.includes(stat.value) ||
                      candidate.mainStat === stat.value,
                  )
                  .map((stat) => (
                    <option key={stat.value} value={stat.value}>
                      {isEn ? resolveStatLabel(stat.value, { locale }) : stat.label}
                    </option>
                  ))}
              </PlayerSelect>
            </div>
            <label
              className="scanner-calibration__field"
              data-needs-review={flagged('mainStatValue')}
            >
              <span>
                {isEn ? 'Main stat value' : '主词条数值'}
                {percent(candidate.mainStat) ? (isEn ? ' (%)' : '（%）') : ''}
              </span>
              <input
                className="scanner-input"
                type="number"
                aria-label={isEn ? 'Main stat value' : '主词条数值'}
                min="0"
                step="any"
                value={candidate.mainStatValue ?? ''}
                onChange={(event) => update({ mainStatValue: number(event.target.value) })}
              />
            </label>
          </div>
        </div>
        <div className="scanner-calibration__substats">
          <div className="scanner-calibration__subheading">
            <strong>{isEn ? 'Substats' : '副词条'}</strong>
            <small>
              {isEn
                ? 'Use the disc as shown. Enter a number for percentages, such as 4.8.'
                : '按盘面填写；百分比填数字，如 4.8'}
            </small>
          </div>
          <div className="scanner-calibration__substat-grid">
            {candidate.subStats.map((row, index) => (
              <div
                className="scanner-calibration__stats scanner-calibration__stats--substat"
                key={index}
              >
                <span className="scanner-calibration__row-number" aria-hidden="true">
                  {index + 1}
                </span>
                <div
                  className="scanner-calibration__field"
                  data-needs-review={flagged(`subStats.${index}`)}
                >
                  <span className="visually-hidden">
                    {isEn ? `Substat ${index + 1}` : `副词条 ${index + 1}`}
                  </span>
                  <PlayerSelect
                    value={row.stat ?? ''}
                    aria-label={isEn ? `Substat ${index + 1}` : `副词条 ${index + 1}`}
                    disabled={busy}
                    onChange={(value) =>
                      update({
                        subStats: candidate.subStats.map((entry, n) =>
                          n === index ? { ...entry, stat: value as StatKey } : entry,
                        ),
                      })
                    }
                  >
                    <option value="" disabled>
                      {isEn ? 'Choose a substat' : '请选择词条'}
                    </option>
                    {statOptions
                      .filter((stat) => allowedSub.has(stat.value) || row.stat === stat.value)
                      .map((stat) => (
                        <option key={stat.value} value={stat.value}>
                          {isEn ? resolveStatLabel(stat.value, { locale }) : stat.label}
                        </option>
                      ))}
                  </PlayerSelect>
                </div>
                <label
                  className="scanner-calibration__field"
                  data-needs-review={flagged(`subStats.${index}`)}
                >
                  <span className="visually-hidden">
                    {isEn ? 'Value' : '数值'}
                    {percent(row.stat) ? (isEn ? ' (%)' : '（%）') : ''}
                  </span>
                  <input
                    className="scanner-input"
                    type="number"
                    aria-label={isEn ? `Substat ${index + 1} value` : `副词条 ${index + 1} 数值`}
                    min="0"
                    step="any"
                    value={row.value ?? ''}
                    onChange={(event) =>
                      update({
                        subStats: candidate.subStats.map((entry, n) =>
                          n === index ? { ...entry, value: number(event.target.value) } : entry,
                        ),
                      })
                    }
                  />
                </label>
              </div>
            ))}
          </div>
          <div className="scanner-calibration__row-actions">
            {candidate.subStats.length < 4 ? (
              <button
                className="button button--quiet"
                type="button"
                onClick={() =>
                  update({
                    subStats: [
                      ...candidate.subStats,
                      { stat: null, value: null, upgrades: null, rawText: '', confidence: 'low' },
                    ],
                  })
                }
              >
                <Plus size={15} aria-hidden="true" />
                {isEn ? 'Add a substat' : '补充副词条'}
              </button>
            ) : null}
            {candidate.subStats.length > 3 && candidate.level !== null && candidate.level < 3 ? (
              <button
                className="button button--quiet"
                type="button"
                onClick={() => update({ subStats: candidate.subStats.slice(0, -1) })}
              >
                {isEn ? 'The disc has only three substats' : '盘面只有三条副词条'}
              </button>
            ) : null}
          </div>
        </div>
      </fieldset>
      {messages.length ? (
        <ul
          className="scanner-calibration__issues"
          aria-label={isEn ? 'Issues to resolve for this disc' : '这张盘仍需处理的问题'}
        >
          {messages.map((issue) => (
            <li key={`${issue.field}:${issue.code}`}>{issue.message}</li>
          ))}
        </ul>
      ) : null}
      {error ? (
        <p className="danger-note" role="alert">
          {error.action === 'review'
            ? isEn
              ? 'Resolve the listed issues before saving this disc.'
              : '请先处理下方提示，再保存这张盘。'
            : isEn
              ? 'Could not save the correction. Verify the fields and try again.'
              : error.detail || '保存失败，请重试。'}
        </p>
      ) : null}
      <div className="scanner-calibration__save">
        <button
          className="button button--primary scanner-web__primary-action"
          type="submit"
          disabled={busy || item.duplicate}
        >
          <Check size={17} aria-hidden="true" />
          {busy
            ? isEn
              ? 'Saving…'
              : '正在保存…'
            : remaining > 1
              ? isEn
                ? 'Save and continue'
                : '保存并下一张'
              : isEn
                ? 'Save and review'
                : '保存并检查'}
        </button>
        <small>
          {isEn
            ? 'Saving edits updates the draft only. Confirm the import after all checks pass.'
            : '保存校准只修改本次草稿。全部检查通过后，再确认更新仓库。'}
        </small>
      </div>
    </form>
  )
}
