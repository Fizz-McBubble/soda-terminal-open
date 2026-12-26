import { ScheduledAgentCard } from '../features/scheduledTraining/ScheduledAgentCard'
import { scheduledAgents } from '../features/scheduledTraining/scheduledAgents'
import { memo, type ReactNode } from 'react'
import { ExplanationPopover } from '../components/ExplanationPopover'
import { PlayerSelect } from '../components/PlayerSelect'
import { memberSearchTerms } from './teamVisibleFamilyPresentation'
import { TeamLoadoutRowVariants } from './TeamLoadoutRowVariants'
import { TeamLoadoutPagination } from './TeamLoadoutPagination'
import { TeamCompletionCandidates, TeamRow } from './TeamLoadoutOverviewParts'
import type { TeamLoadoutOverviewGroup, TeamLoadoutOverviewItem } from './teamLoadoutOverviewModel'
import { graduatedTeamRatingBands } from '../decision/graduatedTeamRatingBands'
import {
  normalizeTeamOutputSystemFilter,
  type TeamOutputSystemFilter,
  type TeamOutputSystemOption,
} from './teamOutputSystemFilter'
import { useI18n } from '../i18n'
import {
  localizedTeamFamilyTitle,
  localizedTeamGroupDescription,
  localizedTeamGroupLabel,
} from './teamLoadoutI18n'

export const TeamGroup = memo(function TeamGroup({
  group,
  selectedId,
  activeVariants,
  onSelect,
  onVariantSelect,
  onDeleteSaved,
  recommendedQuery,
  onRecommendedQueryChange,
  recommendedTeamCount,
  recommendedFamilyCount,
  recommendedPage = 1,
  recommendedPageCount = 1,
  onRecommendedPageChange,
  onlyFavorites = false,
  onOnlyFavoritesChange,
  outputSystem = 'all',
  outputSystemOptions = [],
  onOutputSystemChange,
  recommendationOrdinalById,
  showRecommendationOrdinal = false,
  scopeActions,
  analysisActions,
}: {
  scopeActions?: ReactNode
  analysisActions?: ReactNode
  group: TeamLoadoutOverviewGroup
  selectedId: string
  activeVariants: Record<string, string>
  onSelect: (id: string) => void
  onVariantSelect?: (familyId: string, variantId: string) => void
  onDeleteSaved?: (item: TeamLoadoutOverviewItem) => void
  recommendedQuery?: string
  onRecommendedQueryChange?: (query: string) => void
  recommendedTeamCount?: number
  recommendedFamilyCount?: number
  recommendedPage?: number
  recommendedPageCount?: number
  onRecommendedPageChange?: (page: number) => void
  onlyFavorites?: boolean
  onOnlyFavoritesChange?: (checked: boolean) => void
  outputSystem?: TeamOutputSystemFilter
  outputSystemOptions?: readonly TeamOutputSystemOption[]
  onOutputSystemChange?: (value: TeamOutputSystemFilter) => void
  recommendationOrdinalById?: ReadonlyMap<string, number>
  showRecommendationOrdinal?: boolean
}) {
  const { locale, t } = useI18n()
  const isRecommended = group.kind === 'recommended'
  const multiple = isRecommended && memberSearchTerms(recommendedQuery ?? '').length > 1
  const upcoming =
    isRecommended && !multiple && recommendedQuery?.trim()
      ? scheduledAgents({ query: recommendedQuery })
      : []
  const groupLabel = localizedTeamGroupLabel(group)
  const groupDescription = localizedTeamGroupDescription(group)
  const activeOutputSystemLabel =
    outputSystemOptions.find((option) => option.value === outputSystem)?.label ??
    t('teams.group.currentSystem')
  if (!group.items.length && group.completionCandidates?.length) {
    return <TeamCompletionCandidates candidates={group.completionCandidates} />
  }
  return (
    <section className={`f5v-box-team-group is-${group.kind}`}>
      <div className={isRecommended ? 'f5v-box-team-toolbar' : undefined}>
        <div className="f5v-box-team-group__heading">
          <h2 tabIndex={isRecommended ? -1 : undefined}>{groupLabel}</h2>
          {isRecommended ? (
            <ExplanationPopover
              label={t('teams.group.infoLabel')}
              variant="button"
              className="f5v-box-team-recommendation-explanation"
            >
              <p>
                {locale === 'en'
                  ? 'Teams use agents you own. Ratings reflect fully built teams with max potential where applicable in a standard 180-second encounter. Adjust your choices for the actual stage.'
                  : '列出已拥有成员可组成的队伍，评级反映毕业配置（潜能角色默认按满潜）在 180 秒标准环境下的表现；实战可结合关卡增益与环境灵活选用。'}
              </p>
              <p>
                {locale === 'en'
                  ? `Ratings run from ${graduatedTeamRatingBands.join(', ')}. Teams in each tier are ordered by performance under the same conditions.`
                  : `评级从高到低为 ${graduatedTeamRatingBands.join('、')}，同档内按同条件表现先后排列。`}
              </p>
              <p>
                {locale === 'en'
                  ? 'The title names the core agents. Switching lineups updates the rating, Bangboo, and playstyle.'
                  : '卡片标题标出固定成员。切换搭配会同步更新评级、邦布和打法。'}
              </p>
            </ExplanationPopover>
          ) : null}
        </div>
        {isRecommended && outputSystemOptions.length ? (
          <div className="f5v-box-team-system-filter">
            <span>{t('teams.group.systemLabel')}</span>
            <PlayerSelect
              value={outputSystem}
              aria-label={t('teams.group.systemFilterAria')}
              onChange={(value) => onOutputSystemChange?.(normalizeTeamOutputSystemFilter(value))}
            >
              {outputSystemOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {locale === 'en' && option.value === 'all' ? 'All' : option.label}
                </option>
              ))}
            </PlayerSelect>
          </div>
        ) : null}
        {!isRecommended ? (
          <p className="f5v-box-team-group__description">{groupDescription}</p>
        ) : null}
        {isRecommended ? (
          <label className="f5v-box-team-recommendation-search">
            <input
              type="search"
              aria-label={t('teams.group.searchAria')}
              value={recommendedQuery ?? ''}
              onChange={(event) => onRecommendedQueryChange?.(event.target.value)}
              placeholder={t('teams.group.searchPlaceholder')}
            />
          </label>
        ) : null}
        {isRecommended ? (
          <label className="f5v-box-team-favorites-filter">
            <input
              type="checkbox"
              checked={onlyFavorites}
              onChange={(event) => onOnlyFavoritesChange?.(event.target.checked)}
            />
            {t('teams.group.favoritesFilter')}
          </label>
        ) : null}
        {isRecommended ? scopeActions : null}
        {isRecommended ? analysisActions : null}
      </div>
      {isRecommended &&
      recommendedTeamCount !== undefined &&
      recommendedFamilyCount !== undefined ? (
        <p className="f5v-box-team-recommendation-count" aria-live="polite">
          {locale === 'en'
            ? `${recommendedTeamCount} ${recommendedTeamCount === 1 ? 'team' : 'teams'}`
            : `${recommendedTeamCount} 支队伍`}
          {recommendedFamilyCount !== recommendedTeamCount
            ? locale === 'en'
              ? ` · ${recommendedFamilyCount} ${recommendedFamilyCount === 1 ? 'lineup' : 'lineups'}`
              : ` · ${recommendedFamilyCount} 组搭配`
            : ''}
          {recommendedPageCount > 1
            ? locale === 'en'
              ? ` · Page ${recommendedPage}/${recommendedPageCount}`
              : ` · 第 ${recommendedPage}/${recommendedPageCount} 页`
            : ''}
        </p>
      ) : null}
      <div role="list" aria-label={groupLabel}>
        {group.items.map((family) => (
          <div
            key={family.id}
            role="listitem"
            className={`f5v-box-team-row-shell${family.variants.length > 1 && onVariantSelect ? ' has-variants' : ''}`}
          >
            <TeamRow
              family={family}
              selected={family.id === selectedId}
              activeVariantId={activeVariants[family.id]}
              onSelect={() => onSelect(family.id)}
              recommendationOrdinal={recommendationOrdinalById?.get(family.id)}
              showRecommendationOrdinal={showRecommendationOrdinal}
            />
            {family.variants.length > 1 && onVariantSelect ? (
              <TeamLoadoutRowVariants
                family={family}
                activeVariantId={activeVariants[family.id]}
                selected={family.id === selectedId}
                onSelect={(id) => onVariantSelect(family.id, id)}
              />
            ) : null}
            {group.kind === 'saved' && onDeleteSaved ? (
              <button
                className="f5v-box-team-row-delete"
                type="button"
                onClick={() => onDeleteSaved(family.variants[0]!)}
                aria-label={t('teams.group.deleteSavedAria', {
                  title: localizedTeamFamilyTitle(family),
                })}
              >
                {t('teams.group.deleteButton')}
              </button>
            ) : null}
          </div>
        ))}
      </div>
      {isRecommended ? (
        <TeamLoadoutPagination
          label={t('teams.group.paginationAria')}
          page={recommendedPage}
          pageCount={recommendedPageCount}
          onPageChange={(page) => onRecommendedPageChange?.(page)}
        />
      ) : null}
      {upcoming.map((agent) => (
        <ScheduledAgentCard key={agent.stableId} agent={agent} teamFirst />
      ))}
      {isRecommended && group.items.length === 0 && upcoming.length === 0 ? (
        <div className="f5v-box-team-recommendation-empty" role="status">
          <p>
            {recommendedQuery?.trim()
              ? t(multiple ? 'teams.group.emptyMembers' : 'teams.group.emptyQuery')
              : onlyFavorites
                ? t('teams.group.emptyFavorites')
                : outputSystem !== 'all'
                  ? t('teams.group.emptySystem', { system: activeOutputSystemLabel })
                  : t('teams.group.emptyDefault')}
          </p>
          {recommendedQuery?.trim() ? (
            <button
              type="button"
              className="f5v-box-team-recommendation-more"
              onClick={() => onRecommendedQueryChange?.('')}
            >
              {t('teams.group.clearSearch')}
            </button>
          ) : null}
          {!recommendedQuery?.trim() &&
          !onlyFavorites &&
          outputSystem !== 'all' &&
          onOutputSystemChange ? (
            <button
              type="button"
              className="f5v-box-team-recommendation-more"
              onClick={() => onOutputSystemChange('all')}
            >
              {t('teams.group.viewAllSystems')}
            </button>
          ) : null}
        </div>
      ) : null}
      <TeamCompletionCandidates candidates={group.completionCandidates ?? []} />
    </section>
  )
})
