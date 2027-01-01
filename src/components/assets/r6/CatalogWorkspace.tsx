import { useSlidingIndicator } from '../../../motion/useSlidingIndicator'
import { useEffect, useRef, useState } from 'react'
import { CatalogCard, DiscCard, DiscPlanMark } from './Cards'
import { useReconciledSelection } from './state'
import { PlayerSelect } from '../../PlayerSelect'
import type { AssetGoldenProps, CatalogItem, CatalogKind, DiscItem } from './types'
import { preloadSelectedAgentAvatar } from '../../selectedAgentAvatarPreload'
import { DiscWorkspaceModeSwitch } from '../../DiscWorkspaceModeSwitch'
import { DiscBulkDeleteDialog } from './DiscBulkDeleteDialog'
import { CatalogPagination } from './CatalogPagination'
import {
  useCatalogBrowseState,
  useCatalogBrowseScroll,
  useCatalogBrowseSizing,
} from './useCatalogBrowseState'
import { useCatalogPagination } from './useCatalogPagination'
import { useStateTransitionMotion } from '../../../motion/useStateTransitionMotion'
import { usePointerSpotlight } from '../../../motion/usePointerSpotlight'
import type { DiscSortMode } from '../../../domain/discOrdering'
import {
  buildCatalogFilterOptions,
  discWorkspacePath,
  factsLabel,
  getCatalogKindLabel,
  incomingDiscSelection,
  isOwned,
  matchesCatalogSearch,
  showsPlanMark,
  specialtyLabel,
} from './catalogWorkspaceHelpers'
import { sortDiscs } from './catalogWorkspaceDiscOrder'
import { CatalogWorkspaceFilterBar } from './CatalogWorkspaceFilterBar'
import { CatalogWorkspaceEditorAside } from './CatalogWorkspaceEditorAside'
import { useEntityLocalization, useI18n } from '../../../i18n'

const columns: Record<CatalogKind, number> = { agents: 9, wengines: 10, bangboos: 10, discs: 10 }

export function CatalogWorkspace({ props, kind }: { props: AssetGoldenProps; kind: CatalogKind }) {
  const { locale, t } = useI18n()
  const { entityName, driveDiscSetName, displayStatLabel } = useEntityLocalization()
  const browseKey = `assets:${props.accountId}:${kind}`
  const [discSortMode, setDiscSortMode] = useCatalogBrowseState<
    Exclude<DiscSortMode, 'development'>
  >(browseKey, 'sort', 'game')
  const rows = kind === 'discs' ? sortDiscs(props.discs, discSortMode) : props.catalog[kind]
  const ids = rows.map((row) => row.stableId)
  const discSearch = new URLSearchParams(window.location.search)
  const incomingDiscId =
    incomingDiscSelection(kind, props.accountId, window.location.search) ??
    (kind === 'discs' && !discSearch.has('account')
      ? (discSearch.get('selected') ?? undefined)
      : undefined)
  const incomingCatalogId =
    kind !== 'discs' &&
    (!discSearch.has('account') || discSearch.get('account') === props.accountId)
      ? (discSearch.get('selected') ?? undefined)
      : undefined
  const [savedSelection, saveSelection] = useCatalogBrowseState<string | undefined>(
    browseKey,
    'selection',
    undefined,
  )
  const [selectedId, setSelectedId] = useReconciledSelection(
    ids,
    incomingDiscId ?? incomingCatalogId ?? savedSelection ?? props.initialSelection?.[kind],
  )
  useEffect(() => saveSelection(selectedId), [selectedId, saveSelection])
  const [query, setQuery] = useCatalogBrowseState(browseKey, 'query', '')
  const [statusFilter, setStatusFilter] = useCatalogBrowseState(browseKey, 'statusFilter', 'all')
  const [primaryFilter, setPrimaryFilter] = useCatalogBrowseState(browseKey, 'primaryFilter', 'all')
  const [secondaryFilter, setSecondaryFilter] = useCatalogBrowseState(
    browseKey,
    'secondaryFilter',
    'all',
  )
  const [bulk, setBulk] = useState(false)
  const [selectedDiscs, setSelectedDiscs] = useState<Set<string>>(new Set())
  const [pendingDelete, setPendingDelete] = useState<Array<{ stableId: string; revision: string }>>(
    [],
  )
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const editorRef = useRef<HTMLElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const currentSelectedDiscs = new Set([...selectedDiscs].filter((id) => ids.includes(id)))

  const revealEditorOnNarrowScreen = () => {
    if (kind === 'discs') return
    if (typeof window.matchMedia !== 'function' || !window.matchMedia('(max-width: 960px)').matches)
      return
    window.requestAnimationFrame(() => editorRef.current?.scrollIntoView({ block: 'start' }))
  }

  const selectCatalogItem = (item: CatalogItem) => {
    if (kind !== 'agents' || item.stableId === selectedId) {
      setSelectedId(item.stableId)
      revealEditorOnNarrowScreen()
      return
    }
    setSelectedId(item.stableId)
    props.onSelectAgent?.(item.stableId)
    revealEditorOnNarrowScreen()
  }
  useEffect(() => {
    if (kind !== 'agents' || !selectedId) return
    void preloadSelectedAgentAvatar(selectedId, 'assets.editor')
  }, [kind, selectedId])
  const gridRef = useRef<HTMLDivElement>(null)
  const splitRef = useRef<HTMLDivElement>(null)
  useCatalogBrowseSizing(kind, splitRef, gridRef)
  useCatalogBrowseScroll(browseKey, gridRef)
  usePointerSpotlight(gridRef, '.object-card.agent, .object-card.wengine, .object-card.bangboo')
  const deleteDialogRef = useRef<HTMLDialogElement>(null)
  const { statusOptions, primaryFilterOptions, secondaryFilterOptions } = buildCatalogFilterOptions(
    kind,
    rows,
    locale,
  )
  const normalizedQuery = query.trim().toLocaleLowerCase()
  const clearFilters = () => {
    setQuery('')
    setStatusFilter('all')
    setPrimaryFilter('all')
    setSecondaryFilter('all')
  }
  const showSelectedInList = () => {
    clearFilters()
    pagination.reveal(
      rows.findIndex((row) => row.stableId === selectedId),
      JSON.stringify(['', 'all', 'all', 'all', discSortMode]),
    )
    window.requestAnimationFrame(() => {
      const card = gridRef.current?.querySelector<HTMLButtonElement>('[aria-selected="true"]')
      card?.focus()
      card?.scrollIntoView?.({ block: 'nearest' })
    })
  }
  const filtered = rows.filter((row) => {
    const item = row as CatalogItem | DiscItem
    const statusMatches =
      statusFilter === 'all' ||
      (kind === 'discs'
        ? statusFilter === 'unprotected'
          ? (item as DiscItem).protections.every((protection) => protection === 'locked')
          : (item as DiscItem).protections.includes(statusFilter as DiscItem['protections'][number])
        : statusFilter ===
          (isOwned(props, kind, (item as CatalogItem).stableId) ? 'owned' : 'unowned'))
    const primaryMatches =
      primaryFilter === 'all' ||
      primaryFilter ===
        (kind === 'discs' ? (item as DiscItem).set.playerName : (item as CatalogItem).rarity)
    const secondaryMatches =
      kind === 'bangboos' ||
      secondaryFilter === 'all' ||
      secondaryFilter ===
        (kind === 'discs' ? String((item as DiscItem).slot) : (item as CatalogItem).specialty)
    const queryMatches = matchesCatalogSearch(kind, item, normalizedQuery)
    return queryMatches && statusMatches && primaryMatches && secondaryMatches
  })
  const selected = rows.find((row) => row.stableId === selectedId)
  const pagination = useCatalogPagination(
    filtered,
    JSON.stringify([query, statusFilter, primaryFilter, secondaryFilter, discSortMode]),
    selectedId,
    gridRef,
    columns[kind],
    browseKey,
  )
  const showPlanKey =
    kind === 'discs' &&
    !bulk &&
    pagination.visible.some((item) => 'protections' in item && showsPlanMark(item))
  const frameRef = useRef<HTMLSpanElement>(null)
  const visibleIndex = pagination.visible.findIndex((item) => item.stableId === selectedId)
  useSlidingIndicator({
    containerRef: gridRef,
    indicatorRef: frameRef,
    activeSelector: '.object-card[aria-selected="true"]',
    activeKey: bulk ? null : selectedId,
    layoutKey: `${kind}:${visibleIndex}:${pagination.visible.length}`,
    axis: 'both',
    placement: 'selection',
    enabled: !bulk,
  })
  const kindLabel = getCatalogKindLabel(kind, locale)
  const selectedLabel = selected
    ? kind === 'discs'
      ? `${driveDiscSetName((selected as DiscItem).set.stableId, (selected as DiscItem).set.playerName)} · ${t('assets.card.slotFull', { slot: (selected as DiscItem).slot })}`
      : entityName(
          (selected as CatalogItem).entityType,
          (selected as CatalogItem).stableId,
          (selected as CatalogItem).playerName,
        )
    : undefined
  const selectedMeta = selected
    ? kind === 'discs'
      ? `${displayStatLabel((selected as DiscItem).mainStat, { statKey: (selected as DiscItem).mainStatKey })} · ${t('assets.card.levelLabel', { level: (selected as DiscItem).level })}`
      : [
          (selected as CatalogItem).rarity
            ? t('assets.card.rarityRank', { rarity: (selected as CatalogItem).rarity! })
            : null,
          kind === 'bangboos'
            ? t('assets.tabs.bangboos')
            : (selected as CatalogItem).specialty
              ? specialtyLabel((selected as CatalogItem).specialty!, locale)
              : null,
        ]
          .filter(Boolean)
          .join(' · ') || undefined
    : undefined
  useStateTransitionMotion({
    scope: editorRef,
    stateKey: selectedId ?? 'none',
    target: kind === 'discs' ? '.asset-editor-heading--disc' : '[data-motion-state-content]',
    transition: kind === 'discs' ? 'route' : 'content',
  })
  const openDeleteDialog = () => {
    const dialog = deleteDialogRef.current
    if (typeof dialog?.showModal === 'function') dialog.showModal()
    else setDeleteDialogOpen(true)
  }
  const closeDeleteDialog = () => {
    const dialog = deleteDialogRef.current
    if (typeof dialog?.close === 'function') dialog.close()
    else setDeleteDialogOpen(false)
    setPendingDelete([])
  }
  return (
    <>
      <div
        ref={splitRef}
        className={`split ${kind === 'discs' ? 'split--disc-browse' : 'split--catalog-browse'}`}
      >
        <section className="catalog">
          <header className="section-head">
            <div>
              <h1>{kindLabel}</h1>
              <p>
                {props.accountId === 'no-account' && kind === 'agents'
                  ? t('assets.workspace.desc.agentsNoAccount')
                  : {
                      agents: t('assets.workspace.desc.agents'),
                      wengines: t('assets.workspace.desc.wengines'),
                      bangboos: t('assets.workspace.desc.bangboos'),
                      discs: t('assets.workspace.desc.discs'),
                    }[kind]}
              </p>
            </div>
            <div className="section-head__actions">
              {kind === 'discs' ? (
                <>
                  <PlayerSelect
                    aria-label={t('assets.workspace.sort.aria')}
                    value={discSortMode}
                    onChange={(value) =>
                      setDiscSortMode(value as Exclude<DiscSortMode, 'development'>)
                    }
                  >
                    <option value="game">{t('assets.workspace.sort.game')}</option>
                    <option value="catalog">{t('assets.workspace.sort.catalog')}</option>
                    <option value="level">{t('assets.workspace.sort.level')}</option>
                  </PlayerSelect>
                  <DiscWorkspaceModeSwitch
                    mode="inventory"
                    onNavigate={(path) =>
                      props.onPrimaryNavigate(discWorkspacePath(path, selectedId, props.accountId))
                    }
                  />
                </>
              ) : null}
              <div className="catalog-totals">
                {showPlanKey && (
                  <span className="disc-plan-key">
                    <DiscPlanMark />
                    {t('assets.card.protection.planned')}
                  </span>
                )}
                <strong
                  className="count"
                  role="status"
                  aria-label={t('assets.workspace.countAria', {
                    shown: filtered.length,
                    kind: kindLabel,
                    total: rows.length,
                  })}
                >
                  {filtered.length} / {rows.length}
                </strong>
              </div>
            </div>
          </header>
          <CatalogWorkspaceFilterBar
            kind={kind}
            kindLabel={kindLabel}
            searchRef={searchRef}
            query={query}
            onQueryChange={setQuery}
            statusFilter={statusFilter}
            statusOptions={statusOptions}
            onStatusFilterChange={setStatusFilter}
            primaryFilter={primaryFilter}
            primaryFilterOptions={primaryFilterOptions}
            onPrimaryFilterChange={setPrimaryFilter}
            secondaryFilter={secondaryFilter}
            secondaryFilterOptions={secondaryFilterOptions}
            onSecondaryFilterChange={setSecondaryFilter}
          />
          <div
            key={kind}
            ref={gridRef}
            className={`object-grid ${kind}${bulk ? ' bulk' : ''}`}
            role={filtered.length ? 'listbox' : undefined}
            aria-label={
              filtered.length ? t('assets.workspace.listAria', { kind: kindLabel }) : undefined
            }
            aria-multiselectable={(filtered.length > 0 && kind === 'discs' && bulk) || undefined}
            onKeyDown={pagination.move}
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget))
                pagination.setFocusedId(undefined)
            }}
          >
            {filtered.length === 0 && (
              <div className="empty-state" role="status">
                {rows.length ? (
                  <>
                    <p>{t('assets.workspace.emptyFiltered')}</p>
                    <button
                      type="button"
                      className="quiet"
                      onClick={() => {
                        clearFilters()
                        searchRef.current?.focus()
                      }}
                    >
                      {t('assets.workspace.clearFilters')}
                    </button>
                  </>
                ) : kind === 'discs' ? (
                  <>
                    <p>{t('assets.workspace.emptyDiscs')}</p>
                    <div className="workbench-empty-state__actions app-recovery-actions">
                      <button
                        type="button"
                        className="button button--primary"
                        onClick={() => props.onPrimaryNavigate('/system/scanner')}
                      >
                        {t('assets.workspace.emptyDiscsScan')}
                      </button>
                      <button
                        type="button"
                        className="button button--quiet"
                        onClick={() => props.onPrimaryNavigate('/assets/account#restore-backup')}
                      >
                        {t('assets.workspace.emptyDiscsRestore')}
                      </button>
                    </div>
                  </>
                ) : (
                  <p>{t('assets.workspace.emptyGeneric')}</p>
                )}
              </div>
            )}
            {kind === 'discs'
              ? (pagination.visible as DiscItem[]).map((item) => (
                  <DiscCard
                    key={item.stableId}
                    item={item}
                    selected={!bulk && item.stableId === selectedId}
                    bulk={bulk}
                    checked={currentSelectedDiscs.has(item.stableId)}
                    tabIndex={item.stableId === pagination.tabStopId ? 0 : -1}
                    onFocus={() => pagination.setFocusedId(item.stableId)}
                    onSelect={() => {
                      if (bulk)
                        setSelectedDiscs((current) => {
                          const next = new Set(current)
                          if (next.has(item.stableId)) next.delete(item.stableId)
                          else next.add(item.stableId)
                          return next
                        })
                      else {
                        setSelectedId(item.stableId)
                        revealEditorOnNarrowScreen()
                      }
                    }}
                  />
                ))
              : (pagination.visible as CatalogItem[]).map((item) => (
                  <CatalogCard
                    key={item.stableId}
                    kind={kind}
                    item={item}
                    selected={item.stableId === selectedId}
                    facts={factsLabel(props, kind, item.stableId, locale)}
                    tabIndex={item.stableId === pagination.tabStopId ? 0 : -1}
                    onFocus={() => pagination.setFocusedId(item.stableId)}
                    onSelect={() => selectCatalogItem(item)}
                  />
                ))}
            <span ref={frameRef} className="collection-focus" aria-hidden="true" />
          </div>
          <CatalogPagination
            pagination={pagination}
            total={filtered.length}
            actions={
              kind === 'discs' ? (
                <>
                  <button
                    className={bulk ? 'quiet' : 'danger'}
                    onClick={() => {
                      setBulk(!bulk)
                      setSelectedDiscs(new Set())
                    }}
                  >
                    {bulk ? t('assets.workspace.bulkExit') : t('assets.workspace.bulkEnter')}
                  </button>
                  {bulk && (
                    <>
                      <span>
                        {t('assets.workspace.bulkSelected', { count: currentSelectedDiscs.size })}
                      </span>
                      <button
                        className="danger"
                        disabled={currentSelectedDiscs.size === 0}
                        onClick={() => {
                          setPendingDelete(
                            props.discs
                              .filter((disc) => currentSelectedDiscs.has(disc.stableId))
                              .map(({ stableId, revision }) => ({ stableId, revision })),
                          )
                          openDeleteDialog()
                        }}
                      >
                        {t('assets.workspace.bulkDeleteConfirm')}
                      </button>
                    </>
                  )}
                </>
              ) : undefined
            }
          />
        </section>
        <CatalogWorkspaceEditorAside
          editorRef={editorRef}
          kindLabel={kindLabel}
          selectedLabel={selectedLabel}
          selectedMeta={selectedMeta}
          totalRowCount={rows.length}
          selectedId={selectedId}
          selected={selected}
          isPagedVisible={pagination.visible.some((row) => row.stableId === selectedId)}
          isFiltered={filtered.some((row) => row.stableId === selectedId)}
          onShowSelectedInList={showSelectedInList}
          props={props}
          kind={kind}
        />
      </div>
      <DiscBulkDeleteDialog
        dialogRef={deleteDialogRef}
        open={deleteDialogOpen}
        pending={pendingDelete}
        onNativeClose={() => setDeleteDialogOpen(false)}
        onClose={closeDeleteDialog}
        onDelete={props.onDeleteDiscs}
        onDeleted={() => {
          setSelectedDiscs(new Set())
          setBulk(false)
        }}
      />
    </>
  )
}
