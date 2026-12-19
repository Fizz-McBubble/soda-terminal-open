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

export function validCinema(value: DevelopmentCinemaGuidance | null | undefined) {
  if (value == null) return true
  if (
    !Array.isArray(value.key) ||
    !Array.isArray(value.optional) ||
    !Array.isArray(value.investment)
  ) {
    return false
  }
  const milestones = [...value.key, ...value.optional]
  return (
    milestones.every(
      (row) =>
        row &&
        Number.isInteger(row.level) &&
        row.level >= 1 &&
        row.level <= 6 &&
        (row.effect === undefined || typeof row.effect === 'string'),
    ) &&
    new Set(milestones.map((row) => row.level)).size === milestones.length &&
    value.investment.every(
      (row) =>
        row &&
        (row.condition === undefined || typeof row.condition === 'string') &&
        typeof row.sourceUrl === 'string' &&
        row.sourceUrl.startsWith('https://') &&
        Array.isArray(row.steps) &&
        row.steps.length > 1 &&
        row.steps.every((step: unknown) => typeof step === 'string' && /^[0-6]\+[0-5]$/.test(step)),
    )
  )
}
