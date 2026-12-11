import type { WarehouseActionItem } from '../application/warehouseActionProjection'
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
  item: WarehouseActionItem
  decisionLabel: string
  discLevel: number
  onReanalyze?: () => void
}) {
  const { t } = useI18n()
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
  const reason = stale
    ? decisionFreshnessPresentation('stale').detail
    : !protectedFavorite &&
        item.absoluteRetention &&
        item.finalRecommendation?.basis !== 'explicit_protection'
      ? playerRetentionCopy(item.absoluteRetention, discLevel).explanation
      : nextStep
        ? readableDetail(nextStep.detail)
        : ''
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
