import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { teamBangbooPreview } from './teamBangbooPreview'
import { playerFacingBangbooLabel } from '../application/playerFacingLabels'
import { projectLiveTeamFavorites } from './teamLoadoutI18n'
import { TeamCompletionCandidates, TeamPreview } from './TeamLoadoutOverviewParts'
import type {
  TeamLoadoutOverviewGroup,
  TeamLoadoutOverviewFamily,
  TeamLoadoutOverviewItem,
  TeamLoadoutOverviewModel,
  TeamLoadoutVisibleAnswer,
} from './teamLoadoutOverviewTypes'
import './team-loadout-overview.css'
import { WorkbenchEmptyState } from '../components/AppEntryState'
import { normalizeVisibleDecisionLines } from './teamLoadoutVisibleDecisionText'
import './team-loadout-overview.distill.css'
import {
  searchRecommendedFamilies,
  teamMemberFilter,
  orderVisibleFamilies,
  rebuildVisibleFamily,
} from './teamVisibleFamilyPresentation'
import { TeamGroup } from './TeamLoadoutRecommendationGroup'
import {
  selectRecommendationFamilies,
  visibleRecommendationFamilies,
} from './teamRecommendationVisibility'
import {
  filterTeamFamiliesByOutputSystem,
  normalizeTeamOutputSystemFilter,
  teamOutputSystemOptionsForFamilies,
  type TeamOutputSystemFilter,
} from './teamOutputSystemFilter'

import { TEAM_RECOMMENDATION_PAGE_SIZE } from './TeamLoadoutPagination'
import { useI18n } from '../i18n'

export type TeamLoadoutOverviewUiState = {
  selectedId: string | null
  recommendedQuery: string
  onlyFavorites: boolean
  activeVariants: Record<string, string>
  selectedBangboos?: Record<string, string>
  recommendedPage: number
  outputSystem?: TeamOutputSystemFilter
}

export type TeamLoadoutOverviewProps = {
  scopeActions?: ReactNode
  answer: TeamLoadoutVisibleAnswer
  coverage: TeamLoadoutOverviewModel['coverage']
  groups: TeamLoadoutOverviewGroup[]
  favoriteAgentIds?: readonly string[]
  selectedId: string | null
  preparingItemId?: string | null
  preparationError?: { itemId: string; message: string } | null
  contextNote: string | null
  onSelect: (id: string) => void
  onPreviewSelectionChange?: () => void
  onPrimaryAction: (
    item: TeamLoadoutOverviewItem,
    bangboo?: { bangbooId: string; stars: 1 | 2 | 3 | 4 | 5 },
  ) => void
  onDeleteSaved?: (item: TeamLoadoutOverviewItem) => void
  onEmptyAction?: () => void
  recommendationBlock?: { reasons: readonly string[] }
  analysisStale?: boolean
  onReanalyze?: () => void
  restrictedByHardConstraints?: boolean
  initialUiState?: TeamLoadoutOverviewUiState
  onUiStateChange?: (state: TeamLoadoutOverviewUiState) => void
  bangbooStarsById?: Readonly<Record<string, 1 | 2 | 3 | 4 | 5>>
}

export function TeamLoadoutOverview({
  scopeActions,
  answer: sourceAnswer,
  coverage,
  groups: analysisGroups,
  favoriteAgentIds,
  selectedId,
  preparingItemId,
  preparationError,
  contextNote: sourceContextNote,
  onSelect,
  onPreviewSelectionChange,
  onPrimaryAction,
  onDeleteSaved,
  onEmptyAction,
  recommendationBlock,
  analysisStale = false,
  onReanalyze,
  restrictedByHardConstraints = false,
  initialUiState,
  onUiStateChange,
  bangbooStarsById,
}: TeamLoadoutOverviewProps) {
  const { locale, t } = useI18n()
  const recommendationsBlocked = Boolean(recommendationBlock)
  const blockedReason = useMemo(
    () =>
      normalizeVisibleDecisionLines(recommendationBlock?.reasons, 'answer').join('；') ||
      t('teams.blockedFallback'),
    [recommendationBlock, t],
  )
  const { answer, contextNote } = useMemo(() => {
    return {
      answer: {
        ...sourceAnswer,
        summary: normalizeVisibleDecisionLines([sourceAnswer.summary], 'answer').join('；'),
        blockers: normalizeVisibleDecisionLines(sourceAnswer.blockers, 'answer'),
      },
      contextNote: sourceContextNote
        ? normalizeVisibleDecisionLines([sourceContextNote], 'answer').join('；')
        : null,
    }
  }, [sourceAnswer, sourceContextNote])
  const groups = useMemo(
    () =>
      projectLiveTeamFavorites(analysisGroups, favoriteAgentIds, locale, recommendationsBlocked),
    [analysisGroups, favoriteAgentIds, locale, recommendationsBlocked],
  )
  const motionScope = useRef<HTMLElement>(null)
  const previewRequested = useRef(false)
  const [previewRequest, setPreviewRequest] = useState(0)
  const showPreview = useCallback(() => {
    const heading = motionScope.current?.querySelector<HTMLElement>('#f5v-box-team-preview-title')
    heading?.focus({ preventScroll: true })
    motionScope.current
      ?.querySelector<HTMLElement>('.f5v-box-team-preview')
      ?.scrollIntoView?.({ block: 'start', behavior: 'instant' })
  }, [])
  const selectTeam = useCallback(
    (id: string) => {
      onSelect(id)
      const workspace = motionScope.current?.querySelector<HTMLElement>(
        '.f5v-box-team-overview__workspace',
      )
      const columns = workspace ? getComputedStyle(workspace).gridTemplateColumns.trim() : ''
      const stacked =
        columns !== '' && columns !== 'none' && columns.split(' ').filter(Boolean).length === 1
      if (stacked || window.matchMedia?.('(max-width: 980px)').matches) {
        previewRequested.current = true
        setPreviewRequest((request) => request + 1)
      }
    },
    [onSelect],
  )
  const returnToSelectedTeam = useCallback(() => {
    const row = motionScope.current?.querySelector<HTMLElement>(
      '.f5v-box-team-list .f5v-box-team-row[aria-pressed="true"]',
    )
    const target = row ?? motionScope.current?.querySelector<HTMLElement>('input[type="search"]')
    target?.focus({ preventScroll: true })
    target?.scrollIntoView({ block: 'center', behavior: 'instant' })
  }, [])
  useEffect(() => {
    if (!previewRequested.current) return
    previewRequested.current = false
    showPreview()
  }, [previewRequest, selectedId, showPreview])
  const [recommendedQuery, setRecommendedQuery] = useState(initialUiState?.recommendedQuery ?? '')
  const [onlyFavorites, setOnlyFavorites] = useState(initialUiState?.onlyFavorites ?? false)
  const [outputSystem, setOutputSystem] = useState<TeamOutputSystemFilter>(() =>
    normalizeTeamOutputSystemFilter(initialUiState?.outputSystem),
  )
  const [activeVariants, setActiveVariants] = useState<Record<string, string>>(
    initialUiState?.activeVariants ?? {},
  )
  const [selectedBangboos, setSelectedBangboos] = useState<Record<string, string>>(
    initialUiState?.selectedBangboos ?? {},
  )
  const [recommendedPage, setRecommendedPage] = useState(initialUiState?.recommendedPage ?? 1)
  const updateRecommendedQuery = useCallback(
    (query: string) => {
      onPreviewSelectionChange?.()
      setRecommendedQuery(query)
      setRecommendedPage(1)
    },
    [onPreviewSelectionChange],
  )
  const updateOnlyFavorites = useCallback(
    (checked: boolean) => {
      onPreviewSelectionChange?.()
      setOnlyFavorites(checked)
      setRecommendedPage(1)
    },
    [onPreviewSelectionChange],
  )
  const updateOutputSystem = useCallback(
    (value: TeamOutputSystemFilter) => {
      onPreviewSelectionChange?.()
      setOutputSystem(value)
      setRecommendedPage(1)
    },
    [onPreviewSelectionChange],
  )
  const families = useMemo(
    () => groups.flatMap((group) => [...group.items, ...(group.referenceItems ?? [])]),
    [groups],
  )
  const hasRecommendedTeams = useMemo(
    () => groups.some((group) => group.kind === 'recommended' && group.items.length > 0),
    [groups],
  )
  const completionOnlyGroups = useMemo(
    () =>
      groups.filter(
        (group) => group.items.length === 0 && (group.completionCandidates?.length ?? 0) > 0,
      ),
    [groups],
  )
  const recommendedGroup = useMemo(
    () => groups.find((group) => group.kind === 'recommended'),
    [groups],
  )
  const recommendedSourceFamilies = useMemo(() => {
    // Reference items are filtered views of the same source families. Keep
    // the complete first view when search makes both scopes visible.
    const byId = new Map<string, TeamLoadoutOverviewFamily>()
    for (const family of [
      ...(recommendedGroup?.items ?? []),
      ...(recommendedGroup?.referenceItems ?? []),
    ]) {
      if (!byId.has(family.id)) byId.set(family.id, family)
    }
    return [...byId.values()]
  }, [recommendedGroup])
  const favoriteFilteredItems = useMemo(
    () =>
      recommendedSourceFamilies.flatMap((family) => {
        if (!onlyFavorites) return [family]
        const variants = family.variants.filter((variant) => variant.favoriteMatchCount > 0)
        return variants.length ? [rebuildVisibleFamily(family, variants)] : []
      }),
    [onlyFavorites, recommendedSourceFamilies],
  )
  const matchesMembers = useMemo(() => teamMemberFilter(recommendedQuery), [recommendedQuery])
  const recommendedMatchingItems = useMemo(
    () => searchRecommendedFamilies(favoriteFilteredItems, recommendedQuery, matchesMembers),
    [favoriteFilteredItems, recommendedQuery, matchesMembers],
  )
  const outputSystemOptions = useMemo(() => {
    void locale
    return teamOutputSystemOptionsForFamilies(
      selectRecommendationFamilies(recommendedSourceFamilies, false),
    )
  }, [locale, recommendedSourceFamilies])
  const visibleRecommendationItems = useMemo(
    () =>
      visibleRecommendationFamilies(
        recommendedMatchingItems,
        false,
        Boolean(recommendedQuery.trim()),
      ),
    [recommendedMatchingItems, recommendedQuery],
  )
  const orderedRecommendationItems = useMemo(
    () =>
      Object.keys(activeVariants).length === 0
        ? filterTeamFamiliesByOutputSystem(visibleRecommendationItems, outputSystem)
        : orderVisibleFamilies(
            filterTeamFamiliesByOutputSystem(visibleRecommendationItems, outputSystem),
            activeVariants,
          ),
    [activeVariants, outputSystem, visibleRecommendationItems],
  )
  const recommendationOrdinalById = useMemo(
    () => new Map(orderedRecommendationItems.map((family, index) => [family.id, index + 1])),
    [orderedRecommendationItems],
  )
  const recommendedTeamCount = orderedRecommendationItems.reduce(
    (count, family) => count + family.variants.length,
    0,
  )
  const recommendedPageCount = Math.max(
    1,
    Math.ceil(orderedRecommendationItems.length / TEAM_RECOMMENDATION_PAGE_SIZE),
  )
  const currentRecommendedPage = Math.min(recommendedPage, recommendedPageCount)
  const recommendationPageStart = (currentRecommendedPage - 1) * TEAM_RECOMMENDATION_PAGE_SIZE
  const recommendationItemsForDisplay = useMemo(
    () =>
      orderedRecommendationItems.slice(
        recommendationPageStart,
        recommendationPageStart + TEAM_RECOMMENDATION_PAGE_SIZE,
      ),
    [orderedRecommendationItems, recommendationPageStart],
  )
  // Project portraits on the visible page only. Keep original analysis objects for
  // ranking, selection, and equipment requests, even after a manual Bangboo pick.
  const listItems = useMemo(
    () =>
      recommendationItemsForDisplay.map((family) => ({
        ...family,
        variants: family.variants.map((item) => {
          const id = teamBangbooPreview(item, bangbooStarsById).selectedId(
            selectedBangboos[item.id],
          )
          if (!id || id === item.bangbooId) return item
          return { ...item, bangbooId: id, bangbooLabel: playerFacingBangbooLabel(id) }
        }),
      })),
    [recommendationItemsForDisplay, bangbooStarsById, selectedBangboos],
  )
  const visibleGroups = useMemo(
    () =>
      groups.flatMap((group) => {
        if (group.kind === 'recommended') return [{ ...group, items: listItems }]
        if (!matchesMembers || group.kind !== 'development' || !hasRecommendedTeams) return [group]
        const items = searchRecommendedFamilies(group.items, recommendedQuery, matchesMembers)
        const completionCandidates = group.completionCandidates?.filter((c) =>
          matchesMembers(c.memberIds),
        )
        return items.length || completionCandidates?.length
          ? [{ ...group, items, completionCandidates }]
          : []
      }),
    [groups, listItems, matchesMembers, recommendedQuery, hasRecommendedTeams],
  )
  const selectableFamilies = useMemo(
    () => [
      ...orderedRecommendationItems,
      ...visibleGroups
        .filter((group) => group.kind !== 'recommended')
        .flatMap((group) => group.items),
    ],
    [visibleGroups, orderedRecommendationItems],
  )
  const selected = useMemo(
    () =>
      selectableFamilies.find((family) => family.id === selectedId) ??
      orderedRecommendationItems[0] ??
      (recommendationsBlocked ||
      (!onlyFavorites && !recommendedQuery.trim() && outputSystem === 'all')
        ? selectableFamilies[0]
        : null) ??
      null,
    [
      onlyFavorites,
      orderedRecommendationItems,
      outputSystem,
      recommendedQuery,
      recommendationsBlocked,
      selectableFamilies,
      selectedId,
    ],
  )
  const selectedRecommendationOrdinal =
    outputSystem !== 'all' && selected ? (recommendationOrdinalById.get(selected.id) ?? null) : null
  const selectedVariantTeamId = selected?.id
  const visibleVariantId =
    selected?.variants.find((variant) => variant.id === activeVariants[selectedVariantTeamId ?? ''])
      ?.id ?? selected?.variants[0]?.id
  const previewIdentity = `${selected?.id ?? ''}:${visibleVariantId ?? ''}`
  const previousPreviewIdentity = useRef(previewIdentity)
  useLayoutEffect(() => {
    if (previousPreviewIdentity.current !== previewIdentity) onPreviewSelectionChange?.()
    previousPreviewIdentity.current = previewIdentity
  }, [previewIdentity, onPreviewSelectionChange])
  const updateSelectedVariant = useCallback(
    (familyId: string, variantId: string) => {
      const next = { ...activeVariants, [familyId]: variantId }
      onPreviewSelectionChange?.()
      onSelect(familyId)
      setActiveVariants(next)
      if (recommendedPageCount > 1) {
        const options = filterTeamFamiliesByOutputSystem(visibleRecommendationItems, outputSystem)
        const rank = orderVisibleFamilies(options, next).findIndex(
          (family) => family.id === familyId,
        )
        if (rank >= 0) setRecommendedPage(Math.floor(rank / TEAM_RECOMMENDATION_PAGE_SIZE) + 1)
      }
    },
    [
      activeVariants,
      onPreviewSelectionChange,
      onSelect,
      recommendedPageCount,
      visibleRecommendationItems,
      outputSystem,
    ],
  )
  const selectBangboo = useCallback(
    (variantId: string, bangbooId: string) => {
      onPreviewSelectionChange?.()
      setSelectedBangboos((current) => ({ ...current, [variantId]: bangbooId }))
    },
    [onPreviewSelectionChange],
  )
  useLayoutEffect(() => {
    onUiStateChange?.({
      selectedId: selected?.id ?? null,
      recommendedQuery,
      onlyFavorites,
      outputSystem,
      activeVariants,
      selectedBangboos,
      recommendedPage: currentRecommendedPage,
    })
  }, [
    selected?.id,
    recommendedQuery,
    onlyFavorites,
    outputSystem,
    activeVariants,
    selectedBangboos,
    currentRecommendedPage,
    onUiStateChange,
  ])
  const selectedPreview = useMemo(
    () =>
      selected ? (
        <TeamPreview
          family={selected}
          activeVariantId={activeVariants[selected.id] ?? selected.variants[0]?.id}
          selectedBangboos={selectedBangboos}
          onSelectBangboo={selectBangboo}
          onPrimaryAction={onPrimaryAction}
          preparingItemId={preparingItemId}
          preparationError={preparationError}
          onReturnToList={returnToSelectedTeam}
          recommendationOrdinal={selectedRecommendationOrdinal}
          analysisStale={analysisStale}
          bangbooStarsById={bangbooStarsById}
        />
      ) : null,
    [
      activeVariants,
      analysisStale,
      bangbooStarsById,
      onPrimaryAction,
      preparationError,
      preparingItemId,
      returnToSelectedTeam,
      selected,
      selectedRecommendationOrdinal,
      selectedBangboos,
      selectBangboo,
    ],
  )
  const analysisActions = useMemo(
    () =>
      (analysisStale || recommendationsBlocked) && onReanalyze ? (
        <div
          className="f5v-box-team-run-state"
          role="status"
          aria-label={
            recommendationsBlocked ? t('teams.runStateBlockedAria') : t('teams.runStateStaleAria')
          }
        >
          <button
            type="button"
            onClick={onReanalyze}
            title={
              recommendationsBlocked
                ? t('teams.reanalyzeTitleBlocked')
                : t('teams.reanalyzeTitleStale')
            }
          >
            {t('teams.reanalyzeButton')}
          </button>
        </div>
      ) : null,
    [analysisStale, onReanalyze, recommendationsBlocked, t],
  )

  if (!families.length && !completionOnlyGroups.length) {
    const blocker = answer.blockers.find((text) => text !== answer.summary)
    const summary = coverage.available ? answer.summary : t('teams.emptyPendingData')
    const description = [
      ...new Set(
        [
          ...(recommendationsBlocked ? [blockedReason] : [summary, blocker]),
          contextNote,
          analysisStale ? t('teams.emptyStaleSuffix') : null,
        ].filter((text): text is string => Boolean(text)),
      ),
    ].join(' ')
    return (
      <WorkbenchEmptyState
        title={recommendationsBlocked ? t('teams.emptyBlockedTitle') : t('teams.emptyTitle')}
        description={description}
        action={
          <>
            {onEmptyAction && !recommendationsBlocked ? (
              <button className="button button--primary" type="button" onClick={onEmptyAction}>
                {t('teams.emptyGoAssets')}
              </button>
            ) : null}
            {(analysisStale || recommendationsBlocked) && onReanalyze ? (
              <button className="button" type="button" onClick={onReanalyze}>
                {t('teams.reanalyzeButton')}
              </button>
            ) : null}
          </>
        }
      >
        {scopeActions}
      </WorkbenchEmptyState>
    )
  }

  return (
    <section className="f5v-box-team-overview" ref={motionScope}>
      <h1 className="f5v-box-team-page-title" tabIndex={-1}>
        {t('teams.pageTitle')}
      </h1>
      {!hasRecommendedTeams && families.length ? (
        <div className="f5v-box-team-overview__scope-actions">
          {scopeActions}
          {analysisActions}
        </div>
      ) : null}
      {recommendationsBlocked || answer.blockers.length || contextNote || !hasRecommendedTeams ? (
        <header className="f5v-box-team-overview__notice">
          {recommendationsBlocked ? (
            <p role="status">{blockedReason}</p>
          ) : (
            <>
              {!hasRecommendedTeams ? <p role="status">{answer.summary}</p> : null}
              {answer.blockers.length ? <p role="status">{answer.blockers[0]}</p> : null}
            </>
          )}
          {contextNote && contextNote !== blockedReason ? <p>{contextNote}</p> : null}
        </header>
      ) : null}

      {selected && restrictedByHardConstraints && !recommendationsBlocked ? (
        <section className="f5v-box-team-restricted-directions">
          <div>
            <h2>{t('teams.restrictedTitle')}</h2>
            <p>{t('teams.restrictedDesc')}</p>
          </div>
          <div className="f5v-box-team-overview__workspace">
            <div className="f5v-box-team-list" aria-label={t('teams.restrictedListAria')}>
              {groups
                .filter((group) => group.kind === 'development' || group.kind === 'saved')
                .map((group) => (
                  <TeamGroup
                    key={group.kind}
                    group={group}
                    selectedId={selected.id}
                    activeVariants={activeVariants}
                    onVariantSelect={updateSelectedVariant}
                    onSelect={onSelect}
                    onDeleteSaved={onDeleteSaved}
                  />
                ))}
            </div>
            {selectedPreview}
          </div>
        </section>
      ) : families.length ? (
        <div className="f5v-box-team-overview__workspace">
          <div className="f5v-box-team-list" aria-label={t('teams.listAria')}>
            <button
              className="button button--quiet f5v-box-team-mobile-navigation"
              type="button"
              onClick={showPreview}
            >
              {t('teams.viewSelected')}
            </button>
            {visibleGroups.map((group) => (
              <TeamGroup
                key={group.kind}
                group={group}
                scopeActions={scopeActions}
                analysisActions={analysisActions}
                selectedId={selected?.id ?? ''}
                activeVariants={activeVariants}
                onVariantSelect={updateSelectedVariant}
                onSelect={selectTeam}
                onDeleteSaved={onDeleteSaved}
                recommendedQuery={recommendedQuery}
                onRecommendedQueryChange={updateRecommendedQuery}
                onlyFavorites={onlyFavorites}
                onOnlyFavoritesChange={updateOnlyFavorites}
                outputSystem={outputSystem}
                outputSystemOptions={outputSystemOptions}
                onOutputSystemChange={updateOutputSystem}
                recommendationOrdinalById={recommendationOrdinalById}
                showRecommendationOrdinal={outputSystem !== 'all'}
                recommendedTeamCount={recommendedTeamCount}
                recommendedFamilyCount={orderedRecommendationItems.length}
                recommendedPage={currentRecommendedPage}
                recommendedPageCount={recommendedPageCount}
                onRecommendedPageChange={setRecommendedPage}
              />
            ))}
          </div>
          {selectedPreview}
        </div>
      ) : completionOnlyGroups.length ? (
        <section className="f5v-box-team-completion-only" role="status">
          <h2>{t('teams.completionOnlyTitle')}</h2>
          <p>
            {t('teams.completionOnlyDesc')}
            {analysisStale && onReanalyze
              ? t('teams.completionOnlyStale')
              : t('teams.completionOnlyPeriod')}
          </p>
          {completionOnlyGroups.map((group) => (
            <TeamCompletionCandidates
              key={group.kind}
              candidates={group.completionCandidates ?? []}
            />
          ))}
          <div className="f5v-box-team-completion-only__actions">
            {onEmptyAction ? (
              <button className="f5v-box-team-primary" type="button" onClick={onEmptyAction}>
                {t('teams.emptyGoAssets')}
              </button>
            ) : null}
            {analysisActions}
          </div>
        </section>
      ) : null}
    </section>
  )
}
