import { useState } from 'react'
import { PlayerSelect } from '../components/PlayerSelect'
import type { ReviewedEventConditionDeclarations32 } from '../calculation/reviewedEventConditionDeclarations32'
import type { ReviewedTemplateEventConditionDeclaration32 } from '../calculation/reviewedTemplateEventConditions32'
import { reviewedYeShunguangEventPolicy32 } from '../calculation/reviewedYeShunguangEventIdentity32'
import { useSecondarySurfaceCopy } from './secondarySurfaceCopy'

const windows = [
  ['wengine-14102', 'steelCushionHitBehind', '钢铁肉垫：本次背后命中'],
  ['wengine-14164', 'firstPlumageAnomalyCritWindowActive', '涅槃初翎：火伤增益生效'],
] as const
type Window = (typeof windows)[number][1]
type Mode = 'auto' | 'inside' | 'outside' | 'custom' | 'inactive' | 'unknown'
type WindowMode = 'auto' | 'active' | 'inactive' | 'unknown'
const state = (v: boolean | undefined | null): WindowMode =>
  v === true ? 'active' : v === false ? 'inactive' : v === null ? 'unknown' : 'auto'
type Ye = NonNullable<ReviewedTemplateEventConditionDeclaration32['ye']>
function modeOf(ye?: Ye): Mode {
  if (!ye) return 'auto'
  if (ye.yeShunguangEnlightenedMind32 === false || ye.yeShunguangVerdictActive32 === false)
    return 'inactive'
  if (!ye.yeShunguangEnlightenedMind32 || !ye.yeShunguangVerdictActive32) return 'unknown'
  if (ye.yeShunguangVerdictTargetInside32 === false) return 'outside'
  if (!ye.yeShunguangVerdictTargetInside32) return 'unknown'
  if (ye.yeShunguangVerdictAtCap32) return 'inside'
  return 'custom'
}

// Persist only the player's choices. Removing an override returns the comparison
// to its automatic policy without copying inferred states back into the account.
export function DevelopmentComparisonConditions({
  agentId,
  mindscape,
  engineIds,
  declarations,
  pending,
  onApply,
}: {
  agentId: string
  mindscape?: number
  engineIds: readonly (string | null | undefined)[]
  declarations?: ReviewedEventConditionDeclarations32
  pending: boolean
  onApply: (next: ReviewedEventConditionDeclarations32) => void | Promise<void>
}) {
  const copy = useSecondarySurfaceCopy()
  const current = declarations?.[agentId]
  const isYe = agentId === 'agent-ye-shunguang'
  const original = modeOf(current?.ye)
  const [mode, setMode] = useState(original)
  const [selected, setSelected] = useState<Partial<Record<Window, WindowMode>>>({})
  const previous = current?.ye?.yeShunguangVerdictVulnerability32
  const [value, setValue] = useState(() =>
    previous == null ? '' : String(Number((previous * 100).toFixed(8))),
  )
  const [applying, setApplying] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const visible = windows.filter(([id]) => engineIds.includes(id))
  if (!visible.length && !isYe) return null
  const verdict = reviewedYeShunguangEventPolicy32.ye.verdict
  const cap =
    mindscape == null
      ? undefined
      : mindscape >= 4
        ? verdict.m4VulnerabilityCap
        : verdict.vulnerabilityCap
  const max = cap == null ? undefined : Math.round(cap * 100)
  const numeric = Number(value) / 100
  const custom = isYe && mode === 'custom'
  const valid =
    !custom ||
    (value.trim() !== '' &&
      Number.isFinite(numeric) &&
      numeric >= 0 &&
      cap != null &&
      numeric <= cap)
  const stale = mode === 'inside' && previous != null && previous !== cap
  const yeChanged = isYe && (mode !== original || (custom && previous !== numeric) || stale)
  const changed =
    yeChanged ||
    visible.some(
      ([, key]) => selected[key] !== undefined && selected[key] !== state(current?.[key]),
    )
  const busy = pending || applying
  const apply = async () => {
    const next: ReviewedTemplateEventConditionDeclaration32 = {
      ...current,
      sourceRefs: [
        ...new Set([...(current?.sourceRefs ?? []), 'player:explicit-fixed-event-comparison']),
      ],
    }
    for (const [, key] of visible) {
      const option = selected[key]
      if (!option || option === state(current?.[key])) continue
      if (option === 'auto') delete next[key]
      else next[key] = option === 'unknown' ? null : option === 'active'
    }
    if (yeChanged) {
      const ye = { ...current?.ye }
      delete ye.yeShunguangEnlightenedMind32
      delete ye.yeShunguangVerdictActive32
      delete ye.yeShunguangVerdictTargetInside32
      delete ye.yeShunguangVerdictAtCap32
      delete ye.yeShunguangVerdictVulnerability32
      if (mode !== 'auto' && mode !== 'unknown') {
        ye.yeShunguangEnlightenedMind32 = mode !== 'inactive'
        ye.yeShunguangVerdictActive32 = mode !== 'inactive'
        if (mode !== 'inactive') ye.yeShunguangVerdictTargetInside32 = mode !== 'outside'
        if (mode === 'inside' || custom)
          ye.yeShunguangVerdictAtCap32 = mode === 'inside' || numeric === cap
        if (custom && numeric !== cap) ye.yeShunguangVerdictVulnerability32 = numeric
      }
      if (Object.keys(ye).length || mode === 'unknown') next.ye = ye
      else delete next.ye
    }
    const result = { ...declarations }
    if (Object.keys(next).some((key) => key !== 'sourceRefs')) result[agentId] = next
    else delete result[agentId]
    setApplying(true)
    setError(null)
    try {
      await onApply(result)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : copy('比较条件未更新，请重试。'))
    } finally {
      setApplying(false)
    }
  }
  return (
    <div className="development-comparison-conditions" aria-label={copy('本次比较条件')}>
      {isYe && (
        <>
          <label>
            <span>{copy('叶瞬光的强化招式')}</span>
            <PlayerSelect
              aria-label={copy('叶瞬光的强化招式')}
              value={mode}
              disabled={busy}
              onChange={(v) => setMode(v as Mode)}
            >
              <option value="auto">{copy('自动 · 帷幕内按上限试算')}</option>
              {original === 'inside' && <option value="inside">{copy('帷幕内 · 已达上限')}</option>}
              <option value="outside">{copy('目标在帷幕外')}</option>
              <option value="custom" disabled={max == null}>
                {copy('自定义帷幕内易伤')}
              </option>
              {original === 'inactive' && (
                <option value="inactive">{copy('未开启澄明心境')}</option>
              )}
              {original === 'unknown' && <option value="unknown">{copy('未知')}</option>}
            </PlayerSelect>
          </label>
          {custom && (
            <label>
              <span>{copy('裁决易伤（%）')}</span>
              <input
                type="number"
                min="0"
                max={max}
                step="any"
                aria-label={copy('裁决易伤（%）')}
                aria-invalid={!valid}
                disabled={busy}
                value={value}
                onChange={(e) => setValue(e.target.value)}
              />
            </label>
          )}
          {mode === 'inactive' ? (
            <p>{copy('未开启时无法比较这组强化招式。')}</p>
          ) : mode === 'outside' ? (
            <p>{copy('帷幕外不计裁决易伤。')}</p>
          ) : (
            max != null &&
            mode !== 'unknown' && (
              <p>
                {custom
                  ? copy('请输入 0 至 {0} 之间的数值。', [max])
                  : copy('按 {0} 影的易伤上限 {1}% 比较，不代表实战全程生效。', [mindscape, max])}
              </p>
            )
          )}
        </>
      )}
      {visible.map(([, key, label]) => (
        <label key={key}>
          <span>{copy(label)}</span>
          <PlayerSelect
            aria-label={copy(label)}
            value={selected[key] ?? state(current?.[key])}
            disabled={busy}
            onChange={(v) => setSelected((old) => ({ ...old, [key]: v as WindowMode }))}
          >
            <option value="auto">{copy('自动 · 常规命中')}</option>
            <option value="inactive">{copy('未发生')}</option>
            <option value="active">{copy('已发生')}</option>
            {current?.[key] === null && <option value="unknown">{copy('未知')}</option>}
          </PlayerSelect>
        </label>
      ))}
      {error && <p role="alert">{error}</p>}
      <button
        type="button"
        className="button"
        disabled={busy || !changed || !valid}
        onClick={() => void apply()}
      >
        {applying ? copy('正在应用比较条件…') : copy('应用比较条件')}
      </button>
    </div>
  )
}
