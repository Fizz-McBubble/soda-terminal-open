import { SodaOrbit } from '../../components/SodaOrbit'
import { Link } from 'react-router-dom'
import { PreviousPlans } from '../scheduledTraining/PreviousPlans'
import { usePreviousPreviews } from '../scheduledTraining/usePreviousPreviews'
import { ScheduledAgentCard } from '../scheduledTraining/ScheduledAgentCard'
import { scheduledAgents, matchPrevious } from '../scheduledTraining/scheduledAgents'
import { GameRank } from '../../components/GameRank'
import { getSkillProgress } from './skillProgress'

import { BuildGoalSwitch } from '../../components/BuildGoalSwitch'
import { useBuildGoal } from '../../components/useBuildGoal'
import { AgentCinemaReference } from './AgentCinemaReference'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { getAgentSignatureHex } from '../../components/share/agentSignatureColors'
import {
  useCatalogBrowseState,
  useCatalogBrowseScroll,
} from '../../components/assets/r6/useCatalogBrowseState'
import { Star } from 'lucide-react'
import { preloadSelectedAgentAvatar } from '../../components/selectedAgentAvatarPreload'
import { SelectMenu } from '../../components/assets/r6/SelectMenu'
import { createLatestVisualSelection } from '../../assets/visualEntityImageSource'
import { useSlidingIndicator } from '../../motion/useSlidingIndicator'
import { usePointerSpotlight } from '../../motion/usePointerSpotlight'
import { useStateTransitionMotion } from '../../motion/useStateTransitionMotion'
import { resolveAgentElement } from '../../application/agentElementAtmosphere'
import type { AgentSummary } from './types'
import { AgentAvatar, AgentIdentityIcons } from './AgentDevelopmentOverviewComponents'
import { matchesAgentSearchQuery } from '../../application/agentSearchAliases'
import {
  developmentDirectoryAttribute,
  matchesAgentAttributeFilter,
  getDirectoryProgress,
  getAttributeFilterOptions,
  getSpecialtyFilterOptions,
} from './agentDevelopmentOverviewHelpers'
import { resolveAgentName, useEntityLocalization, useI18n } from '../../i18n'
import './styles.overview-scroll.css'

function preloadRecommendationAvatar(agentId: string) {
  void preloadSelectedAgentAvatar(agentId, 'agent-development.overview')
}

export function AgentDevelopmentOverview({
  browseAccountId,
  openAgent,
  openSavedAgent,
  onPrepareAgent,
  directoryAgents,
  onToggleFavorite,
  onDeleteAgentPlan,
}: {
  browseAccountId?: string
  openAgent: (agentId: string) => void
  openSavedAgent?: (agentId: string) => void
  onPrepareAgent?: (agentId: string) => void
  directoryAgents: AgentSummary[]
  onToggleFavorite?: (agentId: string) => void | Promise<void>
  onDeleteAgentPlan?: (agentId: string) => void
}) {
  const { locale, t } = useI18n()
  const { agentName } = useEntityLocalization()
  const browseKey = browseAccountId ? `development:${browseAccountId}` : undefined
  const gridRef = useRef<HTMLUListElement>(null)
  useCatalogBrowseScroll(browseKey, gridRef)
  const ordered = directoryAgents
  const [query, setQuery] = useCatalogBrowseState(browseKey, 'query', '')
  const [filter, setFilter] = useCatalogBrowseState<'recommendations' | 'plans'>(
    browseKey,
    'filter',
    'recommendations',
  )
  const [rarity, setRarity] = useCatalogBrowseState<'all' | 'S' | 'A'>(browseKey, 'rarity', 'all')
  const [attribute, setAttribute] = useCatalogBrowseState(browseKey, 'attribute', 'all')
  const [specialty, setSpecialty] = useCatalogBrowseState(browseKey, 'specialty', 'all')
  const [favoritePending, setFavoritePending] = useState(false)
  const favoriteInFlight = useRef(false)
  const [favoriteError, setFavoriteError] = useState<string | null>(null)
  const toggleFavorite = async (agentId: string) => {
    if (!onToggleFavorite || favoriteInFlight.current) return
    favoriteInFlight.current = true
    setFavoritePending(true)
    setFavoriteError(null)
    try {
      await onToggleFavorite(agentId)
    } catch {
      setFavoriteError(t('dev.overview.favoriteError'))
    } finally {
      favoriteInFlight.current = false
      setFavoritePending(false)
    }
  }
  const searchInput = useRef<HTMLInputElement>(null)
  const hasFilters =
    Boolean(query.trim()) ||
    filter !== 'recommendations' ||
    rarity !== 'all' ||
    attribute !== 'all' ||
    specialty !== 'all'
  const resetFilters = () => {
    setQuery('')
    setFilter('recommendations')
    setRarity('all')
    setAttribute('all')
    setSpecialty('all')
    searchInput.current?.focus()
  }
  const [selectedAgentId, setSelectedAgentId] = useCatalogBrowseState(
    browseKey,
    'selection',
    ordered[0]?.agentId ?? '',
  )
  const detailSelection = useRef(
    createLatestVisualSelection((request) =>
      preloadSelectedAgentAvatar(request.entityId, 'agent-development.overview'),
    ),
  ).current
  const detailRef = useRef<HTMLElement>(null)
  const modeGroupRef = useRef<HTMLDivElement>(null)
  const modeIndicatorRef = useRef<HTMLSpanElement>(null)
  useSlidingIndicator({
    containerRef: modeGroupRef,
    indicatorRef: modeIndicatorRef,
    activeSelector: 'button[aria-pressed="true"]',
    activeKey: filter,
    axis: 'horizontal',
  })

  const selectAgentDetail = async (agentId: string) => {
    onPrepareAgent?.(agentId)
    if (agentId === selectedAgentId) return
    await detailSelection(
      {
        entityType: 'agent',
        entityId: agentId,
        slotId: 'agent.selected-summary',
        consumer: 'agent-development.overview',
      },
      () => setSelectedAgentId(agentId),
    )
  }
  const normalizedQuery = query.trim().toLocaleLowerCase()
  const filtered = ordered.filter(
    (agent) =>
      (matchesAgentSearchQuery(agent.agentId, agent.name, query) ||
        (normalizedQuery !== '' &&
          resolveAgentName(agent.agentId, agent.name, 'en')
            .toLocaleLowerCase()
            .includes(normalizedQuery))) &&
      // "全部角色" is the complete current-account directory. Agents whose
      // direction still needs confirmation must remain visible; hiding them
      // would contradict the explicit missing-target state above the grid.
      (filter === 'recommendations' || Boolean(agent.plan)) &&
      (rarity === 'all' || agent.rarity === rarity) &&
      matchesAgentAttributeFilter(developmentDirectoryAttribute(agent), attribute) &&
      (specialty === 'all' || agent.specialty === specialty),
  )
  const upcoming =
    filter === 'recommendations' ? scheduledAgents({ query, rarity, attribute, specialty }) : []
  const history = usePreviousPreviews(browseAccountId)
  const previousPlans =
    filter === 'recommendations'
      ? history.filter(
          (row) =>
            ((rarity === 'all' && attribute === 'all' && specialty === 'all') ||
              filtered.some((a) => a.agentId === row.agentId)) &&
            matchPrevious(row, query),
        )
      : []
  const selectedAgent =
    filtered.find((agent) => agent.agentId === selectedAgentId) ?? filtered[0] ?? null
  const isReadyGoal = useBuildGoal(selectedAgent?.agentId)
  const selectedProgress = selectedAgent ? getDirectoryProgress(selectedAgent) : null
  const skillProgress = selectedAgent ? getSkillProgress(selectedAgent) : ''
  useStateTransitionMotion({
    scope: detailRef,
    stateKey: selectedAgent?.agentId ?? 'none',
    target: '.next-agent, .next-progress',
    enabled: Boolean(selectedAgent),
    transition: 'result',
  })
  const frameRef = useRef<HTMLLIElement>(null)
  useSlidingIndicator({
    containerRef: gridRef,
    indicatorRef: frameRef,
    activeSelector: '.agent-tile-link[aria-current="true"]',
    activeKey: selectedAgent?.agentId,
    layoutKey: `${upcoming.length}:${selectedAgent ? filtered.indexOf(selectedAgent) : -1}:${filtered.length}`,
    axis: 'both',
    placement: 'selection',
  })
  usePointerSpotlight(gridRef, '.agent-tile-link', '.agent-avatar')
  usePointerSpotlight(detailRef)
  const selectedAgentForPreloadId = selectedAgent?.agentId
  useEffect(() => {
    if (selectedAgentForPreloadId) preloadRecommendationAvatar(selectedAgentForPreloadId)
  }, [selectedAgentForPreloadId])
  const selectedAgentDisplayName = selectedAgent
    ? agentName(selectedAgent.agentId, selectedAgent.name)
    : ''
  return (
    <section className="overview" aria-labelledby="overview-title">
      <header className="page-heading">
        <h1 id="overview-title">{t('dev.overview.title')}</h1>
        <div className="overview-summary" aria-label={t('dev.overview.statsAria')}>
          <span>
            {t('dev.overview.favoritedCount')}{' '}
            <b>{ordered.filter((agent) => agent.favorite).length}</b>
          </span>
          <span>
            {t('dev.overview.savedPlansCount')}{' '}
            <b>{ordered.filter((agent) => agent.plan).length}</b>
          </span>
        </div>
      </header>
      <div className="overview-layout">
        <section className="agent-catalog" aria-label={t('dev.overview.catalogAria')}>
          <div className="catalog-tools">
            <label>
              <span>{t('dev.overview.searchLabel')}</span>
              <input
                ref={searchInput}
                aria-label={t('dev.overview.searchLabel')}
                placeholder={t('dev.overview.searchPlaceholder')}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            </label>
            <div
              ref={modeGroupRef}
              className="catalog-tools__modes"
              role="group"
              aria-label={t('dev.overview.scopeAria')}
            >
              <span ref={modeIndicatorRef} className="soda-segment-indicator" aria-hidden="true" />
              <button
                type="button"
                aria-pressed={filter === 'recommendations'}
                onClick={() => setFilter('recommendations')}
              >
                {t('dev.overview.scopeAll')}
              </button>
              <button
                type="button"
                aria-pressed={filter === 'plans'}
                onClick={() => setFilter('plans')}
              >
                {t('dev.overview.scopePlans')}
              </button>
            </div>

            <label>
              <span>{t('dev.overview.rarityLabel')}</span>
              <SelectMenu
                label={t('dev.overview.rarityAria')}
                value={rarity}
                options={[
                  { value: 'all', label: t('dev.overview.filterAll') },
                  { value: 'S', label: t('dev.overview.rarityS') },
                  { value: 'A', label: t('dev.overview.rarityA') },
                ]}
                onChange={(value) => setRarity(value as typeof rarity)}
              />
            </label>
            <label>
              <span>{t('dev.overview.attributeLabel')}</span>
              <SelectMenu
                label={t('dev.overview.attributeAria')}
                value={attribute}
                options={[
                  { value: 'all', label: t('dev.overview.filterAll') },
                  ...getAttributeFilterOptions(),
                ]}
                onChange={setAttribute}
              />
            </label>
            <label>
              <span>{t('dev.overview.specialtyLabel')}</span>
              <SelectMenu
                label={t('dev.overview.specialtyAria')}
                value={specialty}
                options={[
                  { value: 'all', label: t('dev.overview.filterAll') },
                  ...getSpecialtyFilterOptions(),
                ]}
                onChange={setSpecialty}
              />
            </label>
            {hasFilters && (filtered.length > 0 || upcoming.length > 0) ? (
              <button type="button" onClick={resetFilters}>
                {t('dev.overview.clearFilters')}
              </button>
            ) : null}
          </div>
          {hasFilters && filtered.length > 0 ? (
            <p className="training-order-note" role="status">
              {t('dev.overview.foundCount', {
                shown: filtered.length,
                total: ordered.length,
              })}
            </p>
          ) : null}
          {favoriteError ? <p role="alert">{favoriteError}</p> : null}

          <ul
            ref={gridRef}
            className="agent-grid"
            aria-label={t('dev.overview.gridAria')}
            tabIndex={0}
          >
            {upcoming.map((agent) => (
              <li key={agent.stableId} className="agent-tile agent-tile--upcoming">
                <ScheduledAgentCard agent={agent} directory />
              </li>
            ))}
            {filtered.map((agent) => {
              const displayName = agentName(agent.agentId, agent.name)
              const progress = getDirectoryProgress(agent)
              const isSelected = selectedAgent?.agentId === agent.agentId
              return (
                <li className="agent-tile" key={agent.agentId}>
                  <button
                    className="agent-favorite"
                    type="button"
                    aria-label={`${agent.favorite ? t('dev.overview.favoriteRemove') : t('dev.overview.favoriteAdd')}${displayName}`}
                    aria-pressed={agent.favorite}
                    disabled={!onToggleFavorite || favoritePending}
                    title={
                      agent.favorite
                        ? t('dev.overview.favoriteRemove').trim()
                        : t('dev.overview.favoriteAdd').trim()
                    }
                    onClick={() => void toggleFavorite(agent.agentId)}
                  >
                    <Star
                      aria-hidden="true"
                      size={18}
                      strokeWidth={2}
                      fill={agent.favorite ? 'currentColor' : 'none'}
                    />
                  </button>
                  <button
                    className={`agent-tile-link ${isSelected ? 'selected' : ''}`}
                    data-agent-id={agent.agentId}
                    style={
                      {
                        '--agent-sig': getAgentSignatureHex(agent.agentId),
                      } as CSSProperties
                    }
                    aria-current={isSelected ? 'true' : undefined}
                    type="button"
                    aria-pressed={isSelected}
                    aria-label={[displayName, progress.label, progress.detail]
                      .filter(Boolean)
                      .join(locale === 'en' ? ', ' : '，')}
                    onPointerEnter={() => preloadRecommendationAvatar(agent.agentId)}
                    onFocus={() => preloadRecommendationAvatar(agent.agentId)}
                    onClick={() => {
                      void selectAgentDetail(agent.agentId)
                    }}
                  >
                    <AgentAvatar agent={agent} />
                    <div className="agent-tile-copy">
                      <div className="agent-tile-name">
                        <span className="rarity">
                          <GameRank rank={agent.rarity} />
                        </span>
                        <strong title={displayName}>{displayName}</strong>
                      </div>

                      <small>
                        {t('dev.overview.levelMindscape', {
                          level: agent.level,
                          mindscape: agent.mindscape,
                        })}
                        {progress.label ? <span className="status">{progress.label}</span> : null}
                      </small>
                      <span className="agent-tile-mbar" aria-hidden="true">
                        {[1, 2, 3, 4, 5, 6].map((slot) => (
                          <i
                            key={slot}
                            data-lit={slot <= (agent.mindscape ?? 0) ? 'true' : undefined}
                          />
                        ))}
                      </span>
                    </div>
                    <AgentIdentityIcons agent={agent} />
                  </button>
                </li>
              )
            })}
            {!filtered.length && !upcoming.length && !previousPlans.length ? (
              <li className="catalog-empty" role="status">
                <strong>
                  {filter === 'plans' && !ordered.some((agent) => agent.plan)
                    ? t('dev.overview.emptyPlansTitle')
                    : t('dev.overview.emptyFilteredTitle')}
                </strong>
                <p>
                  {filter === 'plans' && !ordered.some((agent) => agent.plan)
                    ? t('dev.overview.emptyPlansDesc')
                    : t('dev.overview.emptyFilteredDesc')}
                </p>
                {hasFilters ? (
                  <button type="button" onClick={resetFilters}>
                    {t('dev.overview.clearFiltersAll')}
                  </button>
                ) : null}
              </li>
            ) : null}
            <li ref={frameRef} className="collection-focus" aria-hidden="true" />
          </ul>
          {previousPlans.length > 0 && (
            <div
              className="scheduled-directory"
              role="group"
              aria-label={locale === 'en' ? 'Previews' : '养成预案'}
            >
              <PreviousPlans
                plans={previousPlans}
                en={locale === 'en'}
                teamLink={(agentIds) =>
                  browseAccountId &&
                  agentIds.every((id) => directoryAgents.some((agent) => agent.agentId === id)) ? (
                    <Link
                      className="previous-preview__search"
                      to="/loadouts/team"
                      state={{
                        teamSearch: { accountId: browseAccountId, agentIds },
                      }}
                    >
                      {locale === 'en'
                        ? 'Find this trio in Team Loadouts'
                        : '在队伍配装中查找这三人'}
                    </Link>
                  ) : null
                }
              />
            </div>
          )}
        </section>
        {selectedAgent && selectedProgress ? (
          <aside
            ref={detailRef}
            className="next-panel"
            data-agent-element={resolveAgentElement(selectedAgent.agentId, selectedAgent.name)}
            style={
              {
                '--agent-sig': getAgentSignatureHex(selectedAgent.agentId),
              } as CSSProperties
            }
            aria-live="polite"
          >
            {selectedAgent.plan && onDeleteAgentPlan ? (
              <button
                className="delete-agent-plan"
                type="button"
                onClick={() => onDeleteAgentPlan(selectedAgent.agentId)}
              >
                {t('dev.overview.deletePlan')}
              </button>
            ) : null}
            <div className="next-agent">
              <SodaOrbit key={selectedAgent.agentId} />
              <AgentAvatar
                agent={selectedAgent}
                className="featured-avatar"
                slot="recommendation-identity"
              />
              <div>
                <small>{t('dev.overview.selectedAgent')}</small>
                <h2>{selectedAgentDisplayName}</h2>
                <span>
                  {t('dev.overview.levelMindscape', {
                    level: selectedAgent.level,
                    mindscape: selectedAgent.mindscape,
                  })}
                </span>
              </div>
            </div>
            <div className="next-copy">
              <div className="next-summary">
                <section className="next-progress" aria-label={t('dev.overview.progressHeading')}>
                  <div className="goal-progress-heading">
                    <strong>{t('dev.overview.progressHeading')}</strong>
                    <BuildGoalSwitch agentId={selectedAgent.agentId} />
                  </div>
                  <dl>
                    <div>
                      <dt>{t('dev.overview.agentLevel')}</dt>
                      <dd>Lv.{selectedAgent.level}</dd>
                    </div>
                    <div>
                      <dt>{t('dev.overview.skills')}</dt>
                      <dd className="goal-progress-skill-value">
                        {selectedAgent.skillStatus === 'pending' ? (
                          <span className="dev-pending-pill">
                            <span className="sr-only">{skillProgress}</span>
                            <span className="dev-pending-skeleton" aria-hidden="true" />
                          </span>
                        ) : (
                          <>
                            <span>{skillProgress}</span>
                            {selectedAgent.skillStatus === 'complete' ||
                            selectedAgent.skillStatus === 'has-gaps' ? (
                              <em
                                className="goal-progress-tier-tag"
                                data-goal={isReadyGoal ? 'ready' : 'endgame'}
                              >
                                {isReadyGoal
                                  ? locale === 'en'
                                    ? 'Ready'
                                    : '达标档'
                                  : locale === 'en'
                                    ? 'Endgame'
                                    : '毕业档'}
                              </em>
                            ) : null}
                          </>
                        )}
                      </dd>
                    </div>
                    <div>
                      <dt>{t('dev.overview.wengine')}</dt>
                      <dd>
                        {selectedAgent.equipmentProgress?.engine ?? (
                          <span className="dev-pending-pill">
                            <span className="sr-only">{t('dev.overview.pendingConfirm')}</span>
                            <span
                              className="dev-pending-skeleton dev-pending-skeleton--short"
                              aria-hidden="true"
                            />
                          </span>
                        )}
                      </dd>
                    </div>
                    <div>
                      <dt>{t('dev.overview.discs')}</dt>
                      <dd>
                        {selectedAgent.equipmentProgress?.discs ?? (
                          <span className="dev-pending-pill">
                            <span className="sr-only">{t('dev.overview.discPendingConfirm')}</span>
                            <span
                              className="dev-pending-skeleton dev-pending-skeleton--mid"
                              aria-hidden="true"
                            />
                          </span>
                        )}
                      </dd>
                    </div>
                  </dl>
                </section>
                <AgentCinemaReference agent={selectedAgent} />
              </div>
              <button
                className="button primary"
                data-player-route={`/development/${selectedAgent.agentId}`}
                type="button"
                onClick={() =>
                  selectedAgent.plan && openSavedAgent
                    ? openSavedAgent(selectedAgent.agentId)
                    : openAgent(selectedAgent.agentId)
                }
              >
                {selectedAgent.plan && openSavedAgent
                  ? t('dev.overview.viewLoadout')
                  : t('dev.overview.openDevelopment')}
              </button>
            </div>
          </aside>
        ) : null}
      </div>
    </section>
  )
}
