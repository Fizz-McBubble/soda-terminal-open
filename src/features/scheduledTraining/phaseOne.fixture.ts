// Reproduce the original 3.4 Phase I plan without changing the installed catalog.
import { activeReleaseSourceIdentities } from '../../gameDataPacks/active/currentReleaseIdentities'
import { findScheduledAgents } from './scheduledAgents'
const kafka = activeReleaseSourceIdentities.find((row) => row.stableId === 'agent-kafka')!
const preview = { ...kafka, releaseState: 'scheduled' as const }
export function phaseOneAgents(filters: Parameters<typeof findScheduledAgents>[0] = {}) {
  return findScheduledAgents(
    filters,
    [
      {
        plannedStableId: 'agent-kafka',
        englishName: 'Kafka',
        displayName: '卡芙卡',
        targetVersion: '3.4',
        phase: 'phase_ii',
        status: 'pending_cn_release',
        aliases: ['kafka', '卡芙卡', '卡妈'],
      },
    ],
    [preview],
    [],
  )
}
