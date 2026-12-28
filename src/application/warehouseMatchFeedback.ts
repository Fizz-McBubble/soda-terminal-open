import { getAppLocale } from '../i18n/locale'
import { playerErrorMessage } from './playerErrorMessage'

export type WarehouseMatchFeedback = { summary: string; details: string[] }

/** Keep solver diagnostics intact while grouping repeated inventory gaps for players. */
export function warehouseMatchFeedback(
  gaps: readonly string[],
  fallback?: string,
): WarehouseMatchFeedback {
  const isEn = getAppLocale() === 'en'
  const preferences: Record<string, string> = {
    '闲置盘凑不齐指定的 4+2。':
      'Not enough unequipped discs for this 4+2. Change the sets or include equipped discs.',
    '仓库凑不齐指定的 4+2。': 'No matching 4+2. Choose different sets or use Auto sets.',
    '闲置盘凑不齐指定的 2+2+2。':
      'Not enough unequipped discs for this 2+2+2. Change the sets or include equipped discs.',
    '仓库凑不齐指定的 2+2+2。': 'No matching 2+2+2. Change the sets or use Auto.',
    '部分方案的局外面板无法核实，请先检查角色和音擎资料。':
      'Some out-of-combat stats could not be verified. Check your Agent and W-Engine details.',
    '本次候选未达到面板下限。可以放宽选盘条件再试。':
      'None of these builds met your stat minimum. Try relaxing the disc preferences.',
    '闲置盘凑不齐六个号位。':
      'No complete build with unequipped discs. Include equipped discs or add more discs.',
  }
  const reason = gaps[0]
  if (reason && Object.hasOwn(preferences, reason))
    return { summary: isEn ? preferences[reason]! : reason, details: [] }
  const defaultFallback =
    fallback ??
    (isEn
      ? 'Your warehouse cannot form a complete 6-disc loadout yet. Add Drive Discs and try again.'
      : '当前仓库暂不能组成完整配装，请补充驱动盘后重试。')
  const messages = [...new Set(gaps.map((gap) => gap.trim()).filter(Boolean))]
  const slots: number[] = []
  const details: string[] = []
  for (const message of messages.slice(1)) {
    const missingSlot = /^([1-6])号位没有(?:推荐套装的驱动盘|该场景允许的套装盘)[。.]?$/.exec(
      message,
    )
    if (missingSlot) slots.push(Number(missingSlot[1]))
    else if (!/^(?:补充对应套装\/号位库存|该角色自身尚无完整合法套装)/.test(message))
      details.push(
        playerErrorMessage(
          message,
          isEn
            ? 'This condition is not met yet. Adjust and try again.'
            : '该条件尚未满足，请调整后重试。',
        ),
      )
  }
  if (slots.length) {
    const sorted = slots.length === 6 ? '1–6' : [...new Set(slots)].sort().join(isEn ? ', ' : '、')
    details.unshift(
      isEn
        ? `Missing recommended-set discs in slot(s): ${sorted}.`
        : `缺少推荐套装的号位：${sorted}号。`,
    )
  }
  const summary = /^当前仓库暂不满足推荐套装与六个号位的组合/.test(messages[0] ?? '')
    ? isEn
      ? 'Your warehouse cannot form a complete recommended-set loadout yet. Add discs from the recommended sets.'
      : '当前仓库还不能组成完整配装，请补充推荐套装的驱动盘。'
    : playerErrorMessage(messages[0], defaultFallback)
  return { summary, details: [...new Set(details)] }
}

export class WarehouseMatchError extends Error {
  readonly reason?: string
  readonly feedback: WarehouseMatchFeedback
  constructor(gaps: readonly string[]) {
    const feedback = warehouseMatchFeedback(gaps)
    super(feedback.summary)
    this.name = 'WarehouseMatchError'
    this.reason = gaps[0]
    this.feedback = feedback
  }
}

export function warehouseActionFeedback(error: unknown): WarehouseMatchFeedback {
  const isEn = getAppLocale() === 'en'
  return error instanceof WarehouseMatchError
    ? error.feedback
    : {
        summary: playerErrorMessage(
          error,
          isEn
            ? 'Matching did not finish. Reanalyze and try again.'
            : '搭配未完成，请重新分析后重试。',
        ),
        details: [],
      }
}
