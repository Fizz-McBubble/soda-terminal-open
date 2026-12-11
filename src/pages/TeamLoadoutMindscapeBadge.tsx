import { useI18n } from '../i18n'
import type { MemberMindscapeDisplay } from './teamMemberMindscapePresentation'

/** The badge is an account fact. Reference targets stay beside the member, outside the portrait. */
export function TeamLoadoutMindscapeBadge({ display }: { display: MemberMindscapeDisplay }) {
  const { t } = useI18n()
  const actual = display.actualMindscape
  const label =
    actual === 'unknown'
      ? display.accessibleLabel
      : t('teams.mindscape.actualLabel', { label: display.accessibleLabel, value: actual })
  return (
    <span
      className={`f5v-box-team-mindscape-badge is-${display.status}`}
      role="img"
      aria-label={label}
      title={label}
    >
      {actual === 'unknown' ? '?' : actual}
    </span>
  )
}

/** Show the formation target directly beside the member; account state stays on the portrait. */
export function TeamLoadoutMindscapeSuggestion({ display }: { display: MemberMindscapeDisplay }) {
  const { t } = useI18n()
  if (display.referenceMindscape === undefined) return null
  return (
    <span className="team-execution__member-mindscape-suggestion">
      {t('teams.preview.refMindscape', { value: display.referenceMindscape })}
    </span>
  )
}
