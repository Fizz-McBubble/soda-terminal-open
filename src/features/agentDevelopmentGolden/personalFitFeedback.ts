import type { PanelMinimum } from '../../accounts/developmentComparisonParametersSchema'
import {
  WarehouseMatchError,
  warehouseActionFeedback,
} from '../../application/warehouseMatchFeedback'

export type FitTab = 'sets' | 'main' | 'minimum'
export const minimumLabels = {
  hp: ['生命值', 'HP'],
  atk: ['攻击力', 'ATK'],
  critRate: ['暴击率', 'CRIT Rate'],
  anomalyProficiency: ['异常精通', 'Anomaly Proficiency'],
} as const

export function minimumText({ stat, value }: PanelMinimum, en: boolean) {
  return minimumLabels[stat][en ? 1 : 0] + ' ≥ ' + value + (stat === 'critRate' ? '%' : '')
}

export function personalFitError(error: unknown, minimum: PanelMinimum | undefined, en: boolean) {
  const reason = error instanceof WarehouseMatchError ? (error.reason ?? '') : ''
  const retry = (tab: FitTab, summary: string) => ({ tab, summary, details: [] })
  if (minimum && reason === '本次候选未达到面板下限。可以放宽选盘条件再试。') {
    const target = minimumText(minimum, en)
    return retry(
      'minimum',
      en
        ? `None of these builds met ${target}. Lower or clear the minimum in Disc preferences.`
        : `本次候选都未达到${target}。在「选盘条件」里调低或清空下限再试。`,
    )
  }
  if (minimum && reason === '部分方案的局外面板无法核实，请先检查角色和音擎资料。') {
    const target = minimumText(minimum, en)
    return retry(
      'minimum',
      en
        ? `Could not verify ${target} for some builds. Check your Agent and W-Engine details.`
        : `部分候选无法核实${target}，请先核对代理人和音擎资料。`,
    )
  }
  const match = /^(闲置盘|仓库)凑不齐指定的 (4\+2|2\+2\+2)(?: 与主词条)?。$/.exec(reason)
  if (match || reason.endsWith('凑不齐指定的主词条。') || reason === '闲置盘凑不齐六个号位。') {
    const main = reason.includes('主词条')
    const idle = reason.startsWith('闲置盘')
    const needs = [match?.[2], main && (en ? 'main stats' : '主词条')]
      .filter(Boolean)
      .join(en ? ' and ' : ' 和 ')
    const what = needs || (en ? 'all six slots' : '六个号位')
    return retry(
      main ? 'main' : 'sets',
      en
        ? `No complete build for ${what}. ${idle ? 'Add unequipped discs or allow equipped discs.' : 'Relax your disc preferences.'}`
        : `本次${idle ? '只用闲置盘，' : ''}没凑齐${what}。请在「选盘条件」里${idle ? '放宽闲置盘限制' : main ? '多选可接受的主词条' : '放宽套装限制'}再试。`,
    )
  }
  return { ...warehouseActionFeedback(error), tab: undefined }
}
