import { useId, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { VisualEntityImage } from '../components/VisualEntityImage'
import type { DiscStatMatch } from '../features/agentDevelopmentGolden/types'
import { DevelopmentDiscCard } from '../features/agentDevelopmentGolden/DevelopmentDiscCard'
import {
  resolveAgentName,
  resolveDisplayStatLabel,
  resolveDriveDiscSetName,
  useI18n,
} from '../i18n'
import '../features/agentDevelopmentGolden/development-disc-card.css'
import type { TeamExecutionDiscPresentation } from './teamExecutionPresentation'
import { formatTeamExecutionNumberText } from './teamExecutionPlayerText'
import './team-execution-disc-card.interaction.css'

export function TeamExecutionDiscCard({
  disc,
  condensed = false,
  selected = false,
  statMatch,
  onSelect,
  onDeselect,
}: {
  disc: TeamExecutionDiscPresentation
  condensed?: boolean
  selected?: boolean
  statMatch?: DiscStatMatch
  onSelect?: () => void
  onDeselect?: () => void
}) {
  const { locale, t } = useI18n()
  const [expanded, setExpanded] = useState(false)
  const detailId = useId()
  const highlighted = Boolean(statMatch)
  const statusLabel =
    disc.state === 'keep'
      ? t('teamExec.discState.keep')
      : disc.state === 'borrow'
        ? t('teamExec.discState.borrow')
        : disc.state === 'recorded'
          ? t('teamExec.discState.recorded')
          : t('teamExec.discState.change')
  const mainValue = formatTeamExecutionNumberText(disc.mainValue)
  const hitCount = /^(\d+) 次命中$/u.exec(disc.effective)?.[1]
  const displayedDisc = {
    ...disc,
    mainValue,
    score: disc.score === undefined ? undefined : Number(formatTeamExecutionNumberText(disc.score)),
    effective: hitCount
      ? t('dev.loadout.hitsCount', { count: Number(hitCount) })
      : formatTeamExecutionNumberText(disc.effective),
    subs: disc.subs.map((sub) => ({
      ...sub,
      value: formatTeamExecutionNumberText(sub.value),
    })),
  }
  const localizedSet =
    locale === 'en' && disc.visual?.entityId
      ? resolveDriveDiscSetName(disc.visual.entityId, disc.set, locale)
      : disc.set
  const localizedMain = locale === 'en' ? resolveDisplayStatLabel(disc.main, { locale }) : disc.main
  if (!condensed) {
    const isInteractive = Boolean(onSelect)
    return (
      <li
        aria-label={t('teamExec.discAria', { slot: disc.slot, state: statusLabel })}
        className={`team-execution__disc-card team-execution__shared-disc is-${disc.state}${
          selected ? ' is-selected' : ''
        }${highlighted ? ' is-stat-matched' : ''}`}
        tabIndex={isInteractive ? 0 : undefined}
        role={isInteractive ? 'button' : undefined}
        aria-pressed={isInteractive ? selected : undefined}
        data-selected={selected ? 'true' : undefined}
        data-stat-matched={highlighted ? 'true' : undefined}
        onClick={
          isInteractive
            ? (event) => {
                if ((event.target as HTMLElement).closest('.development-disc-card__user')) return
                onSelect?.()
              }
            : undefined
        }
        onKeyDown={
          isInteractive
            ? (event) => {
                if (event.target !== event.currentTarget) return
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault()
                  onSelect?.()
                } else if (event.key === 'Escape') {
                  event.preventDefault()
                  onDeselect?.()
                }
              }
            : undefined
        }
      >
        <DevelopmentDiscCard
          disc={displayedDisc}
          statMatch={statMatch}
          slotAction={disc.state === 'borrow' || disc.state === 'change' ? statusLabel : undefined}
          conflictContext="equipment_or_plan"
          consumer="box.team-workspace"
        />
      </li>
    )
  }
  const borrowedFrom =
    disc.state === 'borrow'
      ? disc.conflicts?.find(
          ({ usage }) => usage === 'current_equipment' || usage === 'equipment_and_plan',
        )
      : undefined
  const borrowedLabel = borrowedFrom
    ? t('teamExec.discBorrowedFrom', {
        name: resolveAgentName(borrowedFrom.agentId, borrowedFrom.name, locale),
      })
    : undefined
  const matchedSub = statMatch?.subs.indexOf(true) ?? -1
  const summarySubstat = displayedDisc.subs[matchedSub === -1 ? 0 : matchedSub]
  return (
    <li
      aria-label={t('teamExec.discAria', { slot: disc.slot, state: statusLabel })}
      className={`team-execution__disc-card is-${disc.state} is-expandable${
        expanded ? ' is-expanded' : ''
      }${selected ? ' is-selected' : ''}${highlighted ? ' is-stat-matched' : ''}`}
      data-expanded={expanded ? 'true' : 'false'}
      data-selected={selected ? 'true' : undefined}
      data-stat-matched={highlighted ? 'true' : undefined}
    >
      <button
        aria-controls={detailId}
        aria-expanded={expanded}
        aria-pressed={selected}
        aria-label={t('teamExec.discToggleAria', {
          action: expanded ? t('teamExec.discToggleCollapse') : t('teamExec.discToggleExpand'),
          slot: disc.slot,
          set: localizedSet,
        })}
        aria-description={borrowedLabel}
        className="team-execution__disc-toggle"
        onClick={() => {
          setExpanded((current) => !current)
          onSelect?.()
        }}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.preventDefault()
            event.stopPropagation()
            onDeselect?.()
          }
        }}
        type="button"
      >
        <span className="team-execution__disc-summary-heading">
          <span>{t('teamExec.discSlotLevel', { slot: disc.slot, level: disc.level })}</span>
          <span className="team-execution__disc-summary-meta">
            {(disc.grade !== '未评定' || disc.score !== undefined) && (
              <b>
                {disc.score === undefined
                  ? disc.grade
                  : disc.grade === '未评定'
                    ? t('teamExec.discScore', { score: formatTeamExecutionNumberText(disc.score) })
                    : `${disc.grade} · ${formatTeamExecutionNumberText(disc.score)}`}
              </b>
            )}
            <span className="team-execution__disc-state">{statusLabel}</span>
            <span aria-hidden="true" className="team-execution__disc-summary-action">
              {expanded ? t('teamExec.discToggleCollapse') : t('teamExec.discDetails')}
              <ChevronDown aria-hidden="true" size={13} />
            </span>
          </span>
        </span>
        <span className="team-execution__disc-summary-main">
          {disc.visual ? (
            <VisualEntityImage
              className="team-execution__disc-summary-visual"
              entityId={disc.visual.entityId}
              entityType={disc.visual.entityType}
              name={localizedSet}
              slotId="drive-disc-set.icon"
              consumer="box.team-workspace"
            />
          ) : null}
          <span className="team-execution__disc-summary-set">{localizedSet}</span>
          <strong data-linked={statMatch?.main || undefined}>{localizedMain}</strong>
          <b data-linked={statMatch?.main || undefined}>{mainValue}</b>
        </span>
        <span
          className="team-execution__disc-substats-summary"
          data-linked={matchedSub >= 0 || undefined}
        >
          {summarySubstat
            ? t('teamExec.discMoreSubs', {
                name:
                  locale === 'en'
                    ? resolveDisplayStatLabel(summarySubstat.name, { locale })
                    : summarySubstat.name,
                value: summarySubstat.value,
                count: Math.max(0, displayedDisc.subs.length - 1),
              })
            : t('teamExec.discNoSubs')}
        </span>
        {borrowedLabel ? (
          <span className="team-execution__disc-substats-summary">{borrowedLabel}</span>
        ) : null}
      </button>
      <div
        aria-label={t('teamExec.discFullAria', { slot: disc.slot })}
        className="team-execution__disc-detail"
        hidden={!expanded}
        id={detailId}
      >
        {expanded ? (
          <>
            <DevelopmentDiscCard
              disc={displayedDisc}
              statMatch={statMatch}
              conflictContext="equipment_or_plan"
              consumer="box.team-workspace"
            />
            <div className="team-execution__disc-detail-state">
              <span>{statusLabel}</span>
              {/\d/.test(displayedDisc.effective) ? (
                <span title={t('discCard.effectiveSubsTitle')}>
                  {t('discCard.effectiveSubs', { value: displayedDisc.effective })}
                </span>
              ) : null}
            </div>
          </>
        ) : null}
      </div>
    </li>
  )
}
