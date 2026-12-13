import { useId, useState } from 'react'
import { Check, ChevronDown, ChevronUp, Layers } from 'lucide-react'
import { getAgentName } from '../i18n/localizedRosterNames'
import { teamPresentationOrder } from './teamPresentationOrder'
import { playerFacingBangbooLabel } from '../application/playerFacingLabels'
import { VisualEntityImage } from '../components/VisualEntityImage'
import { useI18n } from '../i18n'
import type { TeamLoadoutOverviewFamily, TeamLoadoutOverviewItem } from './teamLoadoutOverviewTypes'
import { localizedTeamFamilyTitle, localizedTeamItemTitle } from './teamLoadoutI18n'
import { referenceSummary, variantAvailabilityLabel } from './teamRatingPresentation'

const compactCount = 3

export function TeamLoadoutRowVariants({
  family,
  activeVariantId,
  selected,
  onSelect,
}: {
  family: TeamLoadoutOverviewFamily
  activeVariantId?: string
  selected: boolean
  onSelect: (variantId: string) => void
}) {
  const { locale, t } = useI18n()
  const [expanded, setExpanded] = useState(false)
  const optionsId = useId()
  const variants = family.variants
  const active = variants.find((variant) => variant.id === activeVariantId) ?? variants[0]!
  const groupLabel = t(
    family.coreAgentIds.length === 1 ? 'teams.variants.groupLineups' : 'teams.variants.groupSwaps',
  )
  const compact = variants.slice(0, compactCount)
  if (!expanded && !compact.includes(active)) compact[compact.length - 1] = active
  const remaining = variants.length - compact.length
  const familyTitle = localizedTeamFamilyTitle(family, active)
  const sep = locale === 'en' ? ', ' : '、'
  function choice(variant: TeamLoadoutOverviewItem, full = false) {
    const current = variant.id === active.id
    const ordered = teamPresentationOrder(variant)
    const additions = ordered.filter((id) => !active.agentIds.includes(id))
    const changedBangboo =
      !current && Boolean(variant.bangbooId && variant.bangbooId !== active.bangbooId)
    const bangbooName = variant.bangbooId
      ? playerFacingBangbooLabel(variant.bangbooId)
      : variant.bangbooLabel
    const agentIds = current ? ordered.filter((id) => !family.coreAgentIds.includes(id)) : additions
    const agentNames = agentIds.map(getAgentName).join(sep)
    const name = current
      ? agentIds.length > 1
        ? `${t('teams.variants.currentChoice')}${locale === 'en' ? ', ' : '，'}${agentNames}`
        : t('teams.variants.currentChoice')
      : agentNames || t('teams.variants.otherChoice')
    const displayName =
      agentNames || (changedBangboo ? bangbooName : localizedTeamItemTitle(variant, ordered))
    const availability = variantAvailabilityLabel(variant.executionStatus ?? null)
    const rating = referenceSummary(variant)
    const label = [
      availability,
      name,
      rating,
      changedBangboo ? t('teams.variants.bangbooPrefix', { label: bangbooName ?? '' }) : null,
    ]
      .filter(Boolean)
      .join(locale === 'en' ? ', ' : '，')
    return (
      <button
        type="button"
        key={variant.id}
        data-variant-id={variant.id}
        className="f5v-box-row-choice"
        aria-pressed={selected && current}
        aria-label={label}
        title={`${localizedTeamItemTitle(variant)} · ${label}`}
        onClick={() => onSelect(variant.id)}
      >
        <span
          className={`f5v-box-row-choice__portrait${agentIds.length === 2 ? ' has-pair' : ''}`}
          aria-hidden="true"
        >
          {agentIds.length ? (
            agentIds.map((agentId) => (
              <VisualEntityImage
                key={agentId}
                className="f5v-box-team-portrait"
                entityType="agent"
                entityId={agentId}
                name={getAgentName(agentId)}
                slotId="agent.square-avatar"
                consumer="box.team-overview"
              />
            ))
          ) : changedBangboo && variant.bangbooId ? (
            <VisualEntityImage
              className="f5v-box-team-portrait"
              entityType="bangboo"
              entityId={variant.bangbooId}
              name={bangbooName ?? t('assets.tabs.bangboos')}
              slotId="bangboo.team-icon"
              consumer="box.team-overview"
            />
          ) : (
            <Layers size={16} />
          )}
          {current && selected ? (
            <Check className="f5v-box-row-choice__check" size={12} strokeWidth={3} />
          ) : null}
        </span>
        <span className="f5v-box-row-choice__text">
          <strong>{displayName}</strong>
          <small>
            {full
              ? `${availability} · ${rating}`
              : rating
                  .replace(/^(?:评级|Tier)\s*/u, '')
                  .replace(/\s*[·•]\s*(\d+)\s*(?:分|pts)$/u, ' $1')}
          </small>
        </span>
      </button>
    )
  }
  return (
    <>
      <div
        className="f5v-box-row-variants"
        role="group"
        aria-label={`${familyTitle} · ${groupLabel}`}
      >
        {family.coreAgentIds.length !== 2 ? (
          <span className="f5v-box-row-variants__label">{t('teams.variants.fullLineups')}</span>
        ) : null}
        <div className="f5v-box-row-variants__choices">
          {compact.map((variant) => choice(variant))}
          {remaining > 0 ? (
            <button
              type="button"
              className="f5v-box-row-variants__more"
              aria-expanded={expanded}
              aria-controls={optionsId}
              aria-label={
                expanded
                  ? t('teams.variants.collapse')
                  : t('teams.variants.expandMore', { count: remaining })
              }
              onClick={() => setExpanded((open) => !open)}
            >
              {expanded
                ? t('teams.variants.collapseShort')
                : t('teams.variants.expandShort', { count: remaining })}
              {expanded ? (
                <ChevronUp size={14} aria-hidden />
              ) : (
                <ChevronDown size={14} aria-hidden />
              )}
            </button>
          ) : null}
        </div>
      </div>
      {remaining > 0 ? (
        <div id={optionsId} className="f5v-box-row-variants__expanded" hidden={!expanded}>
          {expanded &&
            variants
              .filter((variant) => !compact.includes(variant))
              .map((variant) => choice(variant, true))}
        </div>
      ) : null}
    </>
  )
}
