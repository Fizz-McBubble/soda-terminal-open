import { getPublicStatLabel } from '../application/publicCandidateLabels'
import { getAppLocale, translate } from '../i18n'
import { noFunctionalSubstatGoalMethod } from '../warehouse/absoluteDiscRetentionContract'
import type {
  RetentionBlocker,
  RetentionReasonKind,
} from '../warehouse/absoluteDiscRetentionContract'
import type { WarehouseAbsoluteRetentionEvidence } from '../warehouse/discWarehouseEvidence'
import { retentionPlayerText } from '../warehouse/retentionPlayerText'
import { readableAgentName, readableWarehouseReason } from './warehouseFactLabels'
import { reviewedWarehouseCondition } from './warehouseReviewedConditions'

export const reasonLabels: Record<RetentionReasonKind, string> = {
  quality_keep: '副词条已达标',
  functional_ready: '功能用途已具备',
  try_next_upgrade: '值得试一次强化',
  quality_borderline: '词条处于边界',
  conditional_use: '用途条件待核对',
  missing_fact: '继续观察',
  proven_low_ceiling: '强化潜力不足',
  low_investment_value: '继续投入价值偏低',
  no_supported_use: '暂未找到适合用途',
  approved_rarity_cleanup: '低稀有度盘可作清理候选',
  invalid_record: '盘记录待核对',
}

export function score(value: number) {
  return value.toFixed(1)
}

// Uses the same branch as the role dialog. A sourced lack of a scoring
// objective is distinct from a scoreable roll that genuinely contributes 0.
export function retentionMatch(use: WarehouseAbsoluteRetentionEvidence['leadingUses'][number]) {
  const locale = getAppLocale()
  if (use.weightEvidence?.method === noFunctionalSubstatGoalMethod) {
    const ready = use.functionalState === 'ready' && use.useState === 'valid'
    return {
      kind: 'utility' as const,
      label: translate(
        ready ? 'warehouse.retention.utilityReady' : 'warehouse.retention.utilityFocus',
        {},
        locale,
      ),
    }
  }
  if (
    use.useState === 'missing_fact' ||
    use.useState === 'incompatible' ||
    use.weightEvidence?.method === 'uncalibrated_direction_only'
  )
    return {
      kind: 'pending' as const,
      label: translate('warehouse.retention.scorePending', {}, locale),
    }
  const label = Number.isFinite(use.currentScore)
    ? translate('warehouse.retention.scorePoints', { score: score(use.currentScore) }, locale)
    : null
  return { kind: 'score' as const, label }
}

export function branchLabel(profileId?: string) {
  if (!profileId) return null
  const en = getAppLocale() === 'en'
  const branch = profileId.slice(profileId.indexOf(':') + 1)
  if (branch.startsWith('base-')) return en ? 'Standard Build' : '常规构筑'
  if (branch.startsWith('main-alt-')) return en ? 'Alt Main Stat Build' : '替代主词构筑'
  if (branch.startsWith('condition-')) return en ? 'Conditional Build' : '条件构筑'
  if (branch.startsWith('reviewed-') || branch.startsWith('team-'))
    return en ? 'Team Build' : '队伍构筑'
  if (branch === 'two-piece-only') return en ? '2-Piece Build' : '两件套构筑'
  return en ? 'Related Build' : '相关构筑'
}

export function readableField(field: string) {
  const stat = getPublicStatLabel(field)
  if (stat && stat !== field) return stat
  const main = /^mainStats\.(\d+)\.([a-z0-9_]+)$/.exec(field)
  if (main) return `${main[1]} 号位·${getPublicStatLabel(main[2]) ?? '主词条'}`
  const investmentCapacity = /^investment\.capacity\.(\d+)\./.exec(field)
  if (investmentCapacity) return `${investmentCapacity[1]} 号位投入门槛`
  if (field.startsWith('twoPiece.requires.')) return '两件套使用前提'
  if (field.startsWith('twoPiece.')) return '两件套用途'
  if (field.startsWith('fourPiece.')) return '四件套条件'
  if (field.startsWith('profiles.')) return '角色构筑资料'
  if (field.startsWith('branches.')) return '条件构筑资料'
  const fields: Record<string, string> = {
    mainStat: '主词条',
    setId: '套装',
    slot: '号位',
    rarity: '稀有度',
    level: '强化等级',
    subStats: '副词条',
    sourceCoverage: '配装资料',
    policyCalibration: '保留参考',
    calibration: '清理参考',
    reviewedUseScope: '适用的配装',
    investment: '是否值得继续强化',
    enhancementHistory: '强化记录',
    effectUtility: '套装效果用途',
    functionalTarget: '功能目标',
    numericWeights: '词条重要程度',
    cutoffs: '品质要求',
    'set.twoPieceEffects': '两件套效果',
    fourPieceUses: '四件套用途',
    conditionEvidence: '使用条件',
    weightEvidence: '词条优先级',
  }
  return fields[field] ?? '相关资料'
}

export function readableDetail(detail: string): string {
  const recordMessages: Record<string, string> = {
    invalid_game_rules: '强化规则资料不完整或不一致',
    missing_standard_rarity: '缺少评分所需的 S 级词条资料',
    invalid_rarity_rules: '该稀有度的强化规则需要核对',
    invalid_disc_identity_or_main: '请核对驱动盘的套装、号位和主词条',
    invalid_substat_lines: '副词条数量、重复项或主副词冲突需要核对',
    inconsistent_substat_record: '副词条数值与记录的强化次数不一致',
    inconsistent_enhancement_history: '强化等级与解锁、升级次数不一致',
    no_scoreable_legal_substats: '这套配装暂无可评分的副词条',
    incomplete_legal_substat_pool: '剩余可解锁的副词条资料不完整',
    unknown_error: '暂时无法读取完整盘记录',
  }
  if (getAppLocale() === 'en') {
    const english: Record<string, string> = {
      invalid_game_rules: 'Upgrade rules are incomplete. Reanalyze before dismantling.',
      missing_standard_rarity: 'Missing S-Rank stat values.',
      invalid_rarity_rules: 'Check the upgrade rules for this rarity.',
      invalid_disc_identity_or_main: 'Check the disc’s set, slot and main stat.',
      invalid_substat_lines:
        'Check the number of substats, repeated stats and main stat conflicts.',
      inconsistent_substat_record: 'The substat values and upgrade counts do not match.',
      inconsistent_enhancement_history:
        'Check the level and number of unlocked or upgraded substats.',
      no_scoreable_legal_substats: 'No valid substats can be scored for this build.',
      incomplete_legal_substat_pool: 'Missing data for remaining substat rolls.',
      unknown_error: 'Unable to read this disc. Check its imported stats.',
      '这张盘已被装备或方案使用。': 'Equipped or used in a loadout.',
      '这张盘已标记保留。': 'Marked to keep.',
      '先核对盘的套装身份与当前分析依据。': 'Check the disc set and reanalyze before dismantling.',
    }
    if (english[detail]) return english[detail]!
    const protectedText = matchProtectionDetail(detail, true)
    if (protectedText) return protectedText
    return readableWarehouseReason(detail) || 'Check the stats and build before deciding.'
  }
  if (recordMessages[detail]) return recordMessages[detail]
  if (/^已收藏，按(?:明确|你的)保留(?:意图|选择)保护。$/u.test(detail.trim())) return '建议保留。'
  const reason = readableWarehouseReason(detail)
  if (reason) return reason
  // This reviewed image branch is explicitly scoped to potential 6/6 and these
  // two teams. Keep those conditions while replacing collection landmarks.
  const illustratedLycaon =
    '73045858-1.png：激发潜能ON；驱动盘推荐分区6冲击力/能量恢复；下方莱卡恩+苍角+雅、莱卡恩+雨果+莱特。'
  if (detail === illustratedLycaon)
    return '需核对莱卡恩激发潜能是否达到6/6，以及用途是否适用于莱卡恩+苍角+雅或莱卡恩+雨果+莱特队伍；6号位冲击力或能量自动回复仅作候选方向，需结合整套配装确认。'
  const text = retentionPlayerText(detail)
    .replace(/收藏/gu, '保留标记')
    .replace(/该具名构筑/g, '这一构筑')
    .replace(/(?:[\w-]+\/)*[\w.-]+\.(?:png|jpe?g|webp)\s*[:：]?\s*/gi, '')
    .replace(/激发潜能\s*ON\b/gi, '需开启激发潜能')
    .replace(/激发潜能\s*OFF\b/gi, '未开启激发潜能的构筑')
    .replace(/驱动盘推荐分区([456])/g, '$1号位可选')
    .replace(/([；;]|^)(?:下方|上方)(?=[^；;。]*\+)/g, '$1适用队伍：')
    .replace(/\b[a-z0-9_-]+:(?:base-\d+|condition-\d+):[a-f0-9]{8,}\b/gi, '相关构筑')
    .replace(/\b(?:mainStats\.\d+\.[a-z0-9_]+|functionalTarget|numericWeights)\b/g, (field) =>
      readableField(field),
    )
    .replace(/\b[a-z][a-z0-9_]*\b/g, (stat) => getPublicStatLabel(stat) ?? stat)
  return text.trim() || '具体条件待核对。'
}

export function playerCondition(detail: string, profileId?: string) {
  const reviewed = reviewedWarehouseCondition(profileId, detail)
  if (reviewed) return reviewed
  if (getAppLocale() === 'en') return null
  // A locator or an unverified engineering explanation is not a player condition.
  if (/\b(?:UTF-?16|spanSha256|bodyHash|contentHash|sha256|text:\d+)\b/i.test(detail)) return null
  const text = readableDetail(detail)
  if (!/[\u3400-\u9fff]/u.test(text) || /\b[a-z][a-z0-9_]{2,}\b/i.test(text)) return null
  if (/待确认|待核对|尚未|缺少|来源|资料|构筑用途/u.test(text)) return null
  if (/^(?:需|需要)(?:确认|核对)(?:这项|该用途|队伍前提|四件套队伍条件|使用条件|相关)/u.test(text))
    return null
  if (
    !/(?:需要|需达到|至少|达到|搭配|队友|队伍|潜能|激发|装备|使用|触发|支援|暴击率|暴击伤害|条件)/u.test(
      text,
    )
  )
    return null
  return text
}

export function blockerText(blocker: RetentionBlocker) {
  if (blocker.kind !== 'conditional_use') return null
  const detail = playerCondition(blocker.detail, blocker.profileId)
  if (!detail) return null
  const branch = branchLabel(blocker.profileId)
  const scope = blocker.agentId
    ? `${readableAgentName(blocker.agentId)}${branch ? `（${branch}）` : ''}`
    : (branch ?? '当前分析范围')
  if (getAppLocale() === 'en')
    return [blocker.agentId && readableAgentName(blocker.agentId), branch, detail]
      .filter(Boolean)
      .join(' · ')
  return `${scope}：${detail}`
}

function matchProtectionDetail(detail: string, en: boolean): string | null {
  const marked = /已收藏，按(?:明确|你的)保留(?:意图|选择)保护。/u.test(detail)
  const labels = (
    en
      ? [
          ['当前正在装备。', 'currently equipped'],
          ['已保存方案正在使用。', 'used in a saved plan'],
          ['选定队伍正在使用。', 'used by a selected squad'],
        ]
      : [
          ['当前正在装备。', '正在装备'],
          ['已保存方案正在使用。', '已被保存方案使用'],
          ['选定队伍正在使用。', '已被选定队伍使用'],
        ]
  )
    .filter(([marker]) => detail.includes(marker))
    .map(([, label]) => label)
  if (marked && !labels.length) return en ? 'Keep this disc.' : '保留这张盘。'
  if (labels.length)
    return en ? `This disc is ${labels.join(', ')}.` : `这张盘${labels.join('、')}。`
  return null
}

function readableProtectionDetail(detail: string): string {
  return matchProtectionDetail(detail, getAppLocale() === 'en') ?? readableDetail(detail)
}

export function playerRetentionCopy(
  evidence: WarehouseAbsoluteRetentionEvidence,
  discLevel: number,
) {
  const en = getAppLocale() === 'en'
  const action = evidence.nextAction
  const reason = evidence.reasonKind
  const protectedKeep = action?.kind === 'keep' && action.stopWhen.startsWith('当前保护')
  const completeBuildKeep =
    action?.kind === 'keep' &&
    (action.basis === 'complete_build_positive_use' ||
      action.basis === 'finite_luminize_static_preparation_positive_use')
  const finiteLuminizeKeep =
    completeBuildKeep && action!.basis === 'finite_luminize_static_preparation_positive_use'
  const uncalibrated = evidence.blockedBy?.some(
    (blocker) => blocker.kind === 'policy' && blocker.field === 'calibration',
  )
  const investmentPending = evidence.blockedBy?.some(
    (blocker) => blocker.kind === 'policy' && blocker.field.startsWith('investment.capacity.'),
  )
  const trial = action?.kind === 'try_upgrade' && discLevel < 15 && action.targetLevel !== null
  const titles = en
    ? {
        keep: 'Keep',
        try_upgrade: trial
          ? `Test upgrade to +${action!.targetLevel}`
          : 'Max level — review result',
        review_quality: discLevel >= 15 ? 'Hold & compare with loadout' : 'Hold before upgrading',
        check_condition: 'Confirm build conditions first',
        complete_data: 'Keep — pause upgrades',
        manual_cleanup:
          reason === 'approved_rarity_cleanup' ? 'Cleanup candidate' : 'Check before dismantling',
      }
    : {
        keep: '保留',
        try_upgrade: trial ? `先强化到 +${action!.targetLevel}` : '已满级，核对结果',
        review_quality: discLevel >= 15 ? '暂留，结合配装比较' : '暂留，先别急着强化',
        check_condition: '先确认使用条件',
        complete_data: '保留，暂不强化',
        manual_cleanup: reason === 'approved_rarity_cleanup' ? '可清理' : '复核后可清理',
      }
  const explanations: Record<RetentionReasonKind, string> = en
    ? {
        quality_keep: 'Fits a target build and substats already meet the keep standard.',
        functional_ready:
          'Main stat fulfills a key utility role — worth keeping even with average substats.',
        try_next_upgrade: 'Reanalyze after upgrading; stop if it no longer qualifies.',
        quality_borderline:
          'Borderline quality — keep for now, avoid upgrading without a clear target.',
        conditional_use: 'Depends on team or build conditions; verify before investing.',
        missing_fact: 'Hold for now — neither upgrade nor salvage yet.',
        proven_low_ceiling:
          discLevel >= 15
            ? 'At max level, the substats offer too little for the builds that fit this disc.'
            : 'Even the best remaining rolls would fall short for every matching build.',
        low_investment_value:
          discLevel >= 15
            ? 'At max level, the substats fall short for the matching builds.'
            : 'Useful rolls are still possible, but these stats do not justify spending more materials.',
        no_supported_use: 'No verified build uses this Agent, main stat, and set combination.',
        approved_rarity_cleanup:
          'This lower-rank disc is a cleanup candidate. No further upgrades are needed.',
        invalid_record: 'Substat record conflicts with upgrade rules; verify or re-import.',
      }
    : {
        quality_keep: '已有适合的用途，当前副词条达到保留标准。',
        functional_ready: '主词条已能发挥所需功能，副词条普通也值得保留。',
        try_next_upgrade: '强化后重新分析，不再推荐就停手。',
        quality_borderline: '当前词条在边界，先保留；没有明确目标时不继续强化。',
        conditional_use: '用途取决于队伍或配装条件，确认成立后再投入。',
        missing_fact: '先保留，暂不强化或清理。',
        proven_low_ceiling:
          discLevel >= 15
            ? '已满级，副词条对当前适用配装的收益偏低。'
            : '剩余强化即使全中最佳词条，也达不到暂留标准。',
        low_investment_value:
          discLevel >= 15
            ? '已满级，当前有效词条不满足保留标准。'
            : '仍有机会强化到有效词条，但继续投入回报偏低，建议停手。',
        no_supported_use: '目前没有找到适合这张盘的角色、主词条与套装用途。',
        approved_rarity_cleanup: '这类低稀有度盘可作清理候选，无需继续强化。',
        invalid_record: '词条记录与强化规则不一致，请先核对或重新导入。',
      }
  const stop = completeBuildKeep
    ? null
    : protectedKeep
      ? en
        ? 'Check whether anyone still uses this disc before dismantling it.'
        : '处理前请先确认是否仍在使用。'
      : trial
        ? null
        : action?.kind === 'check_condition'
          ? en
            ? 'Do not upgrade or salvage until conditions are confirmed.'
            : '条件未确认前，先别强化或清理。'
          : null
  return {
    title: en
      ? `Next Step: ${reason === 'invalid_record' ? 'Verify substat record' : action ? titles[action.kind] : 'Hold & verify record'}`
      : `下一步：${reason === 'invalid_record' ? '核对词条记录' : action ? titles[action.kind] : '暂留，核对盘记录'}`,
    explanation: completeBuildKeep
      ? finiteLuminizeKeep
        ? en
          ? 'Improves Luminize value in your current plan; keep as backup.'
          : '当前方案中可提升辉映收益，留作备选。'
        : en
          ? 'Same-slot swap improves your current loadout; keep as backup.'
          : '同槽替换能提升当前配装，留作备选。'
      : protectedKeep
        ? readableProtectionDetail(action!.detail)
        : investmentPending
          ? en
            ? 'Hold for now; pause further upgrades.'
            : '先保留，暂不继续强化。'
          : uncalibrated
            ? en
              ? 'Hold for now; do not salvage.'
              : '先保留，暂不清理。'
            : reason
              ? explanations[reason]
              : en
                ? 'Could not confirm a matching build yet; keep as-is.'
                : '暂时无法确认适合的用途，先保留现状。',
    stop,
  }
}
