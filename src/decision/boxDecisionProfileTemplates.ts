import { currentAssetProjection } from '../gameDataPacks/currentAssetProjection'
import {
  candidateConstraintForAgent,
  getCandidateWarehouseProfiles,
} from '../optimizer/candidateWarehouseProfiles'
import type { AgentDiscProfile } from '../assault/engine'

type ProfileTemplate = { profile: AgentDiscProfile; openSecondary: string | null }

// Store the same source profile and defer the inventory-dependent secondary set list.
export const boxDecisionProfileTemplates: Record<string, ProfileTemplate | null> =
  Object.fromEntries(
    currentAssetProjection.agents.map(({ stableId }) => {
      const profile = getCandidateWarehouseProfiles([stableId], [])[0]
      if (!profile) return [stableId, null]
      const constraint = candidateConstraintForAgent(stableId)!
      return [
        stableId,
        { profile, openSecondary: constraint.setIds.length === 1 ? constraint.setIds[0] : null },
      ]
    }),
  )
