import type { BangbooUtilityPurpose } from '../calculation/currentBangbooUtilityProjectionTypes'
import { currentVersionProjection } from '../gameDataPacks/currentVersionProjection'

// Two 180 s fields with the same 3.4 reference build and agent action sequence.
// The replay includes active attacks and their impact on anomaly and stun timing.
export function reviewedBangbooTeamComparison(
  memberIds: readonly string[] | undefined,
  bangbooId: string,
  stars: number,
) {
  if (currentVersionProjection.gameVersion !== '3.4' || !memberIds) return null
  const team = [...memberIds].sort().join('|')
  const dreamwalker = bangbooId === 'bangboo-sleepwalkerboo' && stars === 1
  const pom = bangbooId === 'bangboo-pom-pom' && stars === 5
  if (team === 'agent-rina|agent-robin|agent-sunbringer') {
    if (dreamwalker) return '3.4 固定配装双场模拟中，梦游布 1 星让整队伤害比空位提高约 3.1%–3.2%。'
    if (pom) return '3.4 固定配装双场模拟中，帕姆 5 星补充异常积蓄，整队伤害与空位接近。'
  }
  if (team === 'agent-robin|agent-roxy|agent-sunbringer') {
    if (dreamwalker)
      return '固定配装的双场模拟采用无招架、无连携轮转。梦游布 1 星让整队伤害比空位提高约 1.6%–1.7%。'
    if (pom)
      return '固定配装的双场模拟采用无招架、无连携轮转。帕姆 5 星让失衡提前，整队伤害比空位低约 0.5%–0.6%。'
  }
  return null
}

export const BANGBOO_PURPOSE_LABELS: Record<BangbooUtilityPurpose, string> = {
  energy: '补充普通能量',
  daze: '辅助失衡',
  bangboo_damage: '提高邦布自身伤害',
  anomaly: '补充异常积蓄',
  damage_bonus: '提高伤害加成',
  attack_buff: '提升攻击力',
  sustain: '提供生存支援',
  utility_general: '提供通用辅助',
}

export type BangbooCardDisplay = {
  shortPurpose: string
  statusBadge: '未激活' | '待核实' | null
  fullReason: string
}

const bangbooEvidenceBoundaryPatterns = [
  /^(?:同用途|来源基础量|按一次主动与一次连携).*(?:比较|比较口径|来源量)/u,
  /^(?:未声明|未计入).*(?:战斗触发|对应战斗增益)/u,
  /^不代表.*(?:实战总收益|精确收益|最优收益)/u,
  /^收益取决于.*(?:能量缺口|接收|拾取|触发)[。；;]?$/u,
  /^单次条件容量：/u,
] as const

function playerFacingBangbooReason(value: string) {
  const segments = value
    .trim()
    .split(/(?<=[。！？!?；;])|\r?\n+/u)
    .map((segment) => segment.trim())
    .filter(Boolean)
    .flatMap((segment) => {
      if (/^(?:资料推荐|条件适配)[；;]?$/u.test(segment)) return []
      if (bangbooEvidenceBoundaryPatterns.some((pattern) => pattern.test(segment))) return []
      const translated = segment
        .replace(
          /^基础技能来源参数不完整，当前无法核定数值；可保留手动选择[。；;]?$/u,
          '当前资料不足，暂不能确认具体技能效果；仍可手动选择这只邦布。',
        )
        .replace(
          /^额外能力的适用条件待核实[。；;]?$/u,
          '当前队伍是否满足额外能力条件尚待确认。基础技能仍可使用。',
        )
        .replace(/^待触发条件：(.+?)[；;]$/u, '触发条件：$1。')
        .replace(/(\d)星可激活额外能力[；;]/gu, '$1星可激活额外能力：')
        .replace(/^本队未激活额外能力[；;]/u, '当前队伍未满足额外能力条件；基础技能仍可使用：')
        .replace(/，收益取决于.*(?:能量缺口|接收|拾取|触发)[。]$/u, '。')
      return translated ? [translated] : []
    })
  return segments
    .join('')
    .replace(/[；;]{2,}/gu, '；')
    .replace(/\s+([，；。])/gu, '$1')
    .trim()
}

export function formatBangbooCardDisplay(option: {
  primaryPurpose?: BangbooUtilityPurpose
  activationStatus?: 'active' | 'inactive' | 'unknown'
  recommendationReason?: string
}): BangbooCardDisplay {
  const fullReason = playerFacingBangbooReason(option.recommendationReason ?? '')
  const shortPurpose =
    (option.primaryPurpose && BANGBOO_PURPOSE_LABELS[option.primaryPurpose]) || '查看适配说明'

  let statusBadge: '未激活' | '待核实' | null = null
  if (option.activationStatus === 'inactive') {
    statusBadge = '未激活'
  } else if (option.activationStatus === 'unknown') {
    statusBadge = '待核实'
  }

  return {
    shortPurpose,
    statusBadge,
    fullReason,
  }
}
