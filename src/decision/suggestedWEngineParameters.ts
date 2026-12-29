import type { TeamExecutionMember } from './teamExecutionProjection'
import type { ResolvedWEngine } from './wEngineResolver'
import { defaultAscensionForLevel } from '../gameDataPacks/panel/wEngineGrowth'

export type WEngineFact = Pick<ResolvedWEngine, 'engineId' | 'level' | 'ascension' | 'refinement'>

/**
 * Team Execution records the confirmed refinement as part of its suggested
 * equipment parameter. Explicit growth parameters take precedence; legacy
 * recommendations retain the level-60 baseline. Neither inherits growth from
 * the currently equipped account copy.
 */
export function resolveSuggestedWEngineParameters(
  suggested: TeamExecutionMember['suggested']['wEngine'],
  recommendedPrimary: WEngineFact | null,
): WEngineFact | null {
  if (!suggested) return recommendedPrimary
  return {
    engineId: suggested.engineId,
    level: suggested.level ?? 60,
    ascension: suggested.ascension ?? defaultAscensionForLevel(suggested.level ?? 60),
    refinement: suggested.refinement,
  }
}
