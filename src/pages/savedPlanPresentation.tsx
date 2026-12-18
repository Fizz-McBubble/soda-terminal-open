import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { CoreWarehouse } from '../accounts/coreFlow'
import type { AccountPlanningDraft } from '../accounts/types'
import { readTeamPortfolioPlanningAllocation } from '../accounts/publicTeamPortfolioPlanningAllocation'
import { savedPlanDisplayName } from '../application/savedPlanDisplayName'
import { useI18n } from '../i18n'
import { SavedPortfolioPlanTeams } from './SavedPortfolioPlanTeams'

export function SavedPortfolioPlan({
  warehouse,
  plan,
  deleteAction,
}: {
  warehouse: CoreWarehouse
  plan: AccountPlanningDraft
  readOnly: boolean
  deleteAction?: ReactNode
}) {
  const { locale } = useI18n()
  const isEn = locale === 'en'
  const snapshot = plan.teamPortfolioSnapshot
  if (!snapshot) return null
  const savedAllocation = readTeamPortfolioPlanningAllocation(plan, warehouse)
  return (
    <section
      className="optimizer-flow optimizer-portfolio"
      aria-label={isEn ? 'Saved multi-team plan' : '已保存多队方案'}
    >
      <Link to="/loadouts/team">{isEn ? 'Back to team overview' : '返回队伍结果总览'}</Link>
      <header className="optimizer-portfolio__heading">
        <div>
          <h1>{savedPlanDisplayName(plan)}</h1>
          <p>
            {isEn
              ? `Saved ${snapshot.requestedTeamCount}-team simultaneous plan.`
              : `已保存 ${snapshot.requestedTeamCount} 队同时出战方案。`}
          </p>
        </div>
        {deleteAction ? <div className="optimizer-plan__team-actions">{deleteAction}</div> : null}
      </header>
      {savedAllocation.status === 'incomplete' ? (
        <p role="status">
          {isEn
            ? 'Some saved members or Drive Discs could not be verified.'
            : '部分已保存成员或驱动盘无法核对。'}
        </p>
      ) : null}
      <SavedPortfolioPlanTeams
        plan={plan}
        warehouse={warehouse}
        allocation={savedAllocation.allocation}
        discRecommendations={plan.teamPortfolioBuildIntent?.recommendations}
      />
    </section>
  )
}
