import { useEffect, useState } from 'react'
import type { AccountDecisionWorldContextValue } from '../application/accountDecisionWorldModel'
import { useI18n } from '../i18n'

export function WarehouseCalculationStatus({
  calculation,
  cancelCalculation,
}: {
  calculation?: AccountDecisionWorldContextValue['calculation']
  cancelCalculation?: () => void
}) {
  const { t } = useI18n()
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    if (calculation?.startedAt == null) return
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [calculation])
  if (!calculation) return null
  const elapsed =
    calculation.startedAt === null
      ? null
      : Math.max(0, Math.floor((now - calculation.startedAt) / 1000))
  const phase = {
    reading_account: t('warehouse.calc.readingAccount'),
    preparing_rules: t('warehouse.calc.preparingRules'),
    analyzing: t('warehouse.calc.analyzing'),
    waiting_for_network: t('warehouse.calc.waitingForNetwork'),
  }[calculation.phase]
  return (
    <div className="warehouse-calculation-status">
      <span role="status" aria-live="polite">
        {phase}
        {elapsed !== null ? t('warehouse.calc.elapsed', { seconds: elapsed }) : ''}
      </span>
      {cancelCalculation ? (
        <button className="button button--quiet" type="button" onClick={cancelCalculation}>
          {t('warehouse.calc.cancel')}
        </button>
      ) : null}
    </div>
  )
}
