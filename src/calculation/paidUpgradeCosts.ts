/** Each row is the cost to leave the current level. A missing step invalidates the total. */
export function paidUpgradeCosts<T extends { itemId: string; quantity: number }>(
  from: number,
  to: number,
  costs: (level: number) => readonly T[] | null,
): T[] | null {
  const totals = new Map<string, T>()
  for (let level = from; level < to; level++) {
    const step = costs(level)
    if (!step) return null
    for (const item of step) {
      const quantity = (totals.get(item.itemId)?.quantity ?? 0) + item.quantity
      if (!Number.isSafeInteger(quantity)) return null
      totals.set(item.itemId, { ...item, quantity })
    }
  }
  return [...totals.values()]
}
