import templates from './data/wengine-effects.en.json'

// Each copy uses the same numeric phase table as the catalog. % scales a ratio,
// p adds the sign to a parameter that is already in percentage points.
export function englishWEngineEffect(id: string, params: readonly number[]) {
  const template = (templates as Record<string, string>)[id]
  if (!template) return null
  let complete = true
  const result = template.replace(/@(\d+)(%|p)?/gu, (_, index: string, unit?: string) => {
    const n = params[Number(index)]
    if (n === undefined || !Number.isFinite(n)) {
      complete = false
      return ''
    }
    return Number((n * (unit === '%' ? 100 : 1)).toFixed(4)) + (unit ? '%' : '')
  })
  return complete ? result : null
}
