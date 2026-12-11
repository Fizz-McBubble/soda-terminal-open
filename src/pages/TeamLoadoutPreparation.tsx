import type { AccountPlanningDraft } from '../accounts/types'
import type { CoreWarehouse } from '../accounts/coreFlow'
import { SavedPlanGraduationLabel } from './savedTeamGraduationPresentation'
import { currentSavedTeamRatingLabel } from './savedTeamRatingPresentation'
import { getAgentName } from '../i18n/localizedRosterNames'
import { savedPlanDisplayName } from '../application/savedPlanDisplayName'
import { TeamLoadoutRowContent } from './TeamLoadoutRowContent'
import { currentTeamCultivation } from '../application/formedCultivationGaps'
import type { TeamLoadoutOverviewItem } from './teamLoadoutOverviewTypes'
import { playerFacingBangbooLabel } from '../application/playerFacingLabels'
import { orderTeamMembersForDisplay } from '../application/teamMemberDisplayOrder'
import { useI18n } from '../i18n'

export { TeamConstraintResetPanel } from './TeamConstraintResetPanel'

type SavedTeamPlanSummary = Pick<
  AccountPlanningDraft,
  | 'id'
  | 'name'
  | 'selection'
  | 'teamPortfolioSnapshot'
  | 'teamExecutionSnapshot'
  | 'candidateWarehouse'
  | 'solutionContext'
>

export function TeamSavedPlanList({
  plans,
  onOpen,
  warehouse,
  publicItems,
}: {
  plans: readonly SavedTeamPlanSummary[]
  onOpen: (planId: string) => void
  warehouse?: CoreWarehouse
  /** Saved rows from the identity-checked current Query, if online analysis was allowed. */
  publicItems?: readonly TeamLoadoutOverviewItem[]
}) {
  const { locale, t } = useI18n()
  if (!plans.length) return null

  return (
    <section
      className="f5v-box-analysis-entry__saved-plans"
      aria-labelledby="saved-team-plans-title"
    >
      <header>
        <h2 id="saved-team-plans-title">{t('teams.saved.heading')}</h2>
        <p>{t('teams.saved.subtitle')}</p>
      </header>
      <div
        className="f5v-box-team-overview f5v-box-analysis-entry__saved-plan-list"
        role="list"
        aria-label={t('teams.saved.heading')}
      >
        {plans.map((plan) => {
          const portfolio = plan.teamPortfolioSnapshot
          const agentIds = portfolio
            ? portfolio.executions.flatMap((execution) =>
                orderTeamMembersForDisplay(
                  execution.memberIds,
                  (id) => id,
                  execution.deploymentOrder,
                ),
              )
            : orderTeamMembersForDisplay(
                plan.selection.agentIds,
                (id) => id,
                plan.teamExecutionSnapshot?.deploymentOrder,
              )
          const memberNames = agentIds.map(getAgentName).join(' · ')
          const bangbooSummary = portfolio
            ? portfolio.executions
                .map((execution) =>
                  execution.bangbooId
                    ? playerFacingBangbooLabel(execution.bangbooId)
                    : t('teams.saved.bangbooUnrecorded'),
                )
                .join(' · ')
            : null
          const savedDiscs = new Set(
            plan.candidateWarehouse?.loadouts
              .filter((member) => plan.selection.agentIds.includes(member.agentId))
              .flatMap((member) => member.discIds),
          )
          const discSummary = savedDiscs.size
            ? t('teams.saved.savedDiscs', { count: savedDiscs.size })
            : null
          const summary = portfolio
            ? t('teams.saved.portfolioSummary', {
                teams: portfolio.requestedTeamCount,
                members: memberNames,
                bangboos: bangbooSummary ?? '',
                discs: portfolio.uniquePhysicalDiscIds.length,
                total: portfolio.requestedTeamCount * 18,
              })
            : memberNames || t('teams.saved.membersUnrecorded')
          const rating = currentSavedTeamRatingLabel({
            plan: plan as AccountPlanningDraft,
            publicItem: publicItems?.find((item) => item.id === `saved:${plan.id}`),
          })
          const firstExecution = portfolio?.executions[0]
          const portraitAgentIds = portfolio
            ? (firstExecution?.memberIds ?? [])
            : plan.selection.agentIds
          const bangbooId = portfolio
            ? (firstExecution?.bangbooId ?? null)
            : plan.selection.bangbooId
          const item = {
            agentIds: portraitAgentIds,
            deploymentOrder: portfolio
              ? firstExecution?.deploymentOrder
              : plan.teamExecutionSnapshot?.deploymentOrder,
            formedTeamReference: portfolio ? undefined : plan.solutionContext?.formedTeamReference,
            currentMemberCultivation: warehouse
              ? currentTeamCultivation(portraitAgentIds, warehouse.roster)
              : undefined,
            bangbooId,
            bangbooLabel: bangbooId ? playerFacingBangbooLabel(bangbooId) : '',
          }
          return (
            <div key={plan.id} role="listitem">
              <button
                className="f5v-box-team-row"
                type="button"
                aria-label={t('teams.saved.openAria', {
                  title: savedPlanDisplayName(plan),
                  summary,
                  bangboo:
                    !portfolio && bangbooId
                      ? `${locale === 'en' ? ', ' : '，'}${playerFacingBangbooLabel(bangbooId)}`
                      : '',
                })}
                data-player-route={`/loadouts/plans/${encodeURIComponent(plan.id)}`}
                onClick={() => onOpen(plan.id)}
              >
                <TeamLoadoutRowContent
                  item={item}
                  title={savedPlanDisplayName(plan)}
                  rating={
                    rating ? <small className="f5v-box-team-reference">{rating}</small> : null
                  }
                  meta={
                    <>
                      <SavedPlanGraduationLabel
                        plan={plan}
                        warehouse={warehouse}
                        publicCompletion={
                          publicItems?.find((item) => item.id === `saved:${plan.id}`)
                            ?.graduationCompletion
                        }
                      />
                      {portfolio ? (
                        <small>{summary}</small>
                      ) : discSummary ? (
                        <small>{discSummary}</small>
                      ) : null}
                    </>
                  }
                />
              </button>
            </div>
          )
        })}
      </div>
    </section>
  )
}

export { TeamCompletionCandidates } from './TeamCompletionCandidates'
