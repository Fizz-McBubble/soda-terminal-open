export type TargetBulletMeter = {
  /** Current value fill width as a 0..100 percentage along the track. */
  fillPercent: number
  /** Target minimum threshold tick position (0..100). */
  targetTickPercent: number
  /** Optional target range highlight band (for min ~ max targets). */
  bandEndPercent?: number
  status: 'met' | 'near' | 'building'
}

function parseLeadingNumber(text?: string | null): number | null {
  if (!text) return null
  const normalized = text.replace(/,/g, '').trim()
  const match = /-?\d+(?:\.\d+)?/.exec(normalized)
  if (!match) return null
  const value = Number.parseFloat(match[0])
  return Number.isFinite(value) ? value : null
}

function parseTargetRange(text?: string | null): { min: number; max?: number } | null {
  if (!text) return null
  const normalized = text.replace(/,/g, '').trim()
  const numbers = normalized.match(/\d+(?:\.\d+)?/g)
  if (!numbers?.length) return null
  const min = Number.parseFloat(numbers[0])
  if (!Number.isFinite(min) || min <= 0) return null
  const isRange = /[~～\-–—]/.test(normalized) && numbers.length >= 2
  const max = isRange ? Number.parseFloat(numbers[1]) : undefined
  if (max !== undefined && Number.isFinite(max) && max > min) {
    return { min, max }
  }
  return { min }
}

function normalizeStatLabel(label: string) {
  return label
    .replace(/（.*?）|\(.*?\)/g, '')
    .replace(/\s+/g, '')
    .trim()
}

/**
 * Computes a bullet-bar visualization comparing a static panel fact against a static graduation target.
 * Returns null for in-combat targets or unavailable/unparseable values so we never misrepresent combat stats.
 */
export function computeTargetBulletMeter(options: {
  targetName: string
  targetKey?: string
  targetValue: string
  observation?: string
  panelAvailable: boolean
  panelFacts: ReadonlyArray<{
    key?: string
    name: string
    value: string
    currentValue?: number
  }>
}): TargetBulletMeter | null {
  if (!options.panelAvailable) return null
  if (options.observation === 'in_combat') return null

  const range = parseTargetRange(options.targetValue)
  if (!range) return null

  const normalizedTargetName = normalizeStatLabel(options.targetName)
  const matched =
    (options.targetKey
      ? options.panelFacts.find((fact) => fact.key === options.targetKey)
      : undefined) ??
    options.panelFacts.find((fact) => normalizeStatLabel(fact.name) === normalizedTargetName)

  if (!matched) return null

  const current =
    typeof matched.currentValue === 'number' && Number.isFinite(matched.currentValue)
      ? matched.currentValue
      : parseLeadingNumber(matched.value)
  if (current === null || current < 0) return null

  // Place the target threshold at 80% of the bar (or range upper bound at 88%) so over-achievement shows cleanly.
  const scaleMax = range.max ? Math.max(range.max / 0.88, range.min * 1.25) : range.min / 0.8
  const fillPercent = Math.max(4, Math.min(100, Math.round((current / scaleMax) * 100)))
  const targetTickPercent = Math.max(10, Math.min(92, Math.round((range.min / scaleMax) * 100)))
  const bandEndPercent = range.max
    ? Math.max(targetTickPercent + 4, Math.min(96, Math.round((range.max / scaleMax) * 100)))
    : undefined

  const status: TargetBulletMeter['status'] =
    current >= range.min ? 'met' : current >= range.min * 0.85 ? 'near' : 'building'

  return {
    fillPercent,
    targetTickPercent,
    bandEndPercent,
    status,
  }
}

export type DiscFullnessMeter = {
  count: number
  fillPercent: number
  tier: 'peak' | 'strong' | 'mid' | 'low'
}

/** Computes a visual substat richness bar from a disc's effective hit count (0..8 reference scale). */
export function computeDiscEffectiveFullness(
  effectiveText?: string | null,
): DiscFullnessMeter | null {
  const count = parseLeadingNumber(effectiveText)
  if (count === null || count < 0) return null
  const fillPercent = Math.max(6, Math.min(100, Math.round((count / 8) * 100)))
  const tier: DiscFullnessMeter['tier'] =
    count >= 6 ? 'peak' : count >= 4 ? 'strong' : count >= 2 ? 'mid' : 'low'
  return { count, fillPercent, tier }
}
