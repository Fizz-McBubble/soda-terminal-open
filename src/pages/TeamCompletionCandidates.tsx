import { useState } from 'react'
import { getAgentName } from '../i18n/localizedRosterNames'
import { VisualEntityImage } from '../components/VisualEntityImage'
import { ExplanationPopover } from '../components/ExplanationPopover'
import type { TeamLoadoutCompletionCandidate } from './teamLoadoutCompletionCandidates'
import { TEAM_RECOMMENDATION_PAGE_SIZE, TeamLoadoutPagination } from './TeamLoadoutPagination'
import { normalizeVisibleDecisionLines } from './teamLoadoutVisibleDecisionText'
import { useI18n } from '../i18n'

export function TeamCompletionCandidates({
  candidates,
}: {
  candidates: readonly TeamLoadoutCompletionCandidate[]
}) {
  if (!candidates.length) return null
  // Content identity resets pagination for a new group without resetting on a cloned array.
  const identity = JSON.stringify(
    candidates.map(({ id, ownedAgentIds, missingAgentIds }) => [
      id,
      ownedAgentIds,
      missingAgentIds,
    ]),
  )
  return <TeamCompletionCandidatesPage key={identity} candidates={candidates} />
}

function TeamCompletionCandidatesPage({
  candidates,
}: {
  candidates: readonly TeamLoadoutCompletionCandidate[]
}) {
  const { locale, t } = useI18n()
  const [page, setPage] = useState(1)
  const pageCount = Math.ceil(candidates.length / TEAM_RECOMMENDATION_PAGE_SIZE)
  const currentPage = Math.min(page, pageCount)
  const visibleCandidates = candidates.slice(
    (currentPage - 1) * TEAM_RECOMMENDATION_PAGE_SIZE,
    currentPage * TEAM_RECOMMENDATION_PAGE_SIZE,
  )
  const sep = locale === 'en' ? ', ' : '、'

  return (
    <section className="f5v-box-team-completion" aria-labelledby="f5v-box-team-completion-title">
      <header>
        <h3 id="f5v-box-team-completion-title" tabIndex={-1}>
          {t('teams.completion.heading')}
        </h3>
        <p>{t('teams.completion.subtitle')}</p>
      </header>
      <ul>
        {visibleCandidates.map((candidate) => {
          const conditions = normalizeVisibleDecisionLines(candidate.sourceConditions, 'condition')
          const accountReferenceNotes = normalizeVisibleDecisionLines(
            candidate.accountReferenceNotes,
            'condition',
          )
          const ownedNames = candidate.ownedAgentIds.map(getAgentName).join(sep)
          const ownedTooltip = t('teams.completion.ownedTooltip', { agents: ownedNames })
          const candidateTitle =
            locale === 'en'
              ? [...candidate.ownedAgentIds, ...candidate.missingAgentIds.slice(0, 1)]
                  .map(getAgentName)
                  .join(' · ')
              : candidate.label
          return (
            <li
              key={candidate.id}
              data-failure-code={candidate.failureCode}
              data-source-ids={candidate.sourceIds.join(',')}
            >
              <div className="f5v-box-team-completion__identities" aria-hidden="true">
                {[...candidate.ownedAgentIds, ...candidate.missingAgentIds].map((agentId) => (
                  <VisualEntityImage
                    key={agentId}
                    className={`f5v-box-team-completion__team-portrait${candidate.missingAgentIds.includes(agentId) ? ' is-missing' : ''}`}
                    entityType="agent"
                    entityId={agentId}
                    name={getAgentName(agentId)}
                    slotId="agent.square-avatar"
                    consumer="box.team-overview"
                  />
                ))}
              </div>
              <div className="f5v-box-team-completion__copy">
                <strong className="f5v-box-team-completion__candidate-label">
                  {candidateTitle}
                </strong>
                <div className="f5v-box-team-completion__summary">
                  <span
                    className="f5v-box-team-completion__owned"
                    title={ownedTooltip}
                    aria-label={ownedTooltip}
                  >
                    {t('teams.completion.ownedCount', { count: candidate.ownedAgentIds.length })}
                  </span>
                  <CompletionMemberRow
                    label={t('teams.completion.missingLabel')}
                    note={
                      candidate.missingRole !== 'core' && candidate.missingAgentIds.length > 1
                        ? t('teams.completion.anyOne')
                        : undefined
                    }
                    agentIds={candidate.missingAgentIds}
                    tone="missing"
                  />
                  {conditions.length || accountReferenceNotes.length ? (
                    <ExplanationPopover
                      label={t('teams.completion.conditionsLabel')}
                      title={t('teams.completion.conditionsTitle')}
                      className="f5v-box-completion-condition"
                    >
                      {accountReferenceNotes.map((note) => (
                        <p key={note}>{note}</p>
                      ))}
                      {conditions.length ? (
                        <ul>
                          {conditions.map((condition) => (
                            <li key={condition}>{condition}</li>
                          ))}
                        </ul>
                      ) : null}
                    </ExplanationPopover>
                  ) : null}
                </div>
              </div>
            </li>
          )
        })}
      </ul>
      <TeamLoadoutPagination
        label={t('teams.completion.paginationAria')}
        page={currentPage}
        pageCount={pageCount}
        onPageChange={setPage}
      />
    </section>
  )
}

function CompletionMemberRow({
  label,
  note,
  agentIds,
  tone,
}: {
  label: string
  note?: string
  agentIds: readonly string[]
  tone: 'owned' | 'missing'
}) {
  return (
    <div className={`f5v-box-team-completion__member-row is-${tone}`}>
      <span className="f5v-box-team-completion__member-label">
        {label}
        {note ? <small>{note}</small> : null}
      </span>
      <span className="f5v-box-team-completion__member-identities">
        {agentIds.map((agentId) => (
          <span className="f5v-box-team-completion__member-identity" key={agentId}>
            <span>{getAgentName(agentId)}</span>
          </span>
        ))}
      </span>
    </div>
  )
}
