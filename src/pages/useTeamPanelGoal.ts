import { useBuildGoal } from '../components/useBuildGoal'
import type { TeamExecutionAttributePanel } from './teamExecutionAttributePanel'
import { readinessValue } from '../application/buildReadiness'
/** Apply a selected checkpoint only to an already comparable personal panel. */
export function useTeamPanelGoal(panel: TeamExecutionAttributePanel | null, agentId?: string) {
  const ready = useBuildGoal(agentId)
  const canSwitch = Boolean(agentId && panel?.rows.some((row) => row.readiness))
  if (!canSwitch || !panel || !ready) return { panel, canSwitch, ready: false }
  return {
    canSwitch,
    ready: true,
    panel: {
      ...panel,
      rows: panel.rows.map((row) => {
        if (!row.readiness) return row
        const target = readinessValue(row.readiness)
        return {
          ...row,
          target,
          targetInline: row.targetInline ? target : undefined,
          isBelowTarget:
            row.isBelowTarget &&
            row.currentValue !== undefined &&
            row.currentValue < row.readiness.value,
        }
      }),
    },
  }
}
