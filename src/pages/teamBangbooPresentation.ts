import type { BangbooUtilityPurpose } from '../calculation/currentBangbooUtilityProjectionTypes'
import { reviewedBangbooTeamOutcomes } from '../decision/reviewedBangbooTeamOutcomes'

export function reviewedBangbooTeamComparison(
  memberIds: readonly string[] | undefined,
  bangbooId: string,
  stars: number,
) {
  if (!memberIds) return []
  const { primary, recommended } = reviewedBangbooTeamOutcomes(memberIds, bangbooId, stars)
  return [
    ...(recommended
      ? [
          `推荐排序依据。两种敌方防御设定（${recommended.fitBoundary}），${describeOutcome(recommended.fields)}。`,
        ]
      : []),
    ...(primary
      ? [
          `3.4 双场对照（${primary.fitBoundary}）：${describeOutcome(primary.fields)}${otherConditions(bangbooId)}。`,
        ]
      : []),
  ]
}

function describeOutcome(fields: ReadonlyArray<{ min: number; max: number }>) {
  const min = Math.min(...fields.map((field) => field.min))
  const max = Math.max(...fields.map((field) => field.max))
  const formatRange = (low: number, high: number) => {
    const start = low.toFixed(1)
    const end = high.toFixed(1)
    return start === end ? `${start}%` : `${start}%–${end}%`
  }
  if (Math.max(Math.abs(min), Math.abs(max)) < 0.1) return '整队伤害与空位接近'
  if (min >= 0) return `整队伤害比空位提高约 ${formatRange(min, max)}`
  if (max <= 0) return `整队伤害比空位低约 ${formatRange(Math.abs(max), Math.abs(min))}`
  return `整队伤害相对空位约 ${min.toFixed(1)}% 至 +${max.toFixed(1)}%`
}

function otherConditions(bangbooId: string) {
  return bangbooId === 'bangboo-exploreboo'
    ? '。已比较随机回血、护盾和回能分支，游戏未公布概率'
    : bangbooId === 'bangboo-sumoboo'
      ? '。命中时机和失衡窗口会影响扑击布的表现'
      : ''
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
