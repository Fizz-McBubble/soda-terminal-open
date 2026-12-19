import { developmentSkillRecommendations } from './developmentSkillRecommendations'
import { selectDevelopmentSkillTargets } from './developmentSkillTargetSelection'
import type { RosterAgent } from '../assault/types'
import {
  getCurrentBuildAuthorityProfile,
  getCurrentPotentialSkillReference,
} from '../gameDataPacks/currentBuildAuthority'
import { getReviewedCinemaGuidance } from '../gameDataPacks/active/reviewedCinemaGuidance'
import { getRemielleSkillGuidanceCandidate } from '../gameDataPacks/remielleGuidanceCandidate'
import type { DevelopmentCinemaGuidance } from './publicDevelopmentDirectoryContract'

type CinemaSource = {
  recommendedLevels?: number[]
  notableLevels?: { level: number; direction?: string }[]
  pullOrder?: string[] | null
  status?: string
}

export function projectCinema(agentId: string): DevelopmentCinemaGuidance | null {
  const field = getCurrentBuildAuthorityProfile(agentId)?.guidance.fields.find(
    (item) => item.fieldId === 'progression.skill_core_cinema',
  )
  const value = field?.state === 'ready' ? (field.value as { cinema?: CinemaSource } | null) : null
  const source = value?.cinema
  if (!source) return null

  const review = getReviewedCinemaGuidance(agentId)
  const key = new Set(review?.key ?? source.recommendedLevels ?? [])
  const notes = new Map(source.notableLevels?.map(({ level, direction }) => [level, direction]))
  const levels = [
    ...new Set([
      ...key,
      ...(review?.optional ?? []),
      ...(source.recommendedLevels ?? []),
      ...notes.keys(),
    ]),
  ]
    .filter((level) => Number.isInteger(level) && level >= 1 && level <= 6)
    .sort((a, b) => a - b)
  const milestones = levels.map((level) => {
    const effect = review?.effects?.[level] ?? notes.get(level)
    return effect ? { level, effect } : { level }
  })
  const sourceUrl =
    agentId === 'agent-remielle' &&
    field?.sourceRefs.some((ref) => ref.id.endsWith('cinema-pull-order'))
      ? getRemielleSkillGuidanceCandidate(agentId)?.explicitTargets.source.url
      : undefined
  const investment =
    review?.investment?.map(({ condition, steps, sourceUrl }) => ({
      condition,
      steps: [...steps],
      sourceUrl,
    })) ??
    (source.status === 'author_stated' && source.pullOrder?.length && sourceUrl
      ? [{ steps: [...source.pullOrder], sourceUrl }]
      : [])

  if (!milestones.length && !investment.length) return null
  return {
    key: milestones.filter(({ level }) => key.has(level)),
    optional: milestones.filter(({ level }) => !key.has(level)),
    investment,
  }
}

/** Source-backed per-agent targets; no account decision authority is implied. */
export function projectDevelopmentDirectorySourceTargets(record: RosterAgent) {
  const agentId = record.agentId
  const guidance = developmentSkillRecommendations(record)
  const skillTargets = selectDevelopmentSkillTargets({
    potential: record.potentialImage,
    mindscape: record.mindscape,
    skills: guidance.skills,
    potentialReference: getCurrentPotentialSkillReference(agentId),
    priorityGroups: guidance.priorityGroups,
  })
  return {
    agentId,
    cinema: projectCinema(agentId),
    skillPriorityGroups: skillTargets.priorityGroups,
    skills: skillTargets.skills.map(
      ({
        key,
        label,
        targetLevel,
        baseTargetLevel,
        recommended,
        targetType,
        exactTarget,
        minimumReference,
        sodaDerived,
        priority,
        nextLevel,
      }) => ({
        key,
        label,
        targetLevel,
        baseTargetLevel,
        recommended,
        targetType,
        exactTarget,
        minimumReference,
        sodaDerived,
        priority,
        nextLevel: nextLevel ?? null,
      }),
    ),
  }
}
