import { lazy, Suspense } from 'react'
import { readableSetName, statLabel } from './warehouseFactLabels'
import { statusText, warehouseActionStrengthLabel } from './warehouseDiscPresentation'
import type { displayWarehouseActionProjection } from '../application/warehouseActionContract'
import type { useAccountDecisionWorld } from '../application/accountDecisionWorld'
import { useI18n } from '../i18n'

// Load the full recommendation only alongside the warehouse calculation. The inventory
// can render and take selections without waiting for team-specific retention guidance.
const loadDrawer = () => import('./WarehouseActionDrawer')
const Drawer = lazy(() =>
  loadDrawer().then(({ WarehouseActionDrawer }) => ({ default: WarehouseActionDrawer })),
)
export function prepareWarehouseDrawer() {
  void loadDrawer().catch(() => undefined)
}

type ProjectionActionItem = NonNullable<
  ReturnType<typeof displayWarehouseActionProjection>
>['actions'][number]
type WarehouseData = NonNullable<
  ReturnType<typeof useAccountDecisionWorld>['liveInput']
>['warehouse']
type WarehouseDisc = WarehouseData['discs'][number]

export function WarehouseActionDrawerSection({
  detailItem,
  detailDisc,
  accountId,
  selectedDiscId,
  comparisonId,
  comparisonFact,
  selectedIndex,
  totalRows,
  onMoveSelection,
  onReturnToSelectedDisc,
  onSelectAlternative,
  onReturnToOriginal,
  selectedItem,
  selectedDisc,
  ownedAgentIds,
  discs,
  alternativeRecommendations,
  onReanalyze,
}: {
  detailItem: ProjectionActionItem | null
  detailDisc: WarehouseDisc | null
  accountId: string
  selectedDiscId: string | null | undefined
  comparisonId: string | null
  comparisonFact: WarehouseDisc | null
  selectedIndex: number
  totalRows: number
  onMoveSelection: (offset: number) => void
  onReturnToSelectedDisc: () => void
  onSelectAlternative: (id: string) => void
  onReturnToOriginal: () => void
  selectedItem: ProjectionActionItem | null
  selectedDisc: WarehouseDisc | null
  ownedAgentIds: Set<string>
  discs: WarehouseDisc[]
  alternativeRecommendations: Map<string, { label: string; prioritize: boolean }>
  onReanalyze: () => void
}) {
  const { t } = useI18n()
  if (detailItem && detailDisc) {
    return (
      <Suspense
        fallback={
          <aside className="warehouse-action-drawer warehouse-pending-detail" aria-busy="true">
            <h2 id="warehouse-action-drawer-title" tabIndex={-1}>
              {t('warehouse.pending.drawerTitle', {
                set: readableSetName(detailDisc.setId),
                slot: detailDisc.slot,
              })}
            </h2>
            <p>
              {t('warehouse.pending.drawerMeta', {
                level: detailDisc.level,
                stat: statLabel(detailDisc.mainStat),
              })}
            </p>
            <p>{warehouseActionStrengthLabel(detailItem)}</p>
          </aside>
        }
      >
        <Drawer
          key={`${accountId}:${selectedDiscId}`}
          navigation={
            !comparisonId
              ? {
                  index: selectedIndex,
                  total: totalRows,
                  onPrevious: () => onMoveSelection(-1),
                  onNext: () => onMoveSelection(1),
                }
              : undefined
          }
          onReturnToList={comparisonId ? undefined : onReturnToSelectedDisc}
          onSelectAlternative={onSelectAlternative}
          onReturnToOriginal={comparisonId ? onReturnToOriginal : undefined}
          comparisonOrigin={
            comparisonId && !comparisonFact && selectedItem && selectedDisc
              ? { item: selectedItem, disc: selectedDisc }
              : undefined
          }
          comparisonFact={comparisonFact ?? undefined}
          item={detailItem}
          ownedAgentIds={ownedAgentIds}
          disc={detailDisc}
          discs={discs}
          decisionLabel={warehouseActionStrengthLabel(detailItem)}
          alternativeRecommendations={alternativeRecommendations}
          relations={statusText(detailItem)}
          onReanalyze={onReanalyze}
        />
      </Suspense>
    )
  }

  return (
    <aside className="warehouse-action-drawer warehouse-action-drawer--empty">
      {comparisonId ? (
        <>
          <p role="status">{t('warehouse.drawer.unavailableComparison')}</p>
          <button className="button button--quiet" type="button" onClick={onReturnToOriginal}>
            {t('warehouse.drawer.returnOriginal')}
          </button>
          <button className="button button--primary" type="button" onClick={onReanalyze}>
            {t('warehouse.header.reanalyze')}
          </button>
        </>
      ) : (
        t('warehouse.pending.empty')
      )}
    </aside>
  )
}
