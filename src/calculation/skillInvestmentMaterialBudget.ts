import { resolveSkillInvestmentMaterials } from './skillInvestmentMaterials'
import type { SkillKey } from './skillInvestmentPolicy'

type ResolvedMaterials = Extract<
  ReturnType<typeof resolveSkillInvestmentMaterials>,
  { status: 'supported' }
>
export type SkillInvestmentMaterial = ResolvedMaterials['materials'][number]
export type SkillInvestmentMaterialBudget =
  | { status: 'supported'; materials: SkillInvestmentMaterial[] }
  | { status: 'achieved' }
  | { status: 'unknown'; reason: 'current' | 'target' | 'mindscape' | 'materials' | 'levels' }

/** Sum the paid upgrades to an existing target, independently of damage evidence. */
export function resolveSkillInvestmentMaterialBudget(input: {
  agentId: string
  skill: SkillKey
  currentLevel: number | null
  targetLevel: number | null
  effectiveLevelBonus: number | null
}): SkillInvestmentMaterialBudget {
  const { agentId, skill, currentLevel, targetLevel } = input
  if (currentLevel === null) return { status: 'unknown', reason: 'current' }
  if (targetLevel === null) return { status: 'unknown', reason: 'target' }
  const bonus = skill === 'core' ? 0 : input.effectiveLevelBonus
  if (bonus === null) return { status: 'unknown', reason: 'mindscape' }
  const cap = skill === 'core' ? 7 : 12
  const current = currentLevel - bonus
  const target = targetLevel - bonus
  if (
    ![0, 2, 4].includes(bonus) ||
    ![current, target].every((level) => Number.isInteger(level) && level >= 1 && level <= cap)
  ) {
    return { status: 'unknown', reason: 'levels' }
  }
  if (current >= target) return { status: 'achieved' }

  const totals = new Map<string, SkillInvestmentMaterial>()
  for (let level = current; level < target; level++) {
    const step = resolveSkillInvestmentMaterials({ agentId, skill, currentBaseLevel: level })
    if (step.status === 'unknown') return { status: 'unknown', reason: 'materials' }
    for (const item of step.materials) {
      const quantity = (totals.get(item.itemId)?.quantity ?? 0) + item.quantity
      if (!Number.isSafeInteger(quantity)) return { status: 'unknown', reason: 'materials' }
      totals.set(item.itemId, { ...item, quantity })
    }
  }
  return { status: 'supported', materials: [...totals.values()] }
}
