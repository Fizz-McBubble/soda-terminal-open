import type { RefObject, ReactNode } from 'react'
import type { NavigateFunction } from 'react-router-dom'
import { useI18n } from '../i18n'
import { TeamPlanHeaderIdentity } from './TeamPlanHeaderIdentity'

export function PlanEditorSavedTeamHeader({
  backButton,
  heading,
  navigate,
  back,
  name,
  teamRatingLabel,
  deleteAction,
  standardReferenceControl,
  onEditPlan,
  onReviewSavedRating,
}: {
  backButton: RefObject<HTMLButtonElement | null>
  heading: RefObject<HTMLHeadingElement | null>
  navigate: NavigateFunction
  back: string
  name: string
  teamRatingLabel: string | undefined
  deleteAction: ReactNode
  onEditPlan?: () => void
  onReviewSavedRating?: () => void
  standardReferenceControl?: ReactNode
}) {
  const { t, locale } = useI18n()
  return (
    <header className="optimizer-plan__team-heading">
      <TeamPlanHeaderIdentity
        title={name}
        headingRef={heading}
        backButtonRef={backButton}
        teamRatingLabel={teamRatingLabel}
        onBack={() => navigate(back)}
      />
      <div className="optimizer-plan__team-actions">
        {standardReferenceControl}
        {onEditPlan ? (
          <button type="button" className="button button--primary" onClick={onEditPlan}>
            {locale === 'en' ? 'Edit & Re-match' : '编辑 / 修改方案'}
          </button>
        ) : null}
        {onReviewSavedRating ? (
          <button type="button" className="button button--secondary" onClick={onReviewSavedRating}>
            {t('planHeader.readCurrentRating')}
          </button>
        ) : !onEditPlan ? (
          <span className="optimizer-plan__stale-state">{t('planHeader.savedLoadout')}</span>
        ) : null}
        {deleteAction}
      </div>
    </header>
  )
}
