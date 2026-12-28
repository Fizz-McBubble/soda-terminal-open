import { getAgentName } from '../../i18n/localizedRosterNames'
import { useI18n } from '../../i18n'

import { useNavigate } from 'react-router-dom'

import { type TeamAnalysisResult } from '../teamAnalysisSession'

export function TeamScopeActions({
  result,
  discId,
  remainingBoxSelector,
  reanalyze,
  startAnalysis,
}: {
  result: TeamAnalysisResult
  discId?: string | null
  remainingBoxSelector: React.ReactNode
  reanalyze?: (() => void) | undefined
  startAnalysis: () => void
}) {
  const { t, locale } = useI18n()
  const navigate = useNavigate()
  return (
    <div className="f5v-remaining-box-toolbar">
      {discId && (
        <button
          type="button"
          className="button button--quiet"
          onClick={() =>
            navigate('/warehouse/discs', {
              state: { warehouseReturn: { accountId: result.warehouse.accountId, discId } },
            })
          }
        >
          {t('warehouse.review.back')}
        </button>
      )}
      {remainingBoxSelector}
      {reanalyze ? (
        <button
          className="button button--secondary f5v-box-analysis-entry__secondary-action"
          type="button"
          onClick={reanalyze}
        >
          {t('warehouse.header.reanalyze')}
        </button>
      ) : null}
      {result.reservations?.length ? (
        <div className="f5v-remaining-box__status" role="status">
          <span>
            <span>{t('warehouse.review.reserved', { count: result.reservations.length })}</span>
            {result.reservations.map(({ planId, memberIds, discIds }) => (
              <strong key={planId} className="f5v-remaining-box__reserved-team">
                {memberIds.map(getAgentName).join(' · ')}
                {locale === 'en'
                  ? ' · ' + discIds.length + ' Discs'
                  : ' · ' + discIds.length + ' 张盘'}
              </strong>
            ))}
          </span>
          <button
            className="button button--secondary f5v-box-analysis-entry__secondary-action"
            type="button"
            onClick={() => startAnalysis()}
          >
            {t('warehouse.review.allAgents')}
          </button>
        </div>
      ) : null}
    </div>
  )
}
