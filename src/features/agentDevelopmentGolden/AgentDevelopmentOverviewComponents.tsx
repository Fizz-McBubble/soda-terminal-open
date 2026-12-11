import { VisualEntityImage } from '../../components/VisualEntityImage'
import { useEntityLocalization, useI18n } from '../../i18n'
import { AgentVisualSlot } from './agentVisualSlot'
import {
  attributeIcons,
  developmentDirectoryAttribute,
  specialtyIcons,
} from './agentDevelopmentOverviewHelpers'
import type { AgentSummary } from './types'

export function AgentIdentityIcons({ agent }: { agent: AgentSummary }) {
  const { locale, t } = useI18n()
  const { attributeLabel, specialtyLabel } = useEntityLocalization()
  const attributeKey = developmentDirectoryAttribute(agent)
  const attribute = attributeKey ? attributeIcons[attributeKey] : undefined
  const specialty = agent.specialty ? specialtyIcons[agent.specialty] : undefined
  if (!attribute && !specialty) return null
  return (
    <span className="agent-identity-icons" aria-label={t('assets.card.attributeAndSpecialtyAria')}>
      {attribute ? (
        <VisualEntityImage
          entityType="illustration"
          entityId={attribute.id}
          variant="icon"
          name={
            locale === 'en' && attributeKey
              ? t('assets.card.attributeSuffix', { label: attributeLabel(attributeKey) })
              : attribute.label
          }
          compactFallback
        />
      ) : null}
      {specialty ? (
        <VisualEntityImage
          entityType="illustration"
          entityId={specialty.id}
          variant="icon"
          name={
            locale === 'en' && agent.specialty
              ? t('assets.card.specialtySuffix', { label: specialtyLabel(agent.specialty) })
              : specialty.label
          }
          compactFallback
        />
      ) : null}
    </span>
  )
}

export function AgentAvatar({
  agent,
  className = '',
  slot = 'compact-agent',
  includeIdentityIcons = true,
}: {
  agent: AgentSummary
  className?: string
  slot?: 'compact-agent' | 'recommendation-identity'
  includeIdentityIcons?: boolean
}) {
  const { agentName } = useEntityLocalization()
  const displayName = agentName(agent.agentId, agent.name)
  return (
    <span
      className={`agent-avatar ${className}`.trim()}
      data-entity-id={agent.agentId}
      data-asset-kind={agent.visual.kind}
      data-fallback={agent.visual.fallback}
    >
      <span aria-hidden="true">{displayName.slice(0, 1)}</span>
      <AgentVisualSlot slot={slot} agentId={agent.agentId} name={displayName} />
      {includeIdentityIcons ? <AgentIdentityIcons agent={agent} /> : null}
    </span>
  )
}
