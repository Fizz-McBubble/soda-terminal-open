import { useRef, type ComponentProps, type ReactNode } from 'react'
import { useI18n } from '../i18n'
import { TeamPlanHeaderIdentity } from './TeamPlanHeaderIdentity'
import { TeamPlanRecoveryStatus } from './TeamPlanRecoveryStatus'

/** Aligned recovery shell reusing TeamPlanHeaderIdentity so headers never wrap awkwardly. */
export function TeamPlanRecoveryView({
  title,
  teamRatingLabel,
  usingRemainingBox,
  buildSelectionControl,
  onBack,
  recoveryProps,
}: {
  title: string
  teamRatingLabel?: string
  usingRemainingBox: boolean
  buildSelectionControl: ReactNode
  onBack: () => void
  recoveryProps: ComponentProps<typeof TeamPlanRecoveryStatus>
}) {
  const { t } = useI18n()
  const headingRef = useRef<HTMLHeadingElement>(null)
  const backButtonRef = useRef<HTMLButtonElement>(null)
  return (
    <section className="optimizer-flow optimizer-plan">
      <header className="optimizer-plan__team-heading">
        <TeamPlanHeaderIdentity
          title={title}
          headingRef={headingRef}
          backButtonRef={backButtonRef}
          teamRatingLabel={teamRatingLabel}
          onBack={onBack}
        />
        {buildSelectionControl || usingRemainingBox ? (
          <div className="optimizer-plan__team-actions">
            {buildSelectionControl}
            {usingRemainingBox ? (
              <span className="f5v-remaining-box-badge">{t('planHeader.anotherTeam')}</span>
            ) : null}
          </div>
        ) : null}
      </header>
      <TeamPlanRecoveryStatus {...recoveryProps} />
    </section>
  )
}
