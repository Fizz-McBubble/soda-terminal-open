import type { AppLocale } from '../../i18n/locale'
import type { GoldenWorkbenchData } from './types'
import { getMindscapeSkillLevelBonus } from '../../accounts/agentProgressionRules'
import type { SkillNextLevelDisplay } from '../../decision/skillInvestmentProjection'

type PresentationSkill = GoldenWorkbenchData['graduation']['skills'][number]
type PresentationNextLevel = NonNullable<PresentationSkill['nextLevel']> &
  Partial<Omit<SkillNextLevelDisplay, 'status' | 'tooltip'>>

const englishNextLevelReasons: Record<NonNullable<SkillNextLevelDisplay['reasonCode']>, string> = {
  current_level_unknown: 'Enter the current skill level to evaluate the next upgrade.',
  target_level_unknown:
    'Confirm the investment target to evaluate the next upgrade. The reference level is still available.',
  current_and_target_unknown: 'Enter the current skill level and confirm the investment target.',
  mindscape_bonus_unknown: 'Confirm the Mindscape bonus to calculate the base level and materials.',
  invalid_levels: 'Check the recorded skill level and target.',
  event_contract_unavailable:
    'Next-level gains for this Agent are unverified. The recommended level is still available.',
  invalid_mindscape_bonus: 'Check the Mindscape bonus and the recorded skill level.',
  level_out_of_bounds: 'Check the base level, Mindscape bonus and target against the skill cap.',
  core_growth_unavailable: 'Core Skill stat growth at this level is unverified.',
  skill_events_unavailable:
    'The action gains for this skill are unverified. The recommended level is still available.',
}

// The established projection supplies the formatted amounts and ranges. Localize its
// display terms here so copy changes do not affect the planning rules or source identity.
const englishSkillDetailTerms = {
  '本级没有额外面板属性。': 'No additional panel stats at this level.',
  '本级没有可对比的技能倍率。': 'No comparable skill multiplier at this level.',
  '（静态成长）': ' (static stat growth)',
  '（已覆盖招式）': ' (reviewed actions only)',
  生命值: 'HP',
  攻击力: 'ATK',
  暴击率: 'CRIT Rate',
  暴击伤害: 'CRIT DMG',
  异常掌控: 'Anomaly Mastery',
  异常精通: 'Anomaly Proficiency',
  冲击力: 'Impact',
  穿透率: 'PEN Ratio',
  能量自动回复: 'Energy Regen',
  伤害倍率: 'DMG multiplier',
  失衡倍率: 'Daze multiplier',
  属性积蓄: 'Anomaly Buildup',
  能量积蓄: 'Energy',
  喧响值: 'Decibels',
  材料待核验: 'Materials unverified',
  丁尼: 'Dennies',
  高级芯片: 'Specialized Chip',
  中级芯片: 'Advanced Chip',
  初级芯片: 'Basic Chip',
  仓鼠笼访问器: 'Hamster Cage Pass',
  高维材料: 'Expert Challenge material',
  周本材料: 'Notorious Hunt material',
  '，': ', ',
  '、': ', ',
  '～': '–',
} as const

const hasHan = /\p{Script=Han}/u

function localizeProjectedSkillDetail(text = '') {
  for (const [source, label] of Object.entries(englishSkillDetailTerms)) {
    text = text.replaceAll(source, label)
  }
  return hasHan.test(text) ? '' : text
}

function englishProjectedSkillNextLevel(next: PresentationNextLevel) {
  if (next.status === 'no_upgrade') return 'The current level meets the target or skill cap.'
  if (next.reasonCode) {
    const bonusMissing =
      next.reasonCode !== 'mindscape_bonus_unknown' &&
      next.missingInputs?.includes('mindscape_bonus')
    return [
      next.fromLevel == null ? '' : `Current skill: Lv. ${next.fromLevel}.`,
      englishNextLevelReasons[next.reasonCode],
      bonusMissing ? 'Confirm the Mindscape skill bonus to determine the base level.' : '',
    ]
      .filter(Boolean)
      .join(' ')
  }
  if (next.fromLevel == null || next.toLevel == null) {
    return next.tooltip && !hasHan.test(next.tooltip) ? next.tooltip : null
  }
  const materials = localizeProjectedSkillDetail(next.materialsText)
  return [
    `Next level: Lv.${next.fromLevel} → Lv.${next.toLevel}`,
    localizeProjectedSkillDetail(next.gainText),
    materials && `Cost: ${materials}`,
  ]
    .filter(Boolean)
    .join(' · ')
}

/** Translate calculation evidence without presenting an unknown target as an action. */
export function presentationSkillNextLevelDetail(
  skill: PresentationSkill,
  locale: AppLocale = 'zh-CN',
): string | null {
  const isEn = locale === 'en'
  const next: PresentationNextLevel | null | undefined = skill.nextLevel
  if (!next) return null
  if (skill.targetLevel === null && next.status === 'no_upgrade') return null
  if (
    next.reasonCode === 'current_level_unknown' ||
    next.reasonCode === 'current_and_target_unknown'
  )
    return isEn ? 'Enter the current skill level' : '请录入当前技能等级'
  if (next.reasonCode === 'target_level_unknown' && skill.targetType === 'minimum_reference') {
    return typeof next.fromLevel === 'number'
      ? isEn
        ? `Current skill: Lv. ${next.fromLevel}`
        : `当前技能 Lv.${next.fromLevel}`
      : null
  }
  if (isEn) return englishProjectedSkillNextLevel(next)
  return next.tooltip || null
}

export const specialtyIconIds: Record<string, { entityId: string; name: string }> = {
  锋御: { entityId: 'specialty-armorer', name: '锋御特性' },
  异常: { entityId: 'specialty-anomaly', name: '异常特性' },
  强攻: { entityId: 'specialty-attack', name: '强攻特性' },
  防护: { entityId: 'specialty-defense', name: '防护特性' },
  命破: { entityId: 'specialty-rupture', name: '命破特性' },
  击破: { entityId: 'specialty-stun', name: '击破特性' },
  支援: { entityId: 'specialty-support', name: '支援特性' },
}

export function presentationTargetLevel(recommended: string) {
  // Display a concrete reference level; source floors remain in the skill data.
  // F maps to the canonical seven-level core cap.
  const trimmed = recommended.trim()
  if (/^(?:核心技|核心)?(?:优先升至\s*)?[≥>=]*F\+?$/i.test(trimmed)) {
    return '7'
  }
  const level = trimmed.match(/(\d+)/)
  return level ? level[1]! : recommended
}

export function presentationSkillTargetDescription(skill: PresentationSkill) {
  const level = presentationSkillTargetValue(skill)
  const target =
    level === '待确认'
      ? '当前条件下推荐等级待确认'
      : skill.targetType === 'minimum_reference'
        ? `参考等级：${level}${level.endsWith('+') ? '' : '级'}`
        : skill.targetType === 'soda_derived'
          ? `培养参考：${level}级`
          : `推荐等级：${level}级`
  return [presentationSkillPriorityLead(skill), target, presentationSkillNextLevelDetail(skill)]
    .filter(Boolean)
    .join('；')
}

function isCoreSkill(skill: PresentationSkill) {
  return skill.key === 'core' || skill.label === '核心' || skill.label === '核心技'
}

function knownTargetLevel(skill: PresentationSkill) {
  // A null effective target is intentional, including a source with unknown cinema basis.
  if (skill.targetLevel === null) return null
  const level =
    skill.targetLevel ??
    (skill.targetType === 'exact_integer'
      ? (skill.exactTarget ?? Number(presentationTargetLevel(skill.recommended)))
      : null)
  return typeof level === 'number' &&
    Number.isInteger(level) &&
    level > 0 &&
    level <= (isCoreSkill(skill) ? 7 : 16)
    ? level
    : null
}

/** Visual investment emphasis is independent from the author's upgrade ordering. */
export function presentationSkillIsHighInvestment(
  skill: PresentationSkill,
  mindscape?: number | null,
) {
  const target = knownTargetLevel(skill)
  if (target === null) {
    // A source floor supports investment emphasis without establishing that
    // the current effective level has reached an unknown paid/effective basis.
    return (
      !isCoreSkill(skill) &&
      skill.targetType === 'minimum_reference' &&
      (skill.minimumReference === 11 || skill.minimumReference === 12)
    )
  }
  if (isCoreSkill(skill)) return target === 7
  const bonus =
    mindscape != null && Number.isInteger(mindscape) && mindscape >= 0 && mindscape <= 6
      ? getMindscapeSkillLevelBonus('basic', mindscape)
      : null
  const base =
    skill.baseTargetLevel ??
    skill.sodaDerived?.baseTargetLevel ??
    (bonus === null ? null : target - bonus)
  return base != null && Number.isInteger(base) && base >= 11 && base <= 12
}

export function presentationSkillPriorityLead(skill: PresentationSkill, achieved = false) {
  if (!skill.priority || achieved) return null
  return '优先培养方向'
}

export function presentationSkillTargetValue(skill: PresentationSkill) {
  const target = knownTargetLevel(skill)
  if (target !== null) return String(target)
  if (skill.targetType === 'minimum_reference') {
    const reference = skill.minimumReference
    if (
      typeof reference === 'number' &&
      Number.isInteger(reference) &&
      reference > 0 &&
      reference <= (isCoreSkill(skill) ? 7 : 16)
    )
      return `${reference}+`
  }
  return '待确认'
}
