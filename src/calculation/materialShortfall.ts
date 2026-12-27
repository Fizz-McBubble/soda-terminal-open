/** Empty means unknown. Subtract only a confirmed non-negative integer once per item. */
export function shortfall(required: number, value: string) {
  const trimmed = value.trim()
  if (trimmed === '') return null
  const owned = Number(trimmed)
  return /^\d+$/u.test(trimmed) && Number.isSafeInteger(owned)
    ? Math.max(0, required - owned)
    : 'invalid'
}
