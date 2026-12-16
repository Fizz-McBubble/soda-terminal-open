import snapshot from './data/reviewed-workbench-engine-guidance.3.3.json'
import snapshot34 from './data/reviewed-workbench-engine-guidance.3.4.json'

export type ReviewedWorkbenchEngineOption = {
  id: string
  name: string
  category: 'signature' | 'general' | 'conditional' | 'budget' | 'alternative'
  condition: string
  conditionEn?: string
  sourceRefs: readonly string[]
  sourceRefinements: readonly number[]
}

export type ReviewedWorkbenchEngineGuidance = {
  name: string
  reviewedForVersion: string
  reviewedAt: string
  reviewedOptions: readonly ReviewedWorkbenchEngineOption[]
  displayEngineIds: readonly string[]
}

/** Qualitative player choices only. This table does not add calculation or team eligibility. */
export const reviewedWorkbenchEngineGuidance33 = snapshot.agents as Readonly<
  Record<string, ReviewedWorkbenchEngineGuidance>
>

export const reviewedWorkbenchEngineGuidance34 = snapshot34.agents as Readonly<
  Partial<Record<string, ReviewedWorkbenchEngineGuidance>>
>

export const reviewedWorkbenchEngineGuidanceVersion33 = snapshot.gameVersion
export const reviewedWorkbenchEngineGuidanceVersion34 = snapshot34.gameVersion

export function getReviewedWorkbenchEngineGuidance33(
  agentId: string,
): ReviewedWorkbenchEngineGuidance | undefined {
  return reviewedWorkbenchEngineGuidance34[agentId] ?? reviewedWorkbenchEngineGuidance33[agentId]
}

export function getReviewedWorkbenchEngineGuidance(
  agentId: string,
  gameVersion: string,
): ReviewedWorkbenchEngineGuidance | undefined {
  if (gameVersion === reviewedWorkbenchEngineGuidanceVersion34) {
    return reviewedWorkbenchEngineGuidance34[agentId] ?? reviewedWorkbenchEngineGuidance33[agentId]
  }
  if (gameVersion === reviewedWorkbenchEngineGuidanceVersion33) {
    return reviewedWorkbenchEngineGuidance33[agentId]
  }
  return undefined
}
