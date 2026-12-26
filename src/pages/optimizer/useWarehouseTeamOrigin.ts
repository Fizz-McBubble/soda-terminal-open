import { useLocation, useSearchParams } from 'react-router-dom'
import { useI18n } from '../../i18n'
import { getAgentName } from '../../i18n/localizedRosterNames'
import type { LastCompleteAnalysis } from '../teamAnalysisSession'

// This navigation carries only a search. The formal fit still reads current warehouse facts.
export function ownedTeamSearch(
  input: unknown,
  warehouse?: LastCompleteAnalysis['result']['warehouse'],
): string[] | null {
  if (!warehouse?.accountId || !input || typeof input !== 'object') return null
  const { accountId, agentIds } = input as { accountId?: unknown; agentIds?: unknown }
  if (
    accountId !== warehouse.accountId ||
    !Array.isArray(agentIds) ||
    agentIds.length !== 3 ||
    new Set(agentIds).size !== 3 ||
    !agentIds.every((id) => {
      if (typeof id !== 'string' || !id) return false
      const rows = warehouse.roster.agents.filter((a) => a.agentId === id)
      return rows.length === 1 && rows[0]!.owned
    })
  )
    return null
  return agentIds
}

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
  const navigation = useLocation().state?.teamSearch
  const fromTeam = discId ? null : ownedTeamSearch(navigation, result.warehouse)
  const context = result.presentationContext
  const originNote =
    fromDisc || fromTeam
      ? null
      : context?.agentId
        ? t('warehouse.review.agentOrigin', { agent: getAgentName(context.agentId) })
        : context?.discId
          ? t('warehouse.review.discOrigin')
          : context?.planId
            ? t('warehouse.review.planOrigin')
            : result.overviewModel.contextNote
  const initialUiState =
    fromDisc || fromTeam
      ? {
          selectedId: null,
          recommendedQuery: fromTeam
            ? fromTeam.map(getAgentName).join(' + ')
            : getAgentName(fromDisc!),
          onlyFavorites: false,
          activeVariants: {},
          selectedBangboos: result.overviewUiState?.selectedBangboos,
          recommendedPage: 1,
        }
      : result.overviewUiState
  return { discId: hasSourceDisc ? discId : null, fromDisc, fromTeam, originNote, initialUiState }
}
