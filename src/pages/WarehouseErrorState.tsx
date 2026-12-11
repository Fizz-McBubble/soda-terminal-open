import { Archive } from 'lucide-react'
import type { useAccountDecisionWorld } from '../application/accountDecisionWorld'
import { useI18n } from '../i18n'

export function WarehouseErrorState({
  decisionWorld,
  repairingApplicationData,
  retryingRead,
  readRetryError,
  onRepairApplicationData,
  onRetryWarehouseRead,
}: {
  decisionWorld: Extract<ReturnType<typeof useAccountDecisionWorld>, { status: 'error' }>
  repairingApplicationData: boolean
  retryingRead: boolean
  readRetryError: string | null
  onRepairApplicationData: () => void
  onRetryWarehouseRead: () => void
}) {
  const { t } = useI18n()
  return (
    <section className="warehouse-empty" aria-live="polite">
      <Archive size={28} />
      <h1>{t('warehouse.title')}</h1>
      <p>{decisionWorld.message}</p>
      {decisionWorld.canRepairApplicationData ? (
        <div className="warehouse-empty__actions app-recovery-actions">
          <p>{t('warehouse.error.repairHint')}</p>
          <button
            className="button button--primary"
            type="button"
            disabled={repairingApplicationData}
            onClick={onRepairApplicationData}
          >
            {repairingApplicationData
              ? t('warehouse.error.repairing')
              : t('warehouse.error.repairAction')}
          </button>
        </div>
      ) : (
        <div className="warehouse-empty__actions app-recovery-actions">
          <button
            className="button button--primary"
            type="button"
            disabled={retryingRead}
            onClick={onRetryWarehouseRead}
          >
            {retryingRead ? t('warehouse.error.retrying') : t('warehouse.error.retryAction')}
          </button>
          {readRetryError ? <p role="alert">{readRetryError}</p> : null}
        </div>
      )}
    </section>
  )
}
