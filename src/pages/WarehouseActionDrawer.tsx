import { SodaOrbit } from '../components/SodaOrbit'
import type { WarehouseActionItem } from '../application/warehouseActionProjection'
import { displayDiscMainValue, discFourPieceText } from './publicDiscFacts'
import { VisualEntityImage } from '../components/VisualEntityImage'
import { ExplanationPopover } from '../components/ExplanationPopover'
import { EffectDescription } from '../components/EffectDescription'
import type { DriveDisc } from '../domain/schemas'
import {
  readableAgentName,
  readableSetName,
  readableWarehouseReason,
  statLabel,
} from './warehouseFactLabels'
import { formatRecordedDiscStatValue } from './discStatPresentation'
import { deriveSubStatHistory } from '../evaluation/subStatHistory'
import { warehouseDevelopmentAction } from '../application/warehouseDevelopmentPresentation'
import { DiscAttributeComparison, WarehouseSavedUsagePopover } from './WarehouseActionDrawerDetails'
import { WarehouseActionDrawerAlternatives } from './WarehouseActionDrawerAlternatives'
import { teamRatingSummary } from './teamRatingSummary'
import { savedUsageReferences } from './WarehouseActionDrawerDetails.helpers'
import { selectWarehouseCleanupReason } from './warehouseActionListJoin'
import { WarehouseRetentionEvidence } from './WarehouseRetentionEvidence'
import { WarehouseActionNextStep } from './WarehouseActionGuidance'
import { needsWarehouseDecisionRecheck, playerFacingNextStep } from './warehouseActionGuidanceModel'
import { decisionFreshnessPresentation } from '../application/playerDecisionPresentation'
import '../features/agentDevelopmentGolden/development-disc-card.css'
import { getCurrentDriveDiscRecommendation } from '../gameDataPacks/currentDriveDiscRecommendationCatalog'
import { useI18n } from '../i18n'
import { useSecondarySurfaceCopy } from './secondarySurfaceCopy'

export function WarehouseActionDrawer({
  item,
  disc,
  discs,
  alternativeRecommendations,
  decisionLabel,
  relations,
  onReturnToList,
  onSelectAlternative,
  onReturnToOriginal,
  navigation,
  comparisonOrigin,
  comparisonFact,
  ownedAgentIds,
  onReanalyze,
}: {
  item: WarehouseActionItem
  disc: DriveDisc
  discs: readonly DriveDisc[]
  alternativeRecommendations?: ReadonlyMap<string, { label: string; prioritize: boolean }>
  decisionLabel: string
  relations: string[]
  onReturnToList?: () => void
  onSelectAlternative?: (id: string) => void
  onReturnToOriginal?: () => void
  navigation?: { index: number; total: number; onPrevious: () => void; onNext: () => void }
  comparisonOrigin?: { item: WarehouseActionItem; disc: DriveDisc }
  comparisonFact?: DriveDisc
  ownedAgentIds: ReadonlySet<string>
  onReanalyze?: () => void
}) {
  const { locale, t } = useI18n()
  const copy = useSecondarySurfaceCopy()
  const agentSeparator = locale === 'en' ? ', ' : '、'
  const stale = item.recommendationState === 'stale'
  const needsRecheck = needsWarehouseDecisionRecheck(item)
  const comparisonDisc = comparisonOrigin?.disc ?? disc
  const comparisonItem = comparisonOrigin?.item ?? item
  const sameKindDiscs = discs.filter(
    (candidate) =>
      candidate.setId === comparisonDisc.setId &&
      candidate.slot === comparisonDisc.slot &&
      candidate.mainStat === comparisonDisc.mainStat,
  )
  const developmentIds = new Set(
    comparisonItem.recommendationState === 'stale'
      ? []
      : (comparisonItem.developmentAlternativeIds ?? []),
  )
  const replacementIds = new Set(
    comparisonItem.recommendationState !== 'stale' &&
      (comparisonItem.cleanupAssessment?.alternativeSafe ||
        comparisonItem.statuses.includes('better_alternative'))
      ? comparisonItem.alternativeDiscIds
      : [],
  )
  const alternatives = [
    ...new Set([
      ...sameKindDiscs.map((candidate) => candidate.id),
      ...comparisonItem.alternativeDiscIds,
      ...developmentIds,
    ]),
  ]
    .filter((id) => id !== comparisonDisc.id)
    .map((id) => discs.find((candidate) => candidate.id === id))
    .filter((candidate): candidate is DriveDisc => Boolean(candidate))
    .sort((left, right) => {
      const priority =
        Number(alternativeRecommendations?.get(right.id)?.prioritize ?? false) -
        Number(alternativeRecommendations?.get(left.id)?.prioritize ?? false)
      if (priority) return priority
      const sameKind =
        Number(
          right.setId === comparisonDisc.setId &&
            right.slot === comparisonDisc.slot &&
            right.mainStat === comparisonDisc.mainStat,
        ) -
        Number(
          left.setId === comparisonDisc.setId &&
            left.slot === comparisonDisc.slot &&
            left.mainStat === comparisonDisc.mainStat,
        )
      if (sameKind) return sameKind
      const development = Number(developmentIds.has(right.id)) - Number(developmentIds.has(left.id))
      return development || left.id.localeCompare(right.id)
    })
  const displayedSameKindOrdinals = new Map(
    alternatives
      .filter(
        (alternative) =>
          alternative.setId === comparisonDisc.setId &&
          alternative.slot === comparisonDisc.slot &&
          alternative.mainStat === comparisonDisc.mainStat,
      )
      .map((alternative, index) => [alternative.id, index + 1] as const),
  )
  const alternativeDiscIds = new Set(alternatives.map((alternative) => alternative.id))
  const missingAlternativeDiscIds = comparisonItem.alternativeDiscIds.filter(
    (alternativeId) =>
      alternativeId !== disc.id &&
      alternativeId !== comparisonDisc.id &&
      !alternativeDiscIds.has(alternativeId),
  )
  const sameKindCount = discs.filter(
    (candidate) =>
      candidate.setId === disc.setId &&
      candidate.slot === disc.slot &&
      candidate.mainStat === disc.mainStat,
  ).length
  const retentionAgentIds = !stale && item.action === 'keep' ? (item.retentionAgentIds ?? []) : []
  const compatibilityLabel = item.absoluteRetention
    ? t('warehouse.drawer.compatRetentionLabel')
    : t('warehouse.drawer.compatFitLabel')
  const retainedUsesCoverCompatibility =
    retentionAgentIds.length > 0 &&
    item.compatibleAgentIds.length > 0 &&
    new Set(retentionAgentIds).size === new Set(item.compatibleAgentIds).size &&
    item.compatibleAgentIds.every((id) => retentionAgentIds.includes(id))
  const compatibleOnlyAgentIds = item.compatibleAgentIds.filter(
    (agentId) => !retentionAgentIds.includes(agentId),
  )
  const playerReasons = item.reasons
  const selectedDecisionReason = selectWarehouseCleanupReason(playerReasons)
  const decisionReason = selectedDecisionReason
    ? readableWarehouseReason(selectedDecisionReason)
    : ''
  const explanationReasons = playerReasons
    .filter((reason) => reason !== selectedDecisionReason)
    .map(readableWarehouseReason)
    .filter(Boolean)
  const savedUses = savedUsageReferences(item.affectedPlans, item.affectedTeams)
  const nextStep = playerFacingNextStep(item)
  const subStatHistory = deriveSubStatHistory(disc)
  const setInfo = getCurrentDriveDiscRecommendation(disc.setId)
  const setEffects = [
    [t('warehouse.drawer.twoPiece'), setInfo?.twoPieceEffect],
    [t('warehouse.drawer.fourPiece'), discFourPieceText(disc.setId, setInfo?.fourPieceEffect)],
  ].filter((entry): entry is [string, string] =>
    Boolean(entry[1] && !/待补齐|待核对/.test(entry[1])),
  )

  return (
    <aside className="warehouse-action-drawer" aria-labelledby="warehouse-action-drawer-title">
      <div className="warehouse-action-drawer__top">
        <div className="warehouse-slot-art">
          <SodaOrbit slot={disc.slot} />
          <VisualEntityImage
            className="warehouse-action-drawer__image"
            entityId={disc.setId}
            entityType="drive_disc_set"
            name={readableSetName(disc.setId)}
            slotId="drive-disc-set.icon"
            consumer="warehouse.action-list"
          />
        </div>
        <div className="warehouse-action-drawer__toolbar">
          {onReturnToOriginal ? (
            <button className="button button--quiet" type="button" onClick={onReturnToOriginal}>
              {t('warehouse.drawer.returnOriginal')}
            </button>
          ) : null}
          {onReturnToList ? (
            <button
              className="button button--quiet warehouse-mobile-return"
              type="button"
              onClick={onReturnToList}
            >
              {t('warehouse.drawer.returnList')}
            </button>
          ) : null}
          {navigation && navigation.total > 1 ? (
            <nav className="warehouse-disc-stepper" aria-label={t('warehouse.drawer.stepperAria')}>
              <button
                className="button button--quiet"
                type="button"
                disabled={navigation.index <= 0}
                data-disc-step="previous"
                onClick={navigation.onPrevious}
              >
                {t('warehouse.drawer.previous')}
              </button>
              <span aria-live="polite">
                {navigation.index + 1} / {navigation.total}
              </span>
              <button
                className="button button--quiet"
                type="button"
                disabled={navigation.index >= navigation.total - 1}
                data-disc-step="next"
                onClick={navigation.onNext}
              >
                {t('warehouse.drawer.next')}
              </button>
            </nav>
          ) : null}
        </div>
        <header className="warehouse-action-drawer__identity">
          <div className="warehouse-action-drawer__heading">
            <h2 id="warehouse-action-drawer-title" tabIndex={-1}>
              {t('warehouse.pending.drawerTitle', {
                set: readableSetName(disc.setId),
                slot: disc.slot,
              })}
            </h2>
            <p>
              +{disc.level}
              {sameKindCount > 1
                ? t('warehouse.drawer.sameKindCount', { count: sameKindCount })
                : ''}
              {!stale && (item.cleanupAssessment?.betterSameClassCount ?? 0) > 0
                ? t('warehouse.drawer.betterSameClass', {
                    count: item.cleanupAssessment?.betterSameClassCount ?? 0,
                  })
                : ''}
            </p>
          </div>
        </header>
      </div>
      <div className="warehouse-action-drawer__content">
        {setEffects.length ? (
          <section
            className="warehouse-action-drawer__section warehouse-action-drawer__set-effects"
            aria-label={t('warehouse.drawer.setEffects')}
          >
            <div className="warehouse-action-drawer__section-heading">
              <h3>{t('warehouse.drawer.setEffects')}</h3>
            </div>
            {setEffects.map(([label, effect]) => (
              <p key={label}>
                <strong>{label}</strong>
                <EffectDescription text={copy(effect)} />
              </p>
            ))}
          </section>
        ) : null}
        <section
          className="warehouse-action-drawer__section warehouse-action-drawer__key-facts"
          aria-label={t('warehouse.drawer.currentStatsAria')}
        >
          <div className="warehouse-action-drawer__section-heading">
            <h3>{t('warehouse.drawer.statsHeading')}</h3>
            <span>+{disc.level}</span>
          </div>
          <dl className="warehouse-action-drawer__stats warehouse-action-drawer__main-stat-list">
            <div className="warehouse-action-drawer__main-stat">
              <dt>{t('warehouse.drawer.mainStat')}</dt>
              <dd>
                {statLabel(disc.mainStat)} · {copy(displayDiscMainValue(disc))}
              </dd>
            </div>
          </dl>
          {disc.subStats.length ? (
            <dl
              className="warehouse-action-drawer__stats warehouse-action-drawer__substats"
              aria-label={t('warehouse.drawer.substatsAria')}
            >
              {disc.subStats.map((substat) => (
                <div className="warehouse-action-drawer__substat" key={substat.stat}>
                  <dt>{statLabel(substat.stat)}</dt>
                  <dd>
                    <span className="warehouse-action-drawer__substat-value">
                      {formatRecordedDiscStatValue(substat.stat, substat.value)}
                    </span>
                    {subStatHistory.status === 'known' ? (
                      <span
                        className="warehouse-action-drawer__substat-enhancement"
                        data-hit-tier={
                          substat.upgrades >= 4
                            ? 'mythic'
                            : substat.upgrades === 3
                              ? 'high'
                              : substat.upgrades >= 1
                                ? 'mid'
                                : 'base'
                        }
                      >
                        {t('warehouse.drawer.substatUpgrades', { count: substat.upgrades })}
                      </span>
                    ) : null}
                  </dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="warehouse-action-drawer__empty-substats">
              {t('warehouse.drawer.noSubstats')}
            </p>
          )}
        </section>
        <div className="warehouse-action-drawer__decision-stack">
          <WarehouseActionNextStep
            item={item}
            decisionLabel={copy(decisionLabel)}
            discLevel={disc.level}
            onReanalyze={onReanalyze}
          />
          {!nextStep &&
          !needsRecheck &&
          !stale &&
          (!item.absoluteRetention || item.reviewBasis === 'no_current_fit') ? (
            <section className="warehouse-action-drawer__decision">
              {!stale && !item.absoluteRetention && item.action === 'cleanup' && decisionReason ? (
                <p className="warehouse-action-drawer__decision-summary">
                  <EffectDescription text={decisionReason} />
                </p>
              ) : null}
              <div className="warehouse-action-drawer__section-heading">
                {!item.absoluteRetention || stale ? (
                  <p className="warehouse-action-drawer__action">
                    {stale ? decisionFreshnessPresentation('stale').label : copy(decisionLabel)}
                  </p>
                ) : null}
                {!item.absoluteRetention &&
                (explanationReasons.length > 0 ||
                  (!stale && item.reviewBasis === 'no_current_fit' && !decisionReason)) ? (
                  <ExplanationPopover
                    label={t('warehouse.drawer.basisLabel')}
                    title={
                      stale
                        ? t('warehouse.drawer.basisStaleTitle')
                        : t('warehouse.drawer.basisLabel')
                    }
                  >
                    {explanationReasons.length > 0 ? (
                      <ul>
                        {explanationReasons.map((reason) => (
                          <li key={reason}>
                            <EffectDescription text={reason} />
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </ExplanationPopover>
                ) : null}
              </div>
              {!stale && item.reviewBasis === 'no_current_fit' && (
                <p>
                  {t('warehouse.drawer.noCurrentFit')}
                  {sameKindCount === 1
                    ? t('warehouse.drawer.noCurrentFitUnique')
                    : t('warehouse.drawer.noCurrentFitOthers', { count: sameKindCount - 1 })}
                </p>
              )}
              {!stale && !item.absoluteRetention && item.developmentAdvice ? (
                <div
                  className="warehouse-action-drawer__development"
                  role="group"
                  aria-label={t('warehouse.drawer.devGroupAria')}
                >
                  {item.developmentAdvice.kind !== 'review_finished' ||
                  item.developmentAdvice.currentEffectiveRolls === null ? (
                    <p>
                      <strong>{warehouseDevelopmentAction(item.developmentAdvice)}</strong>
                    </p>
                  ) : null}
                  {item.developmentAdvice.effectiveAgentId &&
                  item.developmentAdvice.currentEffectiveRolls !== null ? (
                    <p>
                      <strong>{readableAgentName(item.developmentAdvice.effectiveAgentId)}</strong>
                      {' · '}
                      <strong className="warehouse-action-drawer__hits">
                        {t('warehouse.drawer.effectiveHits', {
                          count: item.developmentAdvice.currentEffectiveRolls,
                        })}
                      </strong>
                      {t('warehouse.drawer.includingInitial')}
                      {item.developmentAdvice.remainingNodes !== null &&
                      item.developmentAdvice.remainingNodes > 0 ? (
                        <>
                          {t('warehouse.drawer.remainingNodesPrefix')}
                          <strong>
                            {t('warehouse.drawer.remainingNodesCount', {
                              count: item.developmentAdvice.remainingNodes,
                            })}
                          </strong>
                          {t('warehouse.drawer.remainingNodesSuffix')}
                        </>
                      ) : null}
                    </p>
                  ) : item.developmentAdvice.remainingNodes !== null &&
                    item.developmentAdvice.remainingNodes > 0 ? (
                    <p>
                      {t('warehouse.drawer.remainingNodesPrefix')}
                      <strong>
                        {t('warehouse.drawer.remainingNodesCount', {
                          count: item.developmentAdvice.remainingNodes,
                        })}
                      </strong>
                      {t('warehouse.drawer.remainingNodesSuffix')}
                    </p>
                  ) : null}
                </div>
              ) : null}
            </section>
          ) : null}
          {item.absoluteRetention && !stale && !nextStep && !needsRecheck ? (
            <WarehouseRetentionEvidence
              evidence={item.absoluteRetention}
              discLevel={disc.level}
              disc={disc}
              ownedAgentIds={ownedAgentIds}
              showRoles={false}
            />
          ) : null}
        </div>
        {savedUses.length ||
        (retentionAgentIds.length && !item.absoluteRetention) ||
        item.affectedTeams.length ? (
          <section className="warehouse-action-drawer__section warehouse-action-drawer__usage-section">
            <WarehouseSavedUsagePopover references={savedUses} />
            {!item.usageAgentIds.length && item.affectedPlans.length && relations.length ? (
              <p>{t('warehouse.drawer.planNoAgent')}</p>
            ) : null}
            {retentionAgentIds.length && !item.absoluteRetention ? (
              <p aria-label={t('warehouse.drawer.retentionUsesAria')}>
                {t('warehouse.drawer.retentionUsesPrefix')}
                {retentionAgentIds.slice(0, 3).map(readableAgentName).join(agentSeparator)}
                {retentionAgentIds.length > 3
                  ? t('warehouse.drawer.moreAgentsSuffix', { count: retentionAgentIds.length })
                  : ''}
                {locale === 'en' ? '.' : '。'}
                {item.retentionBasis === 'other_agent_fit'
                  ? ` ${t('warehouse.drawer.otherAgentReserve')}`
                  : null}
              </p>
            ) : null}
            {item.affectedTeams.length ? (
              <div className="warehouse-action-drawer__team-impact">
                <h4>{t('warehouse.drawer.teamImpact')}</h4>
                <ul>
                  {item.affectedTeams.map((team) => (
                    <li key={team.planId ?? team.candidateId}>
                      <span>{team.memberIds.map(readableAgentName).join(agentSeparator)}</span>
                      {team.decisionAuthority
                        ? ` · ${teamRatingSummary(team.decisionAuthority.teamRating)}`
                        : ''}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </section>
        ) : null}
        <section
          className="warehouse-action-drawer__section warehouse-action-drawer__comparison-section"
          data-fact-comparison={comparisonFact ? '' : undefined}
          tabIndex={comparisonFact ? -1 : undefined}
        >
          <div className="warehouse-action-drawer__section-heading">
            <h3>{t('warehouse.drawer.comparisonHeading')}</h3>
            <ExplanationPopover label={t('warehouse.drawer.usageHelpLabel')}>
              <p>{t('warehouse.drawer.usageHelpIntro')}</p>
              {retentionAgentIds.length > 3 ? (
                <p>
                  {t('warehouse.drawer.usageHelpRetention', {
                    agents: retentionAgentIds.map(readableAgentName).join(agentSeparator),
                  })}
                </p>
              ) : null}
              {!item.absoluteRetention &&
              !retainedUsesCoverCompatibility &&
              item.compatibleAgentIds.length > 3 ? (
                <p>
                  {t('warehouse.drawer.usageHelpCompatible', {
                    label: compatibilityLabel,
                    agents: item.compatibleAgentIds.map(readableAgentName).join(agentSeparator),
                  })}
                </p>
              ) : null}
              {alternatives.some((alternative) => developmentIds.has(alternative.id)) ? (
                <p>{t('warehouse.drawer.usageHelpUpgrade')}</p>
              ) : null}
              {!stale && item.retentionReview === 'low_effective_rolls' ? (
                <p>{t('warehouse.drawer.usageHelpLowRolls')}</p>
              ) : null}
            </ExplanationPopover>
          </div>
          {comparisonOrigin || comparisonFact ? (
            <DiscAttributeComparison
              key={`${comparisonOrigin?.disc.id ?? disc.id}:${comparisonFact?.id ?? disc.id}`}
              original={comparisonOrigin?.disc ?? disc}
              candidate={comparisonFact ?? disc}
            />
          ) : null}
          {!stale && item.retentionReview === 'low_effective_rolls' ? (
            <p role="status" className="warehouse-action-drawer__notice">
              <strong>{t('warehouse.drawer.lowRollsNotice')}</strong>
            </p>
          ) : null}
          {alternatives.length ? (
            <WarehouseActionDrawerAlternatives
              alternatives={alternatives}
              disc={disc}
              discs={discs}
              comparisonDisc={comparisonDisc}
              comparisonItem={comparisonItem}
              displayedSameKindOrdinals={displayedSameKindOrdinals}
              replacementIds={replacementIds}
              developmentIds={developmentIds}
              alternativeRecommendations={alternativeRecommendations}
              onSelectAlternative={onSelectAlternative}
            />
          ) : (
            <p>
              {missingAlternativeDiscIds.length
                ? t('warehouse.drawer.missingAltCannotCompare')
                : comparisonOrigin
                  ? t('warehouse.drawer.showingDiff')
                  : t('warehouse.drawer.noOtherSameKind')}
            </p>
          )}
          {missingAlternativeDiscIds.length > 0 && (
            <p>
              {t('warehouse.drawer.missingAltCount', { count: missingAlternativeDiscIds.length })}
            </p>
          )}
          {!item.absoluteRetention &&
          !retainedUsesCoverCompatibility &&
          compatibleOnlyAgentIds.length ? (
            <p className="warehouse-action-drawer__other-uses">
              {item.absoluteRetention
                ? t('warehouse.drawer.otherRetentionPrefix')
                : t('warehouse.drawer.otherFitPrefix')}
              {locale === 'en' ? ': ' : '：'}
              {compatibleOnlyAgentIds.slice(0, 3).map(readableAgentName).join(agentSeparator)}
              {compatibleOnlyAgentIds.length > 3
                ? t('warehouse.drawer.moreAgentsSuffix', { count: compatibleOnlyAgentIds.length })
                : ''}
            </p>
          ) : null}
        </section>
        {item.absoluteRetention && !stale ? (
          <WarehouseRetentionEvidence
            key={disc.id}
            evidence={item.absoluteRetention}
            discLevel={disc.level}
            disc={disc}
            ownedAgentIds={ownedAgentIds}
            showRecommendation={false}
            showSecondaryReason={Boolean(
              nextStep && item.finalRecommendation?.basis === 'explicit_protection',
            )}
          />
        ) : null}
      </div>
    </aside>
  )
}
