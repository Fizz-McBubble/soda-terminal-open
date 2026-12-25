import { useEffect, useMemo, useState } from 'react'
import { materialLabels, savedTrainingSource, shortfall, trainingBudget } from './trainingBudget'
import type { SavedPreview } from './previewValues'
import type { compareAmounts } from './releasedAmounts'

type Changes = ReturnType<typeof compareAmounts>

export function PreviewCostChanges({ row, en }: { row: SavedPreview; en: boolean }) {
  const prior = useMemo(() => {
    const data = savedTrainingSource(row)
    return data && trainingBudget(data, row.plan.targets)
  }, [row])
  const [result, show] = useState<Changes>()
  useEffect(() => {
    if (!prior) return
    let active = true
    void import('./releasedAmounts')
      .then(({ compareAmounts, releasedAmounts }) => {
        if (active)
          show(compareAmounts(prior.totals, releasedAmounts(row.agentId, row.plan.targets)))
      })
      .catch(() => {
        if (active) show(null)
      })
    return () => {
      active = false
    }
  }, [prior, row])
  const changes = prior ? result : null
  if (changes === undefined)
    return <p role="status">{en ? 'Checking material costs…' : '正在核对材料…'}</p>
  if (changes === null)
    return (
      <p>
        {en
          ? 'The two material lists cannot be verified yet.'
          : '原预估或实装材料资料待核对，暂不计算差额。'}
      </p>
    )
  return (
    <div className="previous-preview__costs">
      <strong>{en ? 'Promotion and skills · excluding EXP' : '突破与技能 · 不含升级经验'}</strong>
      {!changes.length ? (
        <p>
          {en ? 'Same requirements as the saved preview.' : '按原目标核对，所需材料及数量未变。'}
        </p>
      ) : (
        <>
          <p>
            {en
              ? 'Preview → released · from level 1, before Cinema bonuses'
              : '预估 → 实装 · 从初始等级算起，不含影画赠级'}
          </p>
          {changes.map(({ itemId, oldAmount, amount }) => {
            const label =
              materialLabels[itemId]?.[en ? 1 : 0] ?? (en ? 'Material ' : '材料 ') + itemId
            const missing = shortfall(amount, row.plan.stock[itemId] ?? '')
            return (
              <div key={itemId}>
                {label} · {oldAmount.toLocaleString()} → {amount.toLocaleString()}
                {amount > 0 && typeof missing === 'number' && (
                  <span>
                    {en ? ' · Short at save ' : ' · 按原库存还缺 '}
                    {missing.toLocaleString()}
                  </span>
                )}
              </div>
            )
          })}
        </>
      )}
    </div>
  )
}
