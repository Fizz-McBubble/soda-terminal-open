import { useEffect, useState } from 'react'
import { observeVisibleImageRecovery } from '../assets/visibleCatalogDownload'
import { getVisualAsset } from '../assets/visualAssets'
import {
  resolveSessionVisualSource,
  resolveVisibleSessionVisualSource,
  sessionVisualSources,
  visualSourceKey,
} from '../assets/visualEntityImageSource'
import { VisualEntityImage } from './VisualEntityImage'
import type { SelectedAgentAvatarConsumer } from './selectedAgentAvatarPreload'

export function SelectedAgentAvatar({
  agentId,
  name,
  consumer,
  className,
}: {
  agentId: string
  name: string
  consumer: SelectedAgentAvatarConsumer
  className?: string
}) {
  const preferred =
    getVisualAsset('agent', agentId, 'interknot') ??
    getVisualAsset('agent', agentId, 'social_avatar')
  const key = preferred ? visualSourceKey(preferred) : ''
  const [resolved, setResolved] = useState<{ key: string; available: boolean } | null>(null)
  const available = sessionVisualSources.has(key) || (resolved?.key === key && resolved.available)
  useEffect(() => {
    if (!preferred) return
    let active = true
    let revision = 0
    const refresh = () => {
      const request = ++revision
      void resolveVisibleSessionVisualSource(preferred, () => active).then((source) => {
        if (active && request === revision) setResolved({ key, available: Boolean(source) })
      })
    }
    const readInstalled = async () => {
      const request = revision
      const source = await resolveSessionVisualSource(preferred, false)
      if (active && request === revision && source) {
        revision += 1
        setResolved({ key, available: true })
      }
    }
    refresh()
    window.addEventListener('soda-visual-assets-ready', refresh)
    const unsubscribe = observeVisibleImageRecovery(preferred, readInstalled, refresh)
    return () => {
      active = false
      window.removeEventListener('soda-visual-assets-ready', refresh)
      unsubscribe()
    }
  }, [key, preferred])
  return (
    <VisualEntityImage
      entityType="agent"
      entityId={agentId}
      name={name}
      className={className}
      consumer={consumer}
      slotId={available ? 'agent.selected-summary' : 'agent.square-avatar'}
    />
  )
}
