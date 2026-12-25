import { resolveAgentAscensionMaterials } from '../../calculation/agentAscensionMaterials32'
import { resolveSkillInvestmentMaterialBudget } from '../../calculation/skillInvestmentMaterialBudget'
import { paidUpgradeCosts } from '../../calculation/paidUpgradeCosts'
import { publicAssetCatalog } from '../../application/publicAssetCatalog'
import { moves, type TrainingTargets } from './trainingBudget'

type Amount = { itemId: string; quantity: number }

// Compare the same paid levels from a new recruit. Do not deduct live account
// progress or Cinema gifts, or substitute any other Agent's EXP curve.
export function releasedAmounts(agentId: string, targets: TrainingTargets): Amount[] | null {
  if (!publicAssetCatalog.agents.some((a) => a.stableId === agentId)) return null
  const ascensions = targets.cap / 10 - 1
  const caps = resolveAgentAscensionMaterials({
    agentId,
    currentAscension: 0,
    targetAscension: ascensions,
  })
  if (
    caps.status === 'unknown' ||
    caps.steps.length !== ascensions ||
    caps.steps.some(
      (step, i) =>
        step.ascension !== i + 1 ||
        step.levelCapBefore !== (i + 1) * 10 ||
        step.levelCapAfter !== (i + 2) * 10 ||
        !Object.keys(step.materials).length ||
        Object.values(step.materials).some((n) => !Number.isSafeInteger(n) || n <= 0),
    )
  )
    return null
  const parts: Amount[][] = [
    Object.entries(caps.materials).map(([itemId, quantity]) => ({ itemId, quantity })),
  ]
  for (const skill of ['core', ...moves] as const) {
    const result = resolveSkillInvestmentMaterialBudget({
      agentId,
      skill,
      currentLevel: 1,
      targetLevel: skill === 'core' ? targets.core + 1 : targets.skills[skill],
      effectiveLevelBonus: 0,
    })
    if (result.status === 'unknown') return null
    if (result.status === 'supported') parts.push(result.materials)
  }
  const total = paidUpgradeCosts(0, parts.length, (i) => parts[i] ?? null)
  return total?.map(({ itemId, quantity }) => ({ itemId, quantity })) ?? null
}

// Only complete ledgers can have zero for a removed or added item.
export function compareAmounts(before: Amount[], after: Amount[] | null) {
  if (!after) return null
  const original = new Map(before.map((m) => [m.itemId, m.quantity]))
  const current = new Map(after.map((m) => [m.itemId, m.quantity]))
  return [...new Set([...original.keys(), ...current.keys()])].flatMap((itemId) => {
    const oldAmount = original.get(itemId) ?? 0
    const amount = current.get(itemId) ?? 0
    return oldAmount === amount ? [] : [{ itemId, oldAmount, amount }]
  })
}
