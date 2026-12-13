import { useSearchParams } from 'react-router-dom'
import { useI18n } from '../../i18n'
import { getAgentName } from '../../i18n/localizedRosterNames'
import type { LastCompleteAnalysis } from '../teamAnalysisSession'

export function useWarehouseTeamOrigin(result: LastCompleteAnalysis['result']) {
  const { t } = useI18n()
  const [params] = useSearchParams()
  const discId = params.get('discId')
  const agent = params.get('agent')
  // The overview may already be cached. Apply this navigation to its visible variants
  // without starting another analysis or claiming that a disc has been equipped.
  const hasSourceDisc = discId && result.warehouse.discs.some((disc) => disc.id === discId)
  const fromDisc =
    hasSourceDisc &&
    agent &&
    result.warehouse.roster.agents.some((a) => a.owned && a.agentId === agent)
      ? agent
      : null
  const context = result.presentationContext
  const originNote = fromDisc
    ? null
    : context?.agentId
      ? t('warehouse.review.agentOrigin', { agent: getAgentName(context.agentId) })
      : context?.discId
        ? t('warehouse.review.discOrigin')
        : context?.planId
          ? t('warehouse.review.planOrigin')
          : result.overviewModel.contextNote
  const initialUiState = fromDisc
    ? {
        selectedId: null,
        recommendedQuery: getAgentName(fromDisc),
        onlyFavorites: false,
        activeVariants: {},
        selectedBangboos: result.overviewUiState?.selectedBangboos,
        recommendedPage: 1,
      }
    : result.overviewUiState
  return { discId: hasSourceDisc ? discId : null, fromDisc, originNote, initialUiState }
}
