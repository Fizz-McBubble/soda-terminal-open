import type { WarehouseAbsoluteRetentionEvidence } from '../warehouse/discWarehouseEvidence'
import type { RetentionBlocker } from '../warehouse/absoluteDiscRetentionContract'
import { useI18n } from '../i18n'
import { blockerText, retentionMatch, score } from './warehouseRetentionCopy'

type Use = WarehouseAbsoluteRetentionEvidence['leadingUses'][number]

export function RetentionScoreDetails({
  evidence,
  use,
}: {
  evidence: WarehouseAbsoluteRetentionEvidence
  use?: Use
}) {
  const { t } = useI18n()
  if (evidence.reasonKind === 'approved_rarity_cleanup' || !use) return null
  const match = retentionMatch(use)
  if (match.kind !== 'score')
    return (
      <div
        className="warehouse-retention__score-facts"
        role="group"
        aria-label={t('warehouse.retention.statMatchHeading')}
      >
        <strong>{match.label}</strong>
      </div>
    )
  const fullyEnhanced = use.investment?.remainingNodes === 0
  const finalRangeKnown =
    Number.isFinite(use.possibleFinalScore.lower) && Number.isFinite(use.possibleFinalScore.upper)
  return (
    <div
      className="warehouse-retention__score-facts"
      role="group"
      aria-label={t('warehouse.retention.statMatchHeading')}
    >
      <dl className="warehouse-retention__scores">
        {match.label ? (
          <div>
            <dt>{t('warehouse.retention.scoreCurrent')}</dt>
            <dd>{match.label}</dd>
          </div>
        ) : null}
        {fullyEnhanced ? (
          <div>
            <dt className="sr-only">{t('warehouse.retention.scoreStatus')}</dt>
            <dd>{t('warehouse.retention.scoreMaxed')}</dd>
          </div>
        ) : finalRangeKnown ? (
          <div>
            <dt>{t('warehouse.retention.scoreRange')}</dt>
            <dd>
              {t('warehouse.retention.scoreRangeValue', {
                low: score(use.possibleFinalScore.lower),
                high: score(use.possibleFinalScore.upper),
              })}
            </dd>
          </div>
        ) : null}
        {use.investment && !fullyEnhanced ? (
          <div>
            <dt>{t('warehouse.retention.scoreRemaining')}</dt>
            <dd>
              {t('warehouse.retention.scoreRemainingValue', {
                count: use.investment.remainingNodes,
              })}
            </dd>
          </div>
        ) : null}
      </dl>
    </div>
  )
}

export function RetentionSourceDetails({
  evidence,
  blockers,
}: {
  evidence: WarehouseAbsoluteRetentionEvidence
  blockers: RetentionBlocker[]
  use?: Use
}) {
  const { t } = useI18n()
  if (evidence.reasonKind === 'approved_rarity_cleanup' || !blockers.length) return null
  const conditions = [
    ...new Set(blockers.map(blockerText).filter((text): text is string => !!text)),
  ]
  if (!conditions.length) return null
  return (
    <div role="group" aria-label={t('warehouse.retention.conditionsAria')}>
      <ul>
        {conditions.map((condition) => (
          <li key={condition}>{condition}</li>
        ))}
      </ul>
    </div>
  )
}
