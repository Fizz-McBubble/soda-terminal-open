import { VisualEntityImage } from '../components/VisualEntityImage'
import { useI18n } from '../i18n'
import { readableAgentName } from './warehouseFactLabels'

/** Only physical-disc assignments enter this list; related team members do not. */
export function WarehouseUsedAgents({
  agentIds,
  maxVisible,
}: {
  agentIds: readonly string[]
  maxVisible?: number
}) {
  const { locale, t } = useI18n()
  if (!agentIds.length) return null
  const users = [...new Set(agentIds)]
  const shown = maxVisible ? users.slice(0, maxVisible) : users
  const separator = locale === 'en' ? ', ' : '、'
  return (
    <span
      className="warehouse-used-agents"
      role="list"
      aria-label={t('warehouse.list.usedAgentsAria')}
    >
      {shown.map((agentId) => (
        <span key={agentId} role="listitem" title={readableAgentName(agentId)}>
          <VisualEntityImage
            className="warehouse-used-agent"
            entityType="agent"
            entityId={agentId}
            name={readableAgentName(agentId)}
            slotId="agent.square-avatar"
            consumer="warehouse.action-list"
          />
        </span>
      ))}
      {shown.length < users.length ? (
        <span
          role="listitem"
          title={users.slice(shown.length).map(readableAgentName).join(separator)}
        >
          +{users.length - shown.length}
        </span>
      ) : null}
    </span>
  )
}
