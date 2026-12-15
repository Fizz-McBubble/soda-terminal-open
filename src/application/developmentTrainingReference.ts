import { getMindscapeSkillLevelBonus } from '../accounts/agentProgressionRules'
import { comparableTrainingLevel } from './buildReadiness'

type Target = Parameters<typeof comparableTrainingLevel>[0]

// A "+" floor is a useful displayed skill level regardless of how it was reached.
// Do not infer an extra paid investment or change the original reference, ratings or DPS.
export function suggestedTrainingLevel(skill: Target, mindscape?: number | null) {
  const exact = comparableTrainingLevel(skill, mindscape)
  const floor = skill?.minimumReference
  if (
    skill?.targetType !== 'minimum_reference' ||
    !skill.key ||
    skill.key === 'core' ||
    floor == null ||
    !Number.isInteger(floor) ||
    floor < 1 ||
    floor > 12 ||
    mindscape == null ||
    !Number.isInteger(mindscape) ||
    mindscape < 0 ||
    mindscape > 6 ||
    (exact != null && exact !== floor)
  )
    return exact

  // Rina's 1+ can already be met by the lowest legal base level after M3/M5.
  return Math.max(floor, 1 + getMindscapeSkillLevelBonus('basic', mindscape))
}
