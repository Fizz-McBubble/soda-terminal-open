import { AppLoadingState } from '../components/AppEntryState'
import { WarehouseCalculationStatus } from './WarehouseCalculationStatus'
import type { AccountDecisionWorldContextValue } from '../application/accountDecisionWorldModel'
import { useI18n } from '../i18n'

export function WarehouseInitialReadState({
  decisionWorld,
  runAnalysis,
}: {
  decisionWorld: AccountDecisionWorldContextValue
  runAnalysis: () => Promise<unknown>
}) {
  const { t } = useI18n()
  if (!decisionWorld.liveInput && !decisionWorld.calculation && !decisionWorld.calculationCancelled)
    return (
      <AppLoadingState
        heading={t('warehouse.title')}
        title={t('warehouse.loading.readingAccount')}
        compact
      />
    )
  return (
    <section className="warehouse-loading" role="status" aria-live="polite">
      <h1>{t('warehouse.title')}</h1>
      <p>
        {decisionWorld.liveInput?.warehouse.accountId
          ? t(
              decisionWorld.calculation?.phase === 'waiting_for_network' ||
                decisionWorld.calculationCancelled
                ? 'warehouse.loading.inventory'
                : 'warehouse.loading.withAccount',
              {
                count: decisionWorld.liveInput.warehouse.discs.filter((disc) => disc.rarity === 'S')
                  .length,
              },
            )
          : t('warehouse.loading.readingAccount')}
      </p>
      <WarehouseCalculationStatus
        calculation={decisionWorld.calculation}
        cancelCalculation={decisionWorld.cancelCalculation}
      />
      {decisionWorld.calculationCancelled ? (
        <>
          <p>{t('warehouse.loading.cancelled')}</p>
          <button
            className="button button--primary"
            type="button"
            onClick={() => void runAnalysis()}
          >
            {t('warehouse.header.reanalyze')}
          </button>
        </>
      ) : null}
    </section>
  )
}
