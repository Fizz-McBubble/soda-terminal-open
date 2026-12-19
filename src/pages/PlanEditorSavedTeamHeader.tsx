import type { RefObject, ReactNode } from 'react'
import type { NavigateFunction } from 'react-router-dom'
import { useI18n } from '../i18n'
import { SavedEditProgress } from './optimizer/SavedEditScope'
import { useSavedEdit } from './optimizer/useSavedEdit'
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
}: {
  backButton: RefObject<HTMLButtonElement | null>
  heading: RefObject<HTMLHeadingElement | null>
  navigate: NavigateFunction
  back: string
  name: string
  teamRatingLabel: string | undefined
  deleteAction: ReactNode
  onEditPlan?: () => void
  standardReferenceControl?: ReactNode
}) {
  const edit = useSavedEdit()
  const { t } = useI18n()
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
        {edit?.active ? (
          <SavedEditProgress />
        ) : (
          <>
            {standardReferenceControl}
            {onEditPlan ? (
              <button
                type="button"
                className="button button--primary"
                onClick={edit ? () => edit.set(true) : onEditPlan}
              >
                {t('planHeader.rematch')}
              </button>
            ) : (
              <span className="optimizer-plan__stale-state">{t('planHeader.savedLoadout')}</span>
            )}
            {deleteAction}
          </>
        )}
      </div>
    </header>
  )
}
