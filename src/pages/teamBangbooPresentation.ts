import type { BangbooUtilityPurpose } from '../calculation/currentBangbooUtilityProjectionTypes'
import {
  resolveBangbooTeamEvidenceLayer,
  reviewedBangbooTeamOutcomes,
  reviewedBangbooTeamOutcome,
} from '../decision/reviewedBangbooTeamOutcomes'
import { preparedBoxDefaultSystem } from '../decision/preparedBoxFormationRanking'
import teamComparisons from '../gameDataPacks/data/reviewed-team-bangboo-comparisons.3.4.json'

function formatSignedPercent(value: number) {
  if (Math.abs(value) < 0.05) return '0.0%'
  return `${value > 0 ? '+' : ''}${value.toFixed(1)}%`
}

function formatSignedRange(min: number, max: number) {
  const low = formatSignedPercent(min)
  const high = formatSignedPercent(max)
  return low === high ? low : `${low}～${high}`
}

const PURPOSE_TYPICAL_REFERENCE_COPY: Record<BangbooUtilityPurpose, string> = {
  attack_buff: '同体系典型参考（攻击增益型）：队友能吃到攻击加成时优先考虑。',
  damage_bonus: '同体系典型参考（增伤增益型）：优先让增伤覆盖主要爆发。',
  bangboo_damage: '同体系典型参考（直伤输出型）：主要通过主动技与连携补伤。',
  daze: '同体系典型参考（辅助失衡型）：可补充失衡值，留意爆发能否跟上提前的失衡窗口。',
  energy:
    '同体系典型参考（回能辅助型）：核心价值在于补充普通能量、缓解强化特殊技循环缺口（对命破/装甲等非普通能量主轴无效）；本队未单独模拟，收益取决于队伍实际能量缺口。',
  sustain: '同体系典型参考（生存支援型）：主要提供护盾或治疗，提升容错。',
  utility_general:
    '同体系典型参考（通用功能型）：侧重功能性辅助与队伍条件适配，本队未单独双场模拟。',
  anomaly:
    '异常时序边界提示：异常积蓄类邦布高度依赖队伍异常占比与紊乱节奏，跨队波动大；本队未单独双场模拟前，仅按激活条件与技能基准参考，不套用其他队伍百分比。',
}

const measuredTeamsBySystem = new Map<string, Map<string, Array<{ min: number; max: number }>>>()
for (const { members, options } of teamComparisons.entries) {
  const memberIds = members.split('|')
  const system = preparedBoxDefaultSystem(memberIds)
  if (!system) continue
  const byBangboo = measuredTeamsBySystem.get(system) ?? new Map()
  for (const { bangbooId, stars } of options) {
    const outcome = reviewedBangbooTeamOutcome(memberIds, bangbooId, stars)
    if (!outcome) continue
    const key = [bangbooId, stars].join('|')
    const teams = byBangboo.get(key) ?? []
    teams.push({
      min: Math.min(...outcome.fields.map(({ min }) => min)),
      max: Math.max(...outcome.fields.map(({ max }) => max)),
    })
    byBangboo.set(key, teams)
  }
  measuredTeamsBySystem.set(system, byBangboo)
}

export function reviewedBangbooTeamEvidenceDisplay(input: {
  memberIds: readonly string[] | undefined
  bangbooId: string
  stars: number
  activationStatus?: 'active' | 'inactive' | 'unknown'
  primaryPurpose?: BangbooUtilityPurpose
  fallbackBasis?: string
}): { evidenceBadge: string; lines: string[] } {
  const { memberIds, bangbooId, stars, activationStatus, primaryPurpose, fallbackBasis } = input
  const layer = resolveBangbooTeamEvidenceLayer({
    memberIds,
    bangbooId,
    stars,
    activationStatus,
    primaryPurpose,
  })
  const baseLabel = fallbackBasis || '技能与阵容条件'

  if (layer.kind === 'exact') {
    return {
      evidenceBadge: '同队双场对照',
      lines: [
        ...(layer.recommended
          ? [
              `推荐排序依据。两种敌方防御设定（${layer.recommended.fitBoundary}），${describeOutcome(layer.recommended.fields)}。`,
            ]
          : []),
        `3.4 双场对照（${layer.primary.fitBoundary}）：${describeOutcome(layer.primary.fields)}${otherConditions(bangbooId)}。`,
      ],
    }
  }

  if (layer.kind === 'typical_diffusion') {
    const evidenceBadge = fallbackBasis ? `${fallbackBasis} · 同体系典型参考` : '同体系典型参考'
    const synergyPrefix = layer.synergyNote ? `${layer.synergyNote}。` : ''
    const system = memberIds && preparedBoxDefaultSystem(memberIds)
    const teams = system && measuredTeamsBySystem.get(system)?.get([bangbooId, stars].join('|'))
    if (teams && teams.length >= 2) {
      const min = Math.min(...teams.map((team) => team.min))
      const max = Math.max(...teams.map((team) => team.max))
      if (max - min <= 8) {
        return {
          evidenceBadge,
          lines: [
            `${synergyPrefix}同体系典型参考（基于 ${teams.length} 支同星级已实算典型队）：约 ${formatSignedRange(min, max)}，供同体系选型参考。`,
          ],
        }
      }
    }
    const purpose = layer.primaryPurpose ?? primaryPurpose
    return {
      evidenceBadge,
      lines: purpose ? [`${synergyPrefix}${PURPOSE_TYPICAL_REFERENCE_COPY[purpose]}`] : [],
    }
  }

  if (layer.kind === 'anomaly_timing_boundary') {
    const synergyPrefix = layer.synergyNote ? `${layer.synergyNote}。` : ''
    const line =
      layer.sampleTeams >= 2 && layer.minDelta !== null && layer.maxDelta !== null
        ? `${synergyPrefix}异常时序边界提示：该邦布在已实算的 ${layer.sampleTeams} 支队伍中跨度较大（${formatSignedRange(layer.minDelta, layer.maxDelta)}），异常积蓄既可能加速紊乱，也可能稀释主输出异常占比或打乱轴序；本队未单独模拟前，不直接套用其他队伍百分比。`
        : `${synergyPrefix}${PURPOSE_TYPICAL_REFERENCE_COPY.anomaly}`
    return {
      evidenceBadge: baseLabel,
      lines: [line],
    }
  }

  return {
    evidenceBadge: baseLabel,
    lines: [],
  }
}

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
