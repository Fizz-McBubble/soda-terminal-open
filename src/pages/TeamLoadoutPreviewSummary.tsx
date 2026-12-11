import { playerFacingAgentLabel } from '../application/playerFacingLabels'
import type { TeamLoadoutOverviewItem } from './teamLoadoutOverviewTypes'
import { VisualEntityImage } from '../components/VisualEntityImage'
import { TeamLoadoutMindscapeBadge } from './TeamLoadoutMindscapeBadge'
import { resolveMemberMindscapeDisplay } from './teamMemberMindscapePresentation'
import {
  presentTeamDecision,
  type TeamDecisionPresentation,
} from './teamLoadoutVisibleDecisionText'
import { useI18n } from '../i18n'
import { localizedTeamRoleLabel } from './teamLoadoutI18n'

export function TeamLoadoutPreviewMembers({
  item,
  agentIds,
  presentation,
}: {
  item: TeamLoadoutOverviewItem
  agentIds: readonly string[]
  presentation?: TeamDecisionPresentation
}) {
  const { locale, t } = useI18n()
  const roles = (presentation ?? presentTeamDecision(item)).roles
  return (
    <div className="f5v-box-team-preview__members">
      <ol className="f5v-box-team-member-lineup" aria-label={t('teams.preview.membersAria')}>
        {agentIds.map((agentId) => {
          const role = roles.find((entry) => entry.agentId === agentId)
          const agentDisplayName =
            locale === 'en'
              ? playerFacingAgentLabel(agentId)
              : (role?.name ?? playerFacingAgentLabel(agentId))
          const mindscape = resolveMemberMindscapeDisplay(
            agentId,
            item.formedTeamReference,
            item.currentMemberCultivation?.[agentId],
          )
          return (
            <li key={agentId} data-team-member-id={agentId}>
              <span className="f5v-box-team-member-visual">
                <VisualEntityImage
                  entityType="agent"
                  entityId={agentId}
                  name={agentDisplayName}
                  slotId="agent.square-avatar"
                  consumer="box.team-overview"
                />
                <TeamLoadoutMindscapeBadge display={mindscape} />
              </span>
              <div>
                <div className="f5v-box-team-member-name-line">
                  <h3>{agentDisplayName}</h3>
                  {mindscape.referenceMindscape === undefined ? null : (
                    <span
                      className="f5v-box-team-member-reference-mindscape"
                      title={t('teams.preview.refMindscapeTitle')}
                    >
                      {t('teams.preview.refMindscape', { value: mindscape.referenceMindscape })}
                    </span>
                  )}
                </div>
                {role?.label ? (
                  <span className="f5v-box-team-member-role">
                    {localizedTeamRoleLabel(role.label)}
                  </span>
                ) : null}
              </div>
            </li>
          )
        })}
      </ol>
      {!item.bangbooId && !item.bangbooAlternativeIds?.length ? (
        <p className="f5v-box-team-bangboo-direction">
          {item.bangbooReason ?? t('teams.preview.bangbooUnselected')}
        </p>
      ) : null}
    </div>
  )
}
