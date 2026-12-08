import type { SkillNextLevelDisplay } from '../decision/skillInvestmentProjection'

export type DevelopmentCinemaMilestone = { level: number; effect?: string }

export type DevelopmentCinemaGuidance = {
  key: DevelopmentCinemaMilestone[]
  optional: DevelopmentCinemaMilestone[]
  investment: { condition?: string; steps: string[]; sourceUrl: string }[]
}

export type DevelopmentDirectoryDecision = {
  agentId: string
  current: {
    status: 'formal' | 'candidate' | 'unsupported' | 'stale'
    summary: string
  }
  staleSummary: string
  authority: {
    teamRating: string
    cultivationPriority: string
    confidence: string
  } | null
  cinema?: DevelopmentCinemaGuidance | null
  skillPriorityGroups?: string[][]
  skills: Array<{
    key: 'basic' | 'dodge' | 'assist' | 'special' | 'chain' | 'core'
    label: string
    targetLevel: number | null
    recommended?: string
    targetType?: 'exact_integer' | 'minimum_reference' | 'soda_derived'
    exactTarget?: number | null
    minimumReference?: number | null
    sodaDerived: {
      band: string
      targetLevel: number
      baseTargetLevel?: number
      label: string
    } | null
    priority: boolean
    nextLevel?: SkillNextLevelDisplay | null
  }>
}

export type DevelopmentDirectoryProjection = {
  contract: 'soda-development-directory/v1'
  runId: string
  accountId: string
  inputFingerprint: string
  /** The browser's directory reads skill and cinema targets using its scoped facts request. */
  sourceTargetsDeferred?: true
  decisions: DevelopmentDirectoryDecision[]
}
