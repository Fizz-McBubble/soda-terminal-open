import { discTargetIdentity } from '../accounts/savedDiscTargets'
import { focusDiscList, useRevealLinkedDisc, useWarehouseRowHeight } from './useWarehouseRowHeight'
import { WarehouseInitialReadState } from './WarehouseInitialReadState'
import { WarehousePendingDiscList } from './WarehousePendingDiscList'
import { WarehouseDiscControls } from './WarehouseDiscControls'
import { WarehouseDiscActionList } from './WarehouseDiscActionList'
import { initialFilters, type FilterState } from './warehouseDiscPresentation'
import * as discFilters from './warehouseDiscFilters'
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { useSearchParams, useLocation } from 'react-router-dom'
import { useAccountDecisionWorld } from '../application/accountDecisionWorld'
import { useWarehouseActions } from '../application/useWarehouseActions'
import { deriveAlternativeRecommendations } from './warehouseActionAlternatives'
import { WarehouseErrorState } from './WarehouseErrorState'
import { WarehouseActionDrawerSection } from './WarehouseActionDrawerSection'
import {
  defaultWarehouseActionListOrder,
  projectWarehouseActionListJoin,
} from './warehouseActionListJoin'
import { AccountRequiredState } from '../components/ui/AccountRequiredState'
import { WarehouseEmptyDiscsState } from './WarehouseEmptyDiscsState'
import {
  warehouseActionWindowSize,
} from './warehouseActionListConfig'
import { WarehouseWorkbenchHeader } from './WarehouseWorkbenchHeader'
import '../components/AppEntryState.css'
import { useCatalogBrowseState } from '../components/assets/r6/useCatalogBrowseState'
import { warehousePageActionProjection } from './warehousePageActionProjection'
import { useI18n } from '../i18n'

function warehousePageData(decisionWorld: ReturnType<typeof useAccountDecisionWorld>) {
  if (decisionWorld.liveInput !== undefined) return decisionWorld.liveInput?.warehouse ?? null
  return decisionWorld.run?.input.warehouse ?? null
}

export function WarehouseDiscsPage() {
  const decisionWorld = useAccountDecisionWorld()
  const data = warehousePageData(decisionWorld)
  return (
    <WarehouseDiscsWorkbench
      key={data?.account?.id ?? 'no-account'}
      decisionWorld={decisionWorld}
      data={data}
    />
  )
}

function WarehouseDiscsWorkbench({
  decisionWorld,
  data,
}: {
  decisionWorld: ReturnType<typeof useAccountDecisionWorld>
  data: ReturnType<typeof warehousePageData>
}) {
  const { locale, t } = useI18n()
  const [searchParams] = useSearchParams()
  const returnToDisc = useLocation().state?.warehouseReturn
  const warehouseRead = useWarehouseActions(decisionWorld)
  const browseKey = data?.account ? `warehouse:${data.account.id}` : undefined
  const accountDiscs = data?.discs
  const analysisDiscs = useMemo(
    () => accountDiscs?.filter((disc) => disc.rarity === 'S') ?? [],
    [accountDiscs],
  )
  const [listElement, setListElement] = useState<HTMLElement | null>(null)
  const rowHeight = useWarehouseRowHeight(listElement)
  const projection = useMemo(
    () => warehousePageActionProjection(decisionWorld, analysisDiscs, accountDiscs, warehouseRead.projection),
    [decisionWorld, analysisDiscs, accountDiscs, warehouseRead.projection],
  )
  const alternativeRecommendations = useMemo(() => {
    void locale
    return deriveAlternativeRecommendations(projection)
  }, [locale, projection])
  const [filterState, setFilterState] = useCatalogBrowseState<{
    accountId: string | null
    value: FilterState
  }>(browseKey, 'filters', {
    accountId: null,
    value: initialFilters,
  })
  const [selection, setSelection] = useCatalogBrowseState<{
    accountId: string
    discId: string
  } | null>(browseKey, 'selection', null)
  const [comparison, setComparison] = useCatalogBrowseState<{
    accountId: string
    discId: string
  } | null>(browseKey, 'comparison', null)
  const [scrollTop, setScrollTop] = useCatalogBrowseState(browseKey, 'scroll-top', 0)
  const [repairingApplicationData, setRepairingApplicationData] = useState(false)
  const [retryingRead, setRetryingRead] = useState(false)
  const [readRetryError, setReadRetryError] = useState<string | null>(null)
  const listBodyRef = useRef<HTMLDivElement>(null)
  const listScrollRestored = useRef(false)
  useLayoutEffect(() => {
    const list = listBodyRef.current
    if (!list || listScrollRestored.current) return
    listScrollRestored.current = true
    list.scrollTop = scrollTop
    if (list.scrollTop !== scrollTop) setScrollTop(list.scrollTop)
  }, [projection, scrollTop, setScrollTop])
  const workbenchRef = useRef<HTMLDivElement>(null)
  const detailRequested = useRef(false)
  const stepperFocus = useRef<'previous' | 'next' | null>(null)
  const cardNavigationRequested = useRef(false)
  const originalCardScrollTop = useRef(0)
  const originalAlternativesScrollTop = useRef(0)
  const listFocusRequested = useRef<'return' | 'clear' | null>(null)
  const alternativeFocusRequested = useRef<string | null>(null)
  const focusedPendingDiscIdRef = useRef<string | null>(null)
  const lastAccountIdRef = useRef(data?.account?.id)
  if (lastAccountIdRef.current !== data?.account?.id) {
    lastAccountIdRef.current = data?.account?.id
    focusedPendingDiscIdRef.current = null
  }
  const [navigationRequest, setNavigationRequest] = useState(0)
  useEffect(() => {
    if (stepperFocus.current) {
      const stepper = workbenchRef.current?.querySelector('.warehouse-disc-stepper')
      const button =
        stepper?.querySelector<HTMLButtonElement>(
          `[data-disc-step="${stepperFocus.current}"]:enabled`,
        ) ?? stepper?.querySelector<HTMLButtonElement>('button:enabled')
      stepperFocus.current = null
      button?.focus({ preventScroll: true })
    }
    if (cardNavigationRequested.current) {
      cardNavigationRequested.current = false
      const card = workbenchRef.current?.querySelector<HTMLElement>('.warehouse-action-drawer')
      const factComparison = card?.querySelector<HTMLElement>('[data-fact-comparison]')
      if (factComparison) {
        factComparison.focus({ preventScroll: true })
        factComparison.scrollIntoView({ block: 'nearest', behavior: 'instant' })
      } else {
        if (card) card.scrollTop = 0
        card
          ?.querySelector<HTMLElement>('#warehouse-action-drawer-title')
          ?.focus({ preventScroll: true })
      }
    }
    if (alternativeFocusRequested.current) {
      const id = alternativeFocusRequested.current
      const trigger = workbenchRef.current?.querySelector<HTMLElement>(
        `[data-alternative-id="${CSS.escape(id)}"]`,
      )
      if (trigger) {
        alternativeFocusRequested.current = null
        const card = workbenchRef.current?.querySelector<HTMLElement>('.warehouse-action-drawer')
        if (card) card.scrollTop = originalCardScrollTop.current
        const alternatives = card?.querySelector<HTMLElement>('.warehouse-alternatives')
        if (alternatives) alternatives.scrollTop = originalAlternativesScrollTop.current
        trigger.focus({ preventScroll: true })
        return
      }
    }
    if (detailRequested.current) {
      detailRequested.current = false
      workbenchRef.current
        ?.querySelector<HTMLElement>('#warehouse-action-drawer-title')
        ?.focus({ preventScroll: true })
      workbenchRef.current
        ?.querySelector<HTMLElement>('.warehouse-action-drawer')
        ?.scrollIntoView?.({ block: 'start', behavior: 'instant' })
    }
    focusDiscList(workbenchRef.current, listFocusRequested)
  }, [navigationRequest, selection, scrollTop, comparison, setScrollTop])
  const filters = filterState.accountId === data?.account?.id ? filterState.value : initialFilters
  const visible = useMemo(() => {
    if (!projection) return []
    return projection.actions.filter((item) =>
      discFilters.matchesWarehouseDiscFilters(item, filters),
    )
  }, [filters, projection])
  const actionList = useMemo(
    () =>
      projectWarehouseActionListJoin(visible, analysisDiscs, {
        sortMode: filters.sort,
        ...defaultWarehouseActionListOrder,
      }),
    [analysisDiscs, filters.sort, visible],
  )
  const firstVisible = Math.min(
    Math.max(0, Math.floor(scrollTop / rowHeight) - 4),
    Math.max(0, actionList.rows.length - 1),
  )
  const windowed = actionList.rows.slice(firstVisible, firstVisible + warehouseActionWindowSize)
  const incomingSelection =
    returnToDisc?.accountId === data?.account?.id && typeof returnToDisc?.discId === 'string'
      ? returnToDisc.discId
      : searchParams.get('account') === data?.account?.id
        ? searchParams.get('selected')
        : null
  // A link from a build takes precedence over this account's saved selection.
  // Use the actual disc immediately. Only the analysis-specific filters need a second pass.
  const appliedLink = useRef<{ id: string; pending: boolean } | null>(null)
  useLayoutEffect(() => {
    if (!incomingSelection || !data?.account) {
      appliedLink.current = null
      return
    }
    const alreadySelected = appliedLink.current?.id === incomingSelection
    if (alreadySelected && (!appliedLink.current?.pending || !projection)) return

    const action = projection?.actions.find((item) => item.disc.id === incomingSelection)
    const disc = projection
      ? action?.disc
      : analysisDiscs.find((item) => item.id === incomingSelection)
    if (!disc) return
    const matches = action
      ? discFilters.matchesWarehouseDiscFilters(action, filters)
      : discFilters.matchesDiscFacts(disc, filters)
    if (!matches) setFilterState({ accountId: data.account.id, value: initialFilters })
    if (!alreadySelected) {
      setComparison(null)
      setSelection({ accountId: data.account.id, discId: incomingSelection })
    }
    appliedLink.current = { id: incomingSelection, pending: !projection }
  }, [
    incomingSelection,
    data?.account,
    analysisDiscs,
    setSelection,
    projection,
    filters,
    setFilterState,
    setComparison,
  ])
  const selectedId =
    selection && selection.accountId === data?.account?.id ? selection.discId : incomingSelection
  const selectedRow =
    actionList.rows.find((row) => row.item.disc.id === selectedId) ?? actionList.rows[0] ?? null
  const selectedItem = selectedRow?.item ?? null
  const selectedDisc = selectedRow?.disc ?? null
  const comparedDisc =
    comparison && comparison.accountId === data?.account?.id
      ? (analysisDiscs.find((disc) => disc.id === comparison.discId) ?? null)
      : null
  const comparisonId = comparedDisc?.id ?? null
  const comparedAction = comparedDisc
    ? projection?.actions.find((item) => item.disc.id === comparedDisc.id)
    : undefined
  const detailItem = comparedAction ?? selectedItem
  const detailDisc = comparedAction ? comparedDisc : selectedDisc
  const comparisonFact = comparedAction ? null : comparedDisc
  const compatibleAgentIds = useMemo(
    () => [...new Set(projection?.actions.flatMap((item) => item.compatibleAgentIds) ?? [])],
    [projection],
  )
  const ownedAgentIds = new Set(
    data?.roster.agents.filter((agent) => agent.owned).map((agent) => agent.agentId),
  )
  const selectedIndex = actionList.rows.findIndex((row) => row.disc.id === selectedDisc?.id)
  useRevealLinkedDisc(
    listBodyRef,
    incomingSelection,
    selectedDisc?.id === incomingSelection ? selectedIndex : -1,
    rowHeight,
    setScrollTop,
  )
  function moveSelection(offset: number) {
    const row = actionList.rows[selectedIndex + offset]
    if (!row) return
    stepperFocus.current = offset > 0 ? 'next' : 'previous'
    selectDisc(row.disc.id, false)
    const nextTop = (selectedIndex + offset) * rowHeight
    const list = listBodyRef.current
    if (
      list &&
      (nextTop < list.scrollTop || nextTop + rowHeight > list.scrollTop + list.clientHeight)
    ) {
      list.scrollTop = nextTop
      setScrollTop(nextTop)
    }
  }
  function updateFilters(updater: (current: FilterState) => FilterState) {
    const accountId = data?.account?.id
    if (!accountId) return
    if (appliedLink.current) appliedLink.current.pending = false
    focusedPendingDiscIdRef.current = null
    setFilterState({ accountId, value: updater(filters) })
    setComparison(null)
    setScrollTop(0)
    if (typeof listBodyRef.current?.scrollTo === 'function')
      listBodyRef.current.scrollTo({ top: 0 })
    else if (listBodyRef.current) listBodyRef.current.scrollTop = 0
  }
  function selectDisc(id: string, openDetail = true) {
    if (!data?.account) return
    if (appliedLink.current) appliedLink.current.pending = false
    setComparison(null)
    setSelection({ accountId: data.account.id, discId: id })
    const gridColumns = workbenchRef.current
      ? window
          .getComputedStyle(workbenchRef.current)
          .gridTemplateColumns.trim()
          .split(/\s+/)
          .filter(Boolean)
      : []
    const isStackedLayout =
      window.matchMedia?.('(max-width: 760px)').matches || gridColumns.length === 1
    if (openDetail && isStackedLayout) {
      detailRequested.current = true
      setNavigationRequest((request) => request + 1)
    }
  }
  function showAlternative(id: string) {
    if (!data?.account) return
    if (!comparisonId) {
      originalCardScrollTop.current =
        workbenchRef.current?.querySelector<HTMLElement>('.warehouse-action-drawer')?.scrollTop ?? 0
      originalAlternativesScrollTop.current =
        workbenchRef.current?.querySelector<HTMLElement>('.warehouse-alternatives')?.scrollTop ?? 0
    }
    if (!comparisonId && selectedItem)
      setSelection({ accountId: data.account.id, discId: selectedItem.disc.id })
    setComparison({ accountId: data.account.id, discId: id })
    cardNavigationRequested.current = true
    setNavigationRequest((request) => request + 1)
  }
  function returnToOriginal() {
    if (comparisonId) alternativeFocusRequested.current = comparisonId
    setComparison(null)
    setNavigationRequest((request) => request + 1)
  }
  function returnToSelectedDisc() {
    const index = actionList.rows.findIndex((row) => row.item.disc.id === selectedItem?.disc.id)
    if (index < 0 || !listBodyRef.current) return
    if (!listBodyRef.current.querySelector('button[aria-pressed="true"]')) {
      const nextScrollTop = index * rowHeight
      listBodyRef.current.scrollTop = nextScrollTop
      setScrollTop(nextScrollTop)
    }
    listFocusRequested.current = 'return'
    setNavigationRequest((request) => request + 1)
  }

  async function runAnalysis() {
    const retryCurrent = decisionWorld.status === 'current' && !warehouseRead.projection
    if (retryCurrent && warehouseRead.retry()) return
    await decisionWorld.refresh()
  }
  async function retryWarehouseRead() {
    setRetryingRead(true)
    setReadRetryError(null)
    try {
      await decisionWorld.refresh()
    } catch {
      setReadRetryError(t('warehouse.retryError'))
    } finally {
      setRetryingRead(false)
    }
  }
  async function repairApplicationData() {
    setRepairingApplicationData(true)
    try {
      await decisionWorld.repairApplicationData()
    } finally {
      setRepairingApplicationData(false)
    }
  }
  if (decisionWorld.status === 'loading' && !data)
    return <WarehouseInitialReadState decisionWorld={decisionWorld} runAnalysis={runAnalysis} />
  if (decisionWorld.status === 'error')
    return (
      <WarehouseErrorState
        decisionWorld={decisionWorld}
        repairingApplicationData={repairingApplicationData}
        retryingRead={retryingRead}
        readRetryError={readRetryError}
        onRepairApplicationData={() => void repairApplicationData()}
        onRetryWarehouseRead={() => void retryWarehouseRead()}
      />
    )
  if (!data?.account || !data.roster)
    return <AccountRequiredState title={t('accountRequired.title')} />
  const latestInput = decisionWorld.liveInput ?? decisionWorld.run?.input
  const currentInput = latestInput?.warehouse.accountId === data.account.id ? latestInput : null
  const excludedDiscCount = data.discs.length - analysisDiscs.length
  if (analysisDiscs.length === 0)
    return <WarehouseEmptyDiscsState excludedDiscCount={excludedDiscCount} />
  const filterResult = discFilters.hasWarehouseDiscFilters(filters, Boolean(projection))
    ? {
        total: projection?.actions.length ?? analysisDiscs.length,
        clear(visibleDiscId?: string) {
          if (!selectedId && visibleDiscId) selectDisc(visibleDiscId, false)
          listFocusRequested.current = 'clear'
          setNavigationRequest((request) => request + 1)
          updateFilters(discFilters.clearWarehouseDiscFilters)
        },
      }
    : undefined
  return (
    <div
      className="warehouse-workbench"
      ref={workbenchRef}
      style={{ '--warehouse-row-height': `${rowHeight}px` } as CSSProperties}
    >
      <WarehouseWorkbenchHeader
        discs={data.discs}
        analyzed={decisionWorld.run?.input.warehouse.discs ?? []}
        targetIdentity={
          decisionWorld.run
            ? discTargetIdentity(
                decisionWorld.run.input.warehouse.roster,
                decisionWorld.run.input.drafts,
              )
            : undefined
        }
        discCount={analysisDiscs.length}
        excludedDiscCount={excludedDiscCount}
        accountId={data.account.id}
        selectedDiscId={selectedDisc?.id ?? selectedId ?? null}
        filters={filters}
        updateFilters={updateFilters}
        projection={projection}
        runAnalysis={runAnalysis}
        calculation={decisionWorld.calculation ?? warehouseRead.calculation}
        calculationCancelled={decisionWorld.calculationCancelled || warehouseRead.cancelled}
        analysisIssue={
          decisionWorld.analysisIssue ??
          (warehouseRead.error
            ? { kind: 'calculation_failed', message: warehouseRead.error }
            : null)
        }
        cancelCalculation={
          warehouseRead.calculation ? warehouseRead.cancel : decisionWorld.cancelCalculation
        }
      />
      <WarehouseDiscControls
        filters={filters}
        updateFilters={updateFilters}
        discs={analysisDiscs}
        compatibleAgentIds={compatibleAgentIds}
        ownedAgentIds={ownedAgentIds}
        projection={projection}
      />
      {!projection ? (
        <WarehousePendingDiscList
          listRef={setListElement}
          key={`${data.account.id}:${filters.setId}:${filters.slot}:${filters.mainStat}:${filters.level}:${filters.sort}`}
          discs={analysisDiscs}
          agents={data.roster.agents}
          filters={filters}
          filterResult={filterResult}
          selectedId={selectedId}
          drafts={currentInput?.drafts}
          activePlanIds={Object.values(currentInput?.activePlanIds ?? {}).filter(
            (id): id is string => typeof id === 'string',
          )}
          incomingId={incomingSelection}
          selectDisc={selectDisc}
          rowHeight={rowHeight}
          initialScrollTop={scrollTop}
          onScrollTop={setScrollTop}
          onFocusDisc={(id) => {
            focusedPendingDiscIdRef.current = id
          }}
        />
      ) : (
        <div className="warehouse-action-workspace">
          <WarehouseDiscActionList
            listRef={setListElement}
            actionList={actionList}
            filterResult={filterResult}
            listBodyRef={listBodyRef}
            setScrollTop={setScrollTop}
            rowHeight={rowHeight}
            firstVisible={firstVisible}
            windowed={windowed}
            selectedItem={selectedItem}
            discs={analysisDiscs}
            selectDisc={selectDisc}
            selectionNotice={
              selectedId && selectedRow && selectedRow.disc.id !== selectedId
                ? t('warehouse.selectionNotice')
                : undefined
            }
            initialFocusDiscId={focusedPendingDiscIdRef.current}
            onInitialFocusConsumed={() => {
              focusedPendingDiscIdRef.current = null
            }}
          />
          <WarehouseActionDrawerSection
            detailItem={detailItem}
            detailDisc={detailDisc}
            accountId={data.account.id}
            selectedDiscId={selectedDisc?.id}
            comparisonId={comparisonId}
            comparisonFact={comparisonFact}
            selectedIndex={selectedIndex}
            totalRows={actionList.rows.length}
            onMoveSelection={moveSelection}
            onReturnToSelectedDisc={returnToSelectedDisc}
            onSelectAlternative={showAlternative}
            onReturnToOriginal={returnToOriginal}
            selectedItem={selectedItem}
            selectedDisc={selectedDisc}
            ownedAgentIds={ownedAgentIds}
            discs={analysisDiscs}
            alternativeRecommendations={alternativeRecommendations}
            onReanalyze={runAnalysis}
          />
        </div>
      )}
    </div>
  )
}
