import { projectBangbooFixedUtilityCapacity } from '../calculation/currentBangbooFixedUtilityCapacity'
import { definitionsByGameId } from '../calculation/currentBangbooMechanicDefinitions'
import { getCurrentBangbooNumericData } from '../gameDataPacks/currentBangbooNumericCatalog'
import type { BangbooUtilityPurpose } from '../calculation/currentBangbooUtilityProjectionTypes'
import {
  resolveBangbooTeamEvidenceLayer,
  reviewedBangbooTeamOutcomes,
  reviewedBangbooTeamOutcome,
} from '../decision/reviewedBangbooTeamOutcomes'
import { preparedBoxDefaultSystem } from '../decision/preparedBoxFormationRanking'
import teamComparisons from '../gameDataPacks/data/reviewed-team-bangboo-comparisons.3.4.json'
import type { AppLocale } from '../i18n'
import {
  localizedBangbooEvidenceBadge,
  localizedBangbooEvidenceLine,
  localizedBangbooReason,
} from './teamBangbooEnglishPresentation'

export { localizedBangbooDetails } from './teamBangbooEnglishPresentation'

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
  attack_buff: '攻击增益可覆盖队友输出，选用时留意谁能获得增益、能否赶上爆发。',
  damage_bonus: '增伤收益取决于受益队友及增益覆盖的招式。',
  bangboo_damage: '主动与连携可补充直伤，实际贡献取决于命中次数和连携时机。',
  daze: '失衡型参考：可补充失衡值，提前进入失衡窗口（留意爆发节奏对齐）。',
  energy: '回能型参考：补充普通能量、缓解强化特殊技缺口（对非普通能量主轴无效）。',
  sustain: '生存型参考：侧重护盾或治疗，可按队伍的生存需要选用。',
  utility_general: '通用辅助参考：侧重功能性辅助与队伍条件适配。',
  anomaly: '异常型提示：收益随队伍异常占比与紊乱节奏波动较大，建议按实战手感微调。',
}

// This countdown replay is bound to the same current review and fixed loadout.
const roxyCountdownReview = teamComparisons.entries.find(
  ({ members, evidence, fixedComparisonScoreEvidence }) =>
    members === 'agent-robin|agent-roxy|agent-sunbringer' &&
    evidence === '5712bed5ea4dc87d151c389cfb2216f2f797281df3f282f38dafb81b37a2e7ee' &&
    fixedComparisonScoreEvidence ===
      'e8a9a47f3bf2bb7b739e24452612da021e1ab32d0a65332bf9fadce6dcd3f2fe',
)
const roxyCountdownOutcomes = new Map([
  ['bangboo-sleepwalkerboo|1', { min: 6.8268, max: 6.8483 }],
  ['bangboo-pom-pom|5', { min: 4.4011, max: 4.4247 }],
  ['bangboo-sumoboo|5', { min: 2.2199, max: 5.8325 }],
])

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

function reviewedBangbooTeamEvidenceText(input: {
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
  const baseLabel = fallbackBasis || '机制匹配'

  if (layer.kind === 'exact') {
    const countdown =
      memberIds && [...memberIds].sort().join('|') === roxyCountdownReview?.members
        ? roxyCountdownOutcomes.get(`${bangbooId}|${stars}`)
        : undefined
    if (countdown) {
      const phaseNote =
        bangbooId === 'bangboo-sumoboo' ? '。首次主动命中时机合适时可超过「帕姆」' : ''
      return {
        evidenceBadge: '本队双场模拟',
        lines: [
          `固定配装和出招，按180秒战斗倒计时模拟，${describeOutcome([countdown])}${phaseNote}。`,
        ],
      }
    }
    return {
      evidenceBadge: '本队双场模拟',
      lines: [
        ...(layer.recommended
          ? [
              `推荐参考（${layer.recommended.fitBoundary}）：${describeOutcome(layer.recommended.fields)}。`,
            ]
          : []),
        `双场对照（${layer.primary.fitBoundary}）：${describeOutcome(layer.primary.fields)}${otherConditions(bangbooId)}。`,
      ],
    }
  }

  if (layer.kind === 'typical_diffusion') {
    const evidenceBadge = '体系参考'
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
            `${synergyPrefix}同体系模拟参考（${teams.length} 支同星级队）：约 ${formatSignedRange(min, max)}${otherConditions(bangbooId)}。`,
          ],
        }
      }
    }
    if (memberIds && layer.primaryPurpose === 'bangboo_damage') {
      const numeric = getCurrentBangbooNumericData(bangbooId)
      const definition = numeric && definitionsByGameId[numeric.gameId]
      const capacity =
        definition &&
        projectBangbooFixedUtilityCapacity(
          { memberIds, bangbooId, stars, activationStatus: 'active' },
          'bangboo_damage',
          definition,
        )
      if (capacity && Number.isFinite(capacity.value) && capacity.value > 0) {
        const damage = Math.round(capacity.value).toLocaleString('zh-CN')
        return {
          evidenceBadge: '单次招式参考',
          lines: [
            `${synergyPrefix}60 级邦布对标准单目标命中一次主动技和一次连携技，合计期望直伤约 ${damage}。整场贡献随命中次数和连携时机变化。`,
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
        ? `${synergyPrefix}异常类邦布跨队波动较大（已测区间 ${formatSignedRange(layer.minDelta, layer.maxDelta)}），请结合队伍异常节奏选用。`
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

export function reviewedBangbooTeamEvidenceDisplay(
  input: Parameters<typeof reviewedBangbooTeamEvidenceText>[0],
  locale: AppLocale = 'zh-CN',
) {
  const result = reviewedBangbooTeamEvidenceText(input)
  // Same 180 s rotation on both defenses. A cast in the Veil or a spawned
  // star is an opportunity, not a verified hit or pickup.
  const { memberIds, activationStatus, bangbooId, stars } = input
  if (
    activationStatus === 'active' &&
    memberIds?.length === 3 &&
    reviewedBangbooTeamOutcome(memberIds, 'bangboo-biggest-fan', 3) &&
    [...memberIds].sort().join('|') === 'agent-dialyn|agent-sunna|agent-ye-shunguang'
  ) {
    const en = locale === 'en'
    if (bangbooId === 'bangboo-sprout' && stars === 1)
      return {
        evidenceBadge: en ? 'Ether Veil timing' : '帷幕时机',
        lines: [
          en
            ? 'Try to line up Sprout’s Active Skill with Ye Shunguang’s Ether Veil for an extra sword. With a 28s cooldown, 1–5 casts fell inside the Veil in the 180s rotation, depending on the first cast. A sword must still hit. For a mobile target, Biggest Fan gives a steadier ATK buff.'
            : '芽芽在叶瞬光的「以太帷幕·决裁」内发动主动技，会多生成一把剑。按28秒冷却推算，这套180秒轮转里，随首次发动时机不同，有1～5次落在帷幕内。落剑还要命中，目标频繁位移时可换阿饭稳定加攻。',
        ],
      }
    if (bangbooId === 'bangboo-knightboo' && stars === 5)
      return {
        evidenceBadge: en ? 'Pick up the stars' : '拾取回能',
        lines: [
          en
            ? 'Let the Agent who needs Energy collect the stars. At Lv. 60, each pickup restores 2 Energy to that Agent and grants 160 ATK for 10s. Collect all three for 6 Energy. Use Knightboo if those pickups enable another EX Special.'
            : '让缺能量的角色去捡骑士之星。60级骑士布每枚为拾取者回复2点能量，并提升160点攻击力，持续10秒。三枚全捡可回复6点能量。差这几点就能开出下一次强化特殊技时再选它。',
        ],
      }
    if (bangbooId === 'bangboo-biggest-fan' && stars === 3) {
      const extra = en
        ? 'At 3★, Sunna alone activates the team ATK buff. With the Chain Attack moved earlier, the team gained 1.12–1.13% over an empty slot.'
        : '3星时只需千夏就能触发全队加攻。把连携提前的另一套轮转里，相比不带邦布，整队伤害提高1.12%～1.13%。'
      return {
        evidenceBadge: en
          ? localizedBangbooEvidenceBadge(result.evidenceBadge)
          : result.evidenceBadge,
        lines: [...(en ? result.lines.map(localizedBangbooEvidenceLine) : result.lines), extra],
      }
    }
  }
  return locale === 'en'
    ? {
        evidenceBadge: localizedBangbooEvidenceBadge(result.evidenceBadge),
        lines: result.lines.map(localizedBangbooEvidenceLine),
      }
    : result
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

const englishPurposeLabels: Record<BangbooUtilityPurpose, string> = {
  energy: 'Restores regular Energy',
  daze: 'Builds Daze',
  bangboo_damage: 'Increases Bangboo damage',
  anomaly: 'Adds Anomaly Buildup',
  damage_bonus: 'Grants a damage bonus',
  attack_buff: 'Grants an ATK buff',
  sustain: 'Supports survivability',
  utility_general: 'Provides general utility',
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

export function formatBangbooCardDisplay(
  option: {
    primaryPurpose?: BangbooUtilityPurpose
    activationStatus?: 'active' | 'inactive' | 'unknown'
    recommendationReason?: string
  },
  locale: AppLocale = 'zh-CN',
  memberIds: readonly string[] = [],
): BangbooCardDisplay {
  const fullReason = playerFacingBangbooReason(option.recommendationReason ?? '')
  const isEnglish = locale === 'en'
  const purposeLabels = isEnglish ? englishPurposeLabels : BANGBOO_PURPOSE_LABELS
  const shortPurpose =
    (option.primaryPurpose && purposeLabels[option.primaryPurpose]) ||
    (isEnglish ? 'View synergy' : '查看适配说明')

  let statusBadge: '未激活' | '待核实' | null = null
  if (option.activationStatus === 'inactive') {
    statusBadge = '未激活'
  } else if (option.activationStatus === 'unknown') {
    statusBadge = '待核实'
  }

  return {
    shortPurpose,
    statusBadge,
    fullReason: isEnglish ? localizedBangbooReason(fullReason, memberIds) : fullReason,
  }
}
