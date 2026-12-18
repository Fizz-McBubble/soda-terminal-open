import type { ReactNode, RefObject } from 'react'
import { ArrowLeft } from 'lucide-react'
import { useI18n } from '../i18n'
import { TeamRatingLine } from './TeamRatingLine'

export function TeamPlanHeaderIdentity({
  title,
  headingRef,
  backButtonRef,
  teamRatingLabel,
  transitionNotice,
  onBack,
}: {
  title: string
  headingRef: RefObject<HTMLHeadingElement | null>
  backButtonRef: RefObject<HTMLButtonElement | null>
  teamRatingLabel?: string
  transitionNotice?: ReactNode
  onBack: () => void
}) {
  const { locale } = useI18n()
  return (
    <div className="optimizer-plan__team-identity">
      <button
        ref={backButtonRef}
        className="button button--secondary optimizer-plan__back-link"
        type="button"
        onClick={onBack}
      >
        <ArrowLeft size={16} aria-hidden="true" />{' '}
        {locale === 'en' ? 'Back to Team Loadouts' : '返回选择队伍'}
      </button>
      <div className="optimizer-plan__team-title-line">
        <h1 ref={headingRef} tabIndex={-1}>
          {title}
        </h1>
        <TeamRatingLine label={teamRatingLabel} />
        {typeof transitionNotice === 'string' ? (
          <span className="optimizer-plan__transition-notice" role="status">
            {transitionNotice}
          </span>
        ) : (
          transitionNotice
        )}
      </div>
    </div>
  )
}
