import { readableAgentName } from './warehouseFactLabels'
import { cleanupGroupLabel } from './warehouseCleanupReview'
import type { WarehouseReviewItem } from './warehouseCleanupReview'
import type { WarehouseActionNextStep as WarehouseActionNextStepContract } from '../application/warehouseActionContract'
import { EffectDescription } from '../components/EffectDescription'
import { useI18n } from '../i18n'
import { playerRetentionCopy, readableDetail } from './warehouseRetentionCopy'
import { decisionFreshnessPresentation } from '../application/playerDecisionPresentation'
import {
  hasFavoriteOnlyProtection,
  needsWarehouseDecisionRecheck,
  playerFacingNextStep,
} from './warehouseActionGuidanceModel'

export function WarehouseActionNextStep({
  item,
  decisionLabel,
  discLevel,
  onReanalyze,
}: {
  item: WarehouseReviewItem
  decisionLabel: string
  discLevel: number
  onReanalyze?: () => void
}) {
  const { t, locale } = useI18n()
  const group = item.cleanupGroup
  const hits = item.cleanupPairHits ?? 0
  const pairHint =
    item.cleanupPair === 'crit'
      ? t(hits > 0 ? 'warehouse.review.critHits' : 'warehouse.review.crit', { count: hits })
      : t(hits > 0 ? 'warehouse.review.anomalyHits' : 'warehouse.review.anomaly', { count: hits })
  const stale = item.recommendationState === 'stale'
  const protectedFavorite = hasFavoriteOnlyProtection(item)
  const needsRecheck = !protectedFavorite && needsWarehouseDecisionRecheck(item)
  const nextStep = playerFacingNextStep(item)
  const stopInstruction = (step: WarehouseActionNextStepContract | undefined) =>
    !step || item.recommendationState === 'stale'
      ? null
      : step.kind === 'try_upgrade' && step.targetLevel !== null
        ? t('warehouse.guidance.stopAfterUpgrade')
        : null
  if (needsRecheck && !stale)
    return (
      <section
        className="warehouse-action-drawer__decision"
        aria-label={t('warehouse.guidance.sectionAria')}
      >
        <div className="warehouse-action-drawer__decision-heading">
          <span>{t('warehouse.guidance.currentLabel')}</span>
          <strong>{t('warehouse.action.enhance')}</strong>
        </div>
        <p>{t('warehouse.guidance.recheckHold')}</p>
        {onReanalyze ? (
          <button className="button button--primary" type="button" onClick={onReanalyze}>
            {t('warehouse.header.reanalyze')}
          </button>
        ) : null}
      </section>
    )
  const nextStepLabel =
    nextStep?.kind === 'try_upgrade'
      ? nextStep.targetLevel === null
        ? t('warehouse.guidance.nextTryUpgradeWatch')
        : t('warehouse.guidance.nextTryUpgradeTarget', { level: nextStep.targetLevel })
      : nextStep?.kind === 'reanalyze'
        ? t('warehouse.guidance.nextReanalyze')
        : nextStep?.kind === 'check_condition'
          ? t('warehouse.guidance.nextCheckCondition')
          : nextStep?.kind === 'complete_data'
            ? ''
            : nextStep?.kind === 'review_quality'
              ? t('warehouse.guidance.nextReviewQuality')
              : nextStep?.kind === 'manual_cleanup'
                ? t('warehouse.guidance.nextManualCleanup')
                : t('warehouse.guidance.nextKeep')
  const picked =
    !stale &&
    item.savedSetUses
      ?.slice()
      .sort((a, b) => Number(a.reason === 'potential') - Number(b.reason === 'potential'))[0]
  const en = locale === 'en'
  const custom =
    picked &&
    (en
      ? picked.scope === 'team'
        ? 'Team setup'
        : 'Custom sets'
      : picked.scope === 'team'
        ? '队伍自选'
        : '个人自选') +
      ' · ' +
      readableAgentName(picked.agentId) +
      (en
        ? picked.reason === 'gap'
          ? ' · Fills a gap'
          : picked.reason === 'replacement'
            ? ' · Better substats'
            : ' · Upgrade potential'
        : picked.reason === 'gap'
          ? ' · 可补缺位'
          : picked.reason === 'replacement'
            ? ' · 同位词条更优'
            : ' · 有强化潜力')
  const reason =
    custom ||
    (stale
      ? decisionFreshnessPresentation('stale').detail
      : !protectedFavorite &&
          item.absoluteRetention &&
          item.finalRecommendation?.basis !== 'explicit_protection'
        ? playerRetentionCopy(item.absoluteRetention, discLevel).explanation
        : nextStep
          ? readableDetail(nextStep.detail)
          : '')
  const stop = stopInstruction(nextStep)

  return (
    <>
      {nextStep || stale ? (
        <section
          className="warehouse-action-drawer__decision"
          aria-label={t('warehouse.guidance.sectionAria')}
        >
          <div className="warehouse-action-drawer__decision-heading">
            <span>
              {stale ? t('warehouse.guidance.staleLabel') : t('warehouse.guidance.currentLabel')}
            </span>
            <strong className="warehouse-action-drawer__action">
              {stale
                ? decisionFreshnessPresentation('stale').label
                : protectedFavorite
                  ? t('warehouse.action.keep')
                  : decisionLabel}
            </strong>
          </div>
          {!stale && group && item.action === 'cleanup' && (
            <p className="warehouse-cleanup-review">
              <strong>{t(cleanupGroupLabel[group])}</strong>{' '}
              {t(
                group === 'first'
                  ? 'warehouse.review.firstWhy'
                  : group === 'growth'
                    ? 'warehouse.review.growthWhy'
                    : group === 'similar'
                      ? 'warehouse.review.similarWhy'
                      : group === 'invested'
                        ? 'warehouse.review.investedWhy'
                        : group === 'flex'
                          ? 'warehouse.review.flexWhy'
                          : 'warehouse.review.lastWhy',
              )}
              {item.cleanupPair && <> {pairHint}</>}
              {item.unrevealedFourth && group !== 'similar' && <> {t('warehouse.review.fourth')}</>}
              {item.cleanupFamily && (item.disc.slot >= 4 || item.cleanupFamily.total > 1) && (
                <span className="warehouse-cleanup-family">
                  {t('warehouse.review.family', {
                    total: item.cleanupFamily.total,
                    remaining: item.cleanupFamily.remaining,
                  })}
                </span>
              )}
            </p>
          )}
          {reason ? (
            <p>
              {stale ? t('warehouse.guidance.stalePrefix') : ''}
              <EffectDescription text={reason} />
            </p>
          ) : null}
          {!stale &&
          nextStep &&
          !['keep', 'manual_cleanup', 'check_condition', 'complete_data'].includes(
            nextStep.kind,
          ) ? (
            <p>{nextStepLabel}</p>
          ) : null}
          {stop ? <p>{stop}</p> : null}
          {stale && onReanalyze ? (
            <button className="button button--primary" type="button" onClick={onReanalyze}>
              {t('warehouse.header.reanalyze')}
            </button>
          ) : null}
        </section>
      ) : null}
    </>
  )
}
