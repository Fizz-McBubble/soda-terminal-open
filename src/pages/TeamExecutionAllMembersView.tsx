import type { RefObject } from 'react'
import type { DiscStatMatch } from '../features/agentDevelopmentGolden/types'
import { resolveAgentElement } from '../application/agentElementAtmosphere'
import { useI18n } from '../i18n'
import type {
  TeamExecutionDiscPresentation,
  TeamExecutionPresentation,
} from './teamExecutionPresentation'
import {
  MissingTeamDiscsNotice,
  TeamExecutionDiscCard,
  TeamExecutionViewToggle,
  TeamMemberVisual,
  WEngineVisual,
} from './teamExecutionWorkspaceParts'

export type TeamExecutionAllMembersViewProps = {
  shareTeam?: React.ReactNode
  discComparison?: React.ReactNode
  view: TeamExecutionPresentation
  headingId: string
  descriptionId: string
  loadoutHeadingRef: RefObject<HTMLHeadingElement | null>
  hasCompleteTeamLoadout: boolean
  loadoutProgressLabel: string
  expectedDiscCount: number
  selectedDiscId: string | null
  discStatMatches: ReadonlyMap<TeamExecutionDiscPresentation, DiscStatMatch>
  onSelectDisc: (disc: TeamExecutionDiscPresentation, memberId: string) => void
  onDeselect: () => void
  onSelectMemberView: (memberId?: string) => void
  onSelectTeamView: () => void
}

export function TeamExecutionAllMembersView({
  shareTeam,
  discComparison,
  view,
  headingId,
  descriptionId,
  loadoutHeadingRef,
  hasCompleteTeamLoadout,
  loadoutProgressLabel,
  expectedDiscCount,
  selectedDiscId,
  discStatMatches,
  onSelectDisc,
  onDeselect,
  onSelectMemberView,
  onSelectTeamView,
}: TeamExecutionAllMembersViewProps) {
  const { t } = useI18n()
  return (
    <div className="team-execution__all-members" aria-label={t('teamExec.allMembersAria')}>
      <header className="team-execution__loadout-heading">
        <div>
          <h2 ref={loadoutHeadingRef} id={headingId} tabIndex={-1}>
            {t('teamExec.allMembersTitle')}
          </h2>
          {hasCompleteTeamLoadout ? (
            discComparison
          ) : (
            <p id={descriptionId}>{loadoutProgressLabel}</p>
          )}
        </div>
        <div className="soda-squad-actions">{shareTeam}<TeamExecutionViewToggle
          activeView="team"
          activeKey="team"
          expectedDiscCount={expectedDiscCount}
          onSelectMemberView={() => onSelectMemberView()}
          onSelectTeamView={onSelectTeamView}
        /></div>
      </header>
      {view.members.map((member) => (
        <article
          key={member.agentId}
          data-agent-element={resolveAgentElement(member.agentId, member.agentName)}
        >
          <header>
            <div className="team-execution__all-member-identity">
              <TeamMemberVisual
                agentId={member.agentId}
                name={member.agentName}
                className="team-execution__all-member-avatar"
              />
              <h4>{member.agentName}</h4>
            </div>
            <div className="team-execution__all-member-engine">
              <WEngineVisual
                className="team-execution__all-member-engine-visual"
                engineId={member.suggestedWEngineId}
                name={member.suggestedWEngineLabel}
              />
              <span>{member.suggestedWEngineLabel}</span>
            </div>
            <button
              className="team-execution__member-detail-action"
              type="button"
              onClick={() => onSelectMemberView(member.agentId)}
            >
              {t('teamExec.viewMemberLoadout')}
            </button>
          </header>
          {member.discFacts.length > 0 ? (
            <ol aria-label={t('teamExec.memberDiscsAria', { name: member.agentName })}>
              {member.discFacts.map((disc) => (
                <TeamExecutionDiscCard
                  condensed
                  disc={disc}
                  key={disc.id}
                  selected={selectedDiscId === disc.id}
                  statMatch={discStatMatches.get(disc)}
                  onSelect={() => onSelectDisc(disc, member.agentId)}
                  onDeselect={onDeselect}
                />
              ))}
            </ol>
          ) : null}
          <MissingTeamDiscsNotice count={member.missingDiscIds.length} />
        </article>
      ))}
    </div>
  )
}
