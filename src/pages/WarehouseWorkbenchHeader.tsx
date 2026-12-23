import { WarehouseCalculationStatus } from './WarehouseCalculationStatus'
import type { AccountDecisionWorldContextValue } from '../application/accountDecisionWorldModel'
import { RefreshCw } from 'lucide-react'
import type { DriveDisc } from '../domain/schemas'
import { WarehouseGameMarks } from './WarehouseGameMarks'
import { Link, useNavigate } from 'react-router-dom'
import type { WarehouseActionProjection } from '../application/warehouseActionContract'
import { DiscWorkspaceModeSwitch } from '../components/DiscWorkspaceModeSwitch'
import { WarehouseActionSummary } from './WarehouseDiscControls'
import type { FilterState } from './warehouseDiscPresentation'
import { useI18n } from '../i18n'

export function WarehouseWorkbenchHeader({
  discs,
  analyzed,
  targetIdentity,
  discCount,
  excludedDiscCount,
  accountId,
  selectedDiscId,
  filters,
  updateFilters,
  projection,
  runAnalysis,
  calculation,
  calculationCancelled,
  analysisIssue,
  cancelCalculation,
}: {
  discs: readonly DriveDisc[]
  analyzed: readonly DriveDisc[]
  targetIdentity?: string
  discCount: number
  excludedDiscCount: number
  accountId: string
  selectedDiscId: string | null
  filters: FilterState
  updateFilters: (updater: (current: FilterState) => FilterState) => void
  projection: WarehouseActionProjection | null
  calculationCancelled?: boolean
  analysisIssue?: AccountDecisionWorldContextValue['analysisIssue']
  calculation?: AccountDecisionWorldContextValue['calculation']
  cancelCalculation?: () => void
  runAnalysis: () => void
}) {
  const { t } = useI18n()
  const navigate = useNavigate()
  const hasNotice =
    excludedDiscCount > 0 ||
    Boolean(projection?.referenceIssues?.savedPlanIds.length) ||
    Boolean(projection?.referenceIssues?.equipmentNeedsReview)
  return (
    <header className="warehouse-workbench__header">
      <div className="warehouse-workbench__heading">
        <div className="warehouse-workbench__title-copy">
          <div className="warehouse-workbench__title-line">
            <h1>{t('warehouse.title')}</h1>
            <p>
              {projection?.state === 'current'
                ? t('warehouse.header.analyzedCount', { count: projection.actions.length })
                : projection
                  ? t('warehouse.header.staleCount', { count: discCount })
                  : t('warehouse.header.pendingCount', { count: discCount })}
            </p>
          </div>
          {hasNotice ? (
            <p className="warehouse-workbench__notice">
              {excludedDiscCount > 0 &&
                t('warehouse.header.excludedNotice', { count: excludedDiscCount })}
              {Boolean(projection?.referenceIssues?.savedPlanIds.length) && (
                <Link to="/loadouts/team">
                  {' '}
                  {t('warehouse.header.savedPlansReview', {
                    count: projection?.referenceIssues?.savedPlanIds.length ?? 0,
                  })}
                </Link>
              )}
              {projection?.referenceIssues?.equipmentNeedsReview && (
                <Link to="/assets/agents"> {t('warehouse.header.equipmentReview')}</Link>
              )}
            </p>
          ) : null}
        </div>
        <WarehouseActionSummary
          filters={filters}
          updateFilters={updateFilters}
          stale={projection?.state === 'stale'}
          projection={projection}
        />
      </div>
      <div className="warehouse-workbench__actions">
        {projection?.state === 'current' && projection.accountId === accountId && !calculation && (
          <WarehouseGameMarks
            key={JSON.stringify([accountId, projection.runId, projection.fingerprint, filters])}
            accountId={accountId}
            actions={projection.actions}
            filters={filters}
            discs={discs}
            analyzed={analyzed}
            targetIdentity={targetIdentity}
          />
        )}
        <DiscWorkspaceModeSwitch
          mode="analysis"
          onNavigate={(path) =>
            navigate(
              selectedDiscId
                ? `${path}?selected=${encodeURIComponent(selectedDiscId)}&account=${encodeURIComponent(accountId)}`
                : path,
            )
          }
        />
        {calculationCancelled && !calculation ? (
          <span role="status">{t('warehouse.header.cancelled')}</span>
        ) : analysisIssue && !calculation ? (
          <span role="alert">{analysisIssue.message}</span>
        ) : null}
        <WarehouseCalculationStatus
          calculation={calculation}
          cancelCalculation={cancelCalculation}
        />
        {!calculation && (
          <button className="button button--primary" type="button" onClick={runAnalysis}>
            <RefreshCw size={17} /> {t('warehouse.header.reanalyze')}
          </button>
        )}
      </div>
    </header>
  )
}
