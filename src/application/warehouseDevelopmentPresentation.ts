import { getAppLocale } from '../i18n'

export type WarehouseDevelopmentAdvice = {
  kind:
    | 'review_after_enhance'
    | 'prefer_alternative'
    | 'review_finished'
    | 'verify_record'
    | 'hold_for_need'
    | 'stop_investment'
    | 'verify_use'
  currentEffectiveRolls: number | null
  optimisticEffectiveRolls: number | null
  effectiveAgentId: string | null
  remainingNodes: number | null
  nextReviewLevel: number | null
  improvingDemandAgentIds: string[]
  priority: number
}

export function compareWarehouseDevelopmentAdvice(
  left?: WarehouseDevelopmentAdvice,
  right?: WarehouseDevelopmentAdvice,
) {
  if (!left || !right) return 0
  // Effective hits from different agents are explanations, not a shared score.
  return left.priority - right.priority
}

export function warehouseDevelopmentAction(advice: WarehouseDevelopmentAdvice) {
  const en = getAppLocale() === 'en'
  switch (advice.kind) {
    case 'review_after_enhance':
      return en
        ? `Upgrade to +${advice.nextReviewLevel}, then re-evaluate`
        : `可先强化至 +${advice.nextReviewLevel}，再复评`
    case 'prefer_alternative':
      return en ? 'Prioritize same-kind alternative' : '优先培养同类替代盘'
    case 'review_finished':
      return en ? 'Max level — verify current use' : '已满级，复核现有用途'
    case 'verify_record':
      return en ? 'Verify substat record first' : '先核对副词条记录'
    case 'hold_for_need':
      return en ? 'Hold until a clear use appears' : '等待明确用途，暂缓投入'
    case 'stop_investment':
      return en ? 'Not recommended to upgrade further' : '不建议继续强化'
    case 'verify_use':
      return en ? 'Verify usage conditions first' : '适用条件待确认，暂缓投入'
  }
}
