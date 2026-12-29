import type { TrainingProps } from './ScheduledTraining'
import type { Assets } from '../backupReader/localAssets'
import { useF5AccountSummary } from '../../components/f5AccountSummaryContext'
import type { TrialProps } from './TeamTrial'
import { useId, useRef, useState, type ComponentType } from 'react'
import { createPortal } from 'react-dom'
import { ChevronRight, X } from 'lucide-react'
import { GameRank } from '../../components/GameRank'
import { VisualEntityImage } from '../../components/VisualEntityImage'
import { resolveAttributeLabel, resolveSpecialtyLabel } from '../../i18n/entityDictionary'
import { useAppLocale } from '../../i18n/useAppLocale'
import { scheduledAgents, type ScheduledAgent } from './scheduledAgents'
import './scheduledTraining.css'

export function ScheduledAgentCard({
  agent,
  backup,
  teamFirst = false,
  directory = false,
}: {
  agent: ScheduledAgent
  backup?: Assets
  teamFirst?: boolean
  directory?: boolean
}) {
  const account = useF5AccountSummary()
  const accountId = !backup && account && !account.hydrating ? account.accountId : null
  const canPlan = Boolean(backup || accountId)
  const [showTeam, setShowTeam] = useState(teamFirst)
  const [Trial, setTrial] = useState<ComponentType<TrialProps> | null>(null)
  const [trialError, setTrialError] = useState(false)
  const [visible, setVisible] = useState(false)
  const team = canPlan && showTeam
  function openTeam() {
    setShowTeam(true)
    if (Trial) return
    setTrialError(false)
    void import('./TeamTrial')
      .then((m) => setTrial(() => m.TeamTrial))
      .catch(() => setTrialError(true))
  }
  const locale = useAppLocale()
  const en = locale === 'en'
  const identity = [
    resolveAttributeLabel(agent.attribute, locale),
    resolveSpecialtyLabel(agent.specialty, locale),
  ]
    .filter(Boolean)
    .join(' · ')
  const name = en ? agent.englishName : agent.displayName
  const ref = useRef<HTMLDialogElement>(null)
  const title = useId()
  const [View, setView] = useState<ComponentType<TrainingProps> | null>(null)
  const [failed, setFailed] = useState(false)
  function load() {
    setFailed(false)
    void import('./ScheduledTraining')
      .then(({ ScheduledTraining }) => setView(() => ScheduledTraining))
      .catch(() => setFailed(true))
  }
  return (
    <>
      <button
        type="button"
        className={
          directory || backup ? 'scheduled-card' : 'scheduled-card scheduled-card--compact'
        }
        aria-haspopup="dialog"
        onClick={() => {
          setVisible(true)
          if (team) openTeam()
          if (!View) load()
          ref.current?.querySelector('.scheduled-training__body')?.scrollTo(0, 0)
          ref.current?.showModal()
        }}
      >
        <span className="scheduled-card__art" aria-hidden="true">
          <VisualEntityImage
            entityType="agent"
            entityId={agent.stableId}
            slotId={directory ? 'agent.factual-card' : 'agent.square-avatar'}
            consumer={directory ? 'agent-development.overview' : 'scheduled-training.card'}
            name={name}
            compactFallback
          />
        </span>
        <span className="scheduled-card__tag">{en ? 'Upcoming' : '即将登场'}</span>
        {agent.rarity && <GameRank rank={agent.rarity} />}
        <span className="scheduled-card__identity">
          <strong>{name}</strong>
          <small>{identity}</small>
        </span>
        <span className="scheduled-card__action">
          {team ? (en ? 'Try team' : '队伍试配') : en ? 'Plan materials' : '预估材料'}
          <ChevronRight size={15} aria-hidden="true" />
        </span>
      </button>
      {createPortal(
        <dialog
          ref={ref}
          className={'scheduled-training' + (team ? ' scheduled-training--team' : '')}
          onClose={() => setVisible(false)}
          aria-labelledby={title}
          onClick={(event) => {
            if (event.target === event.currentTarget) ref.current?.close()
          }}
        >
          <div className="scheduled-training__frame">
            <header>
              <div>
                <small>
                  {identity} · {agent.version} · {en ? 'CN server' : '国服'}
                </small>
                <h2 id={title}>
                  {name}{' '}
                  <span>
                    {team
                      ? en
                        ? 'Team preview'
                        : '前瞻试配'
                      : en
                        ? 'Material estimate'
                        : '材料预估'}
                  </span>
                </h2>
              </div>
              <button
                type="button"
                aria-label={en ? 'Close' : '关闭'}
                onClick={() => ref.current?.close()}
              >
                <X size={18} aria-hidden="true" />
              </button>
            </header>
            {View ? (
              <View
                key={
                  backup
                    ? 'file'
                    : JSON.stringify([account?.appSessionId, accountId, agent.stableId])
                }
                agent={agent}
                en={en}
                team={team}
                visible={visible}
                Trial={Trial}
                trialError={trialError}
                accountId={accountId}
                backup={backup}
                changeTeam={(next) => (next ? openTeam() : setShowTeam(false))}
              />
            ) : (
              <div className="scheduled-training__wait" role="status">
                {failed ? (
                  <button className="button" type="button" onClick={load}>
                    {en ? 'Retry' : '重新加载'}
                  </button>
                ) : en ? (
                  'Opening preview…'
                ) : (
                  '正在打开前瞻…'
                )}
              </div>
            )}
          </div>
        </dialog>,
        document.body,
      )}
    </>
  )
}

export function ScheduledBeforeImport() {
  const agents = scheduledAgents()
  return agents.length ? (
    <div className="scheduled-before-import">
      {agents.map((agent) => (
        <ScheduledAgentCard key={agent.stableId} agent={agent} />
      ))}
    </div>
  ) : null
}
