import { contentHash } from '../evaluation/contentHash'
import { actualDiscScoreVersion } from '../application/publicBuildIntentFingerprint'
import { teamAssignmentObjectivePolicy } from './selectTeamObjectiveAssignment'
import type { AccountOptimizerOptions } from './optimizeAccountBuildsCore'
import type { AgentDiscProfile } from '../assault/engine'

export function accountOptimizerInputHash(
  profiles: AgentDiscProfile[],
  options: AccountOptimizerOptions = {},
) {
  return contentHash({
    discScoring: actualDiscScoreVersion,
    allocationPolicy: teamAssignmentObjectivePolicy,
    profiles,
    // Priority is an ordered cultivation queue, not a set. Preserve the player's
    // first-to-last intent in the reproducibility boundary and explanation hash.
    priorityAgentIds: [...(options.priorityAgentIds ?? [])],
    fixedDiscByAgent: Object.fromEntries(Object.entries(options.fixedDiscByAgent ?? {}).sort()),
    excludedDiscIds: [...(options.excludedDiscIds ?? [])].sort(),
    allowLocked: options.allowLocked ?? true,
    panelInputsByAgent: options.panelInputsByAgent,
    effectiveCritObjectivesByAgent: options.effectiveCritObjectivesByAgent,
    ...(options.teamAssignmentObjective
      ? { teamAssignmentObjective: options.teamAssignmentObjective.fingerprint }
      : {}),
  })
}
