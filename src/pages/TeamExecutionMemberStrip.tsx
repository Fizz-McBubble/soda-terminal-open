import type { currentTeamCultivation } from '../application/formedCultivationGaps'
import { useI18n } from '../i18n'
import { useSecondarySurfaceCopy } from './secondarySurfaceCopy'
import { TeamMemberVisual } from './teamExecutionWorkspaceParts'
import { substitutesForMember } from './teamExecutionWorkspaceSubstitutes'
import type { TeamExecutionWorkspaceSurfaceProps } from './teamExecutionWorkspaceTypes'
import type { useTeamDiscAttributeLinkage } from './useTeamDiscAttributeLinkage'
import { resolveMemberMindscapeDisplay } from './teamMemberMindscapePresentation'
import {
  TeamLoadoutMindscapeBadge,
  TeamLoadoutMindscapeSuggestion,
} from './TeamLoadoutMindscapeBadge'

type MemberStripProps = Pick<
  TeamExecutionWorkspaceSurfaceProps,
  'view' | 'alternate' | 'targetTeamFit'
> & {
  headingId: string
  selectedMemberId: string
  currentCultivation: ReturnType<typeof currentTeamCultivation>
  linkage: Pick<
    ReturnType<typeof useTeamDiscAttributeLinkage>,
    'memberTabProps' | 'handleMemberTabKey'
  >
  onShowMember: () => void
  onSelectMember: (agentId: string) => void
}

export function TeamExecutionMemberStrip({
  view,
  alternate,
  targetTeamFit,
  headingId,
  selectedMemberId,
  currentCultivation,
  linkage: { memberTabProps, handleMemberTabKey },
  onShowMember,
  onSelectMember,
}: MemberStripProps) {
  const { t } = useI18n()
  const copy = useSecondarySurfaceCopy()
  return (
    <div
      className="team-execution__member-strip"
      role="tablist"
      aria-label={t('teamExec.selectMemberAria')}
    >
      {view.members.map((member, position) => {
        const substitutes = substitutesForMember(member, alternate)
        const mindscape = resolveMemberMindscapeDisplay(
          member.agentId,
          targetTeamFit?.formedTeamReference,
          currentCultivation[member.agentId],
        )
        return (
          <div className="team-execution__member-slot" key={member.agentId}>
            <button
              {...memberTabProps(headingId, member.agentId)}
              aria-controls={`${headingId}-panel`}
              tabIndex={selectedMemberId === member.agentId ? 0 : -1}
              aria-selected={selectedMemberId === member.agentId}
              onKeyDown={(event) => {
                if (handleMemberTabKey(event, view.members, position)) onShowMember()
              }}
              className={selectedMemberId === member.agentId ? 'is-selected' : ''}
              onClick={() => onSelectMember(member.agentId)}
            >
              <span className="team-execution__member-portrait">
                <TeamMemberVisual
                  agentId={member.agentId}
                  name={member.agentName}
                  className="team-execution__member-avatar"
                />
                <TeamLoadoutMindscapeBadge display={mindscape} />
              </span>
              <span className="team-execution__member-copy">
                <span className="team-execution__member-summary-line">
                  <strong className="team-execution__member-name">{member.agentName}</strong>
                  <TeamLoadoutMindscapeSuggestion display={mindscape} />
                  <span className="team-execution__member-status">
                    {t('teamExec.slotLabel', {
                      pos: position + 1,
                      status: copy(member.statusLabel),
                    })}
                  </span>
                </span>
              </span>
            </button>
            {substitutes.length ? (
              <div
                className="team-execution__replacement"
                aria-label={t('teamExec.substituteAria', { name: member.agentName })}
              >
                <span>{t('teamExec.substituteLabel')}</span>
                <div className="team-execution__replacement-list">
                  {substitutes.map((replacement) => {
                    const replacementTargetName =
                      alternate && !alternate.alternatives?.length && alternate.replacedAgentName
                        ? alternate.replacedAgentName
                        : member.agentName
                    const label = t('teamExec.replaceMember', {
                      replacement: replacement.agentName,
                      target: replacementTargetName,
                    })
                    const avatar = (
                      <TeamMemberVisual
                        agentId={replacement.agentId}
                        name={replacement.agentName}
                        className="team-execution__same-core-avatar"
                      />
                    )
                    return replacement.onSelect ? (
                      <button
                        key={`${replacement.targetAgentId}:${replacement.agentId}`}
                        type="button"
                        aria-label={label}
                        title={label}
                        onClick={replacement.onSelect}
                      >
                        {avatar}
                      </button>
                    ) : (
                      <span
                        key={`${replacement.targetAgentId}:${replacement.agentId}`}
                        title={label}
                        aria-label={label}
                      >
                        {avatar}
                      </span>
                    )
                  })}
                </div>
              </div>
            ) : null}
          </div>
        )
      })}
    </div>
  )
}
